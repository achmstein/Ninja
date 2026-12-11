using Ninja.ServiceDefaults;
using Ninja.ServiceDefaults.Names;

namespace Ninja.Identity.API.Directory;

/// <summary>One user as the directory holds it: what Keycloak knows plus the normalized forms search runs on.</summary>
public sealed record DirectoryUser(
    string Id,
    string? Username,
    string? Email,
    string? FirstName,
    string? LastName,
    bool Enabled,
    long? CreatedTimestamp,
    IReadOnlyList<string> RealmRoles,
    string? PhoneNumber,
    IReadOnlyList<int> Branches,
    bool AddedAtCounter = false,
    string PhoneNormalized = "",
    bool AllBranches = false,
    string? PhoneSearch = null,
    string? MergedInto = null,
    bool RemovedStaff = false)
{
    /// <summary>
    /// A duplicate folded into another customer (CustomerMergeApi): switched
    /// off, with the account it went into noted. Switched back on, it is a
    /// customer again.
    /// </summary>
    public bool IsMerged => !Enabled && !string.IsNullOrEmpty(MergedInto);

    public string DisplayName => string.Join(' ', new[] { FirstName, LastName }.Where(s => !string.IsNullOrWhiteSpace(s))) is { Length: > 0 } full ? full : Username ?? "";

    // Search runs over these, computed once per load
    public PreparedName SearchName { get; } = PreparedName.Of(
        string.IsNullOrWhiteSpace(FirstName) && string.IsNullOrWhiteSpace(LastName) ? Username : $"{FirstName} {LastName}");
    // The local and the international digits, so 0100… and 20100… both find +20100…
    public string PhoneDigits { get; } = PhoneSearch ?? NameSearch.Digits(PhoneNumber);
    public string EmailNormalized { get; } = (Email ?? "").ToLowerInvariant();
    public string UsernameNormalized { get; } = (Username ?? "").ToLowerInvariant();
}

/// <summary>
/// An immutable view of every user at one moment. Search never touches
/// Keycloak: with the list in memory, ten thousand names rank in well under
/// a millisecond, which is what lets the cashier's dialog feel instant.
/// </summary>
public sealed class DirectorySnapshot(IReadOnlyList<DirectoryUser> users, DateTimeOffset loadedAt)
{
    public static readonly DirectorySnapshot Empty = new([], DateTimeOffset.MinValue);

    public IReadOnlyList<DirectoryUser> Users { get; } = users;
    public DateTimeOffset LoadedAt { get; } = loadedAt;

    private readonly Dictionary<string, DirectoryUser> _byId = users.GroupBy(u => u.Id).ToDictionary(g => g.Key, g => g.First());

    public DirectoryUser? ById(string id) => _byId.GetValueOrDefault(id);

    /// <summary>
    /// The customer to use for this account: itself, or for a merged-away
    /// duplicate the account it went into (followed through a merge of a
    /// merge). The duplicate itself when that account is gone.
    /// </summary>
    public DirectoryUser Resolve(DirectoryUser user)
    {
        var current = user;
        for (var hops = 0; current.IsMerged && hops < 5; hops++)
        {
            if (ById(current.MergedInto!) is not { } next) break;
            current = next;
        }
        return current;
    }

    /// <summary>
    /// The users matching the query and role filters, ranked. Without a
    /// query the list is in username order, as Keycloak returned it.
    /// </summary>
    public IEnumerable<DirectoryUser> Search(string? query, string[] includeRoles, string[] excludeRoles)
    {
        // A removed staff account is nobody: not staff, and not a customer either
        IEnumerable<DirectoryUser> candidates = Users.Where(u => !u.RemovedStaff);
        if (includeRoles.Length > 0)
        {
            candidates = candidates.Where(u => u.RealmRoles.Any(includeRoles.Contains));
        }
        if (excludeRoles.Length > 0)
        {
            candidates = candidates.Where(u => !u.RealmRoles.Any(excludeRoles.Contains));
        }

        var term = (query ?? "").Trim();
        if (term.Length == 0)
        {
            return candidates;
        }

        return candidates
            .Select(u => (User: u, Score: NameSearch.Score(term, u.SearchName, u.PhoneDigits, u.EmailNormalized, u.UsernameNormalized)))
            .Where(m => m.Score > 0)
            .OrderByDescending(m => m.Score)
            .ThenBy(m => m.User.DisplayName, StringComparer.OrdinalIgnoreCase)
            .Select(m => m.User);
    }

    /// <summary>
    /// The one user outside the given roles whose phone, normalized the same
    /// way, is this number: how the till knows a customer is already here.
    /// </summary>
    /// A merged-away duplicate that still holds the number answers with the
    /// customer it went into.
    public DirectoryUser? ByPhone(string normalizedPhone, string[] excludeRoles) =>
        string.IsNullOrEmpty(normalizedPhone)
            ? null
            : Users
                .Where(u => u.PhoneNormalized == normalizedPhone && !u.RealmRoles.Any(excludeRoles.Contains))
                // A live account before a merged-away one; a person who signed up themselves before one the counter added
                .OrderBy(u => u.IsMerged)
                .ThenBy(u => u.AddedAtCounter)
                .ThenBy(u => u.CreatedTimestamp ?? long.MaxValue)
                .Select(Resolve)
                .FirstOrDefault();
}

/// <summary>
/// The in-memory customer index Identity.API serves search from. Keycloak
/// stays the source of truth; this is a cache of it, rebuilt whole: every
/// user paged out of the admin API, plus the members of each realm role so
/// roles come in a handful of calls instead of one per user.
///
/// Kept fresh three ways: a timer (sign-ups made on Keycloak's own page
/// never pass through this service), a rebuild shortly after any write that
/// does pass through it, and a rebuild when a search finds nothing and the
/// index is older than a short cooldown — so a customer who signed up a
/// minute ago is found on the cashier's first try.
/// </summary>
public sealed class UserDirectory(KeycloakAdmin keycloak, TenantCountry country, IConfiguration config, ILogger<UserDirectory> logger) : BackgroundService
{
    private static readonly string[] SystemRolePrefixes = ["default-roles-", "offline_access", "uma_authorization"];

    private readonly TimeSpan _refreshInterval = TimeSpan.FromSeconds(config.GetValue("Directory:RefreshIntervalSeconds", 120));
    private readonly TimeSpan _emptySearchCooldown = TimeSpan.FromSeconds(config.GetValue("Directory:EmptySearchRefreshCooldownSeconds", 30));
    private readonly TimeSpan _writeDebounce = TimeSpan.FromSeconds(config.GetValue("Directory:WriteRefreshDelaySeconds", 1));
    private readonly int _pageSize = config.GetValue("Directory:PageSize", 500);

    private readonly TaskCompletionSource _firstLoad = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly SemaphoreSlim _refreshLock = new(1, 1);
    private readonly object _scheduleLock = new();
    private volatile DirectorySnapshot _snapshot = DirectorySnapshot.Empty;
    private Task? _pendingWriteRefresh;

    public DirectorySnapshot Snapshot => _snapshot;

    /// <summary>The current index, waiting for the first load if the service has only just started.</summary>
    public async Task<DirectorySnapshot> GetAsync(CancellationToken ct = default)
    {
        if (!_firstLoad.Task.IsCompleted)
        {
            await _firstLoad.Task.WaitAsync(ct);
        }
        return _snapshot;
    }

    /// <summary>
    /// A search came back empty: if the index is older than the cooldown,
    /// rebuild it now so a brand-new customer is found on this attempt.
    /// Returns the (possibly fresher) snapshot.
    /// </summary>
    public async Task<DirectorySnapshot> RefreshIfStaleAsync(CancellationToken ct = default)
    {
        if (DateTimeOffset.UtcNow - _snapshot.LoadedAt < _emptySearchCooldown)
        {
            return _snapshot;
        }
        await RefreshAsync(ct);
        return _snapshot;
    }

    /// <summary>
    /// Something changed through this service (a registration, a profile
    /// edit, a role or branch change): rebuild shortly, coalescing a burst of
    /// writes into one reload.
    /// </summary>
    public void ScheduleRefresh()
    {
        lock (_scheduleLock)
        {
            if (_pendingWriteRefresh is { IsCompleted: false }) return;
            _pendingWriteRefresh = Task.Run(async () =>
            {
                await Task.Delay(_writeDebounce);
                try
                {
                    await RefreshAsync(CancellationToken.None);
                }
                catch (Exception ex)
                {
                    logger.LogWarning(ex, "Directory refresh after a write failed; the timer will retry");
                }
            });
        }
    }

    /// <summary>Rebuild the whole index from Keycloak. Single-flight: a second caller waits for the run in progress.</summary>
    public async Task RefreshAsync(CancellationToken ct)
    {
        if (!await _refreshLock.WaitAsync(0, ct))
        {
            // One is running — wait for it rather than start another
            await _refreshLock.WaitAsync(ct);
            _refreshLock.Release();
            return;
        }
        try
        {
            var started = DateTimeOffset.UtcNow;
            var (users, stored) = await LoadAsync(ct);
            _snapshot = new DirectorySnapshot(users, started);
            _firstLoad.TrySetResult();
            logger.LogInformation("Directory loaded: {Count} users in {Elapsed} ms", users.Count, (DateTimeOffset.UtcNow - started).TotalMilliseconds);
            // After the index is up: searching never waits for this
            await KeepPhonesInOneFormAsync(stored, ct);
        }
        finally
        {
            _refreshLock.Release();
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Keycloak may still be booting alongside us: keep trying until the
        // first load lands, then settle into the timer
        var attempt = 0;
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await RefreshAsync(stoppingToken);
                attempt = 0;
                await Task.Delay(_refreshInterval, stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
            catch (Exception ex)
            {
                attempt++;
                var wait = TimeSpan.FromSeconds(Math.Min(60, 5 * attempt));
                logger.LogWarning(ex, "Directory load failed (attempt {Attempt}); retrying in {Wait}", attempt, wait);
                await Task.Delay(wait, stoppingToken);
            }
        }
    }

    private async Task<(IReadOnlyList<DirectoryUser> Users, IReadOnlyList<KeycloakUser> Stored)> LoadAsync(CancellationToken ct)
    {
        var client = await keycloak.AuthorizedClientAsync();
        var users = await PageAsync<KeycloakUser>(client, $"{keycloak.AdminUrl}/users?briefRepresentation=false", ct);

        // Roles by member: one paged listing per realm role, skipping the
        // realm's built-in roles nobody filters on
        var rolesByUser = new Dictionary<string, List<string>>();
        var roles = await client.GetFromJsonAsync<List<KeycloakRole>>($"{keycloak.AdminUrl}/roles", ct) ?? [];
        foreach (var role in roles)
        {
            if (role.Name is null || SystemRolePrefixes.Any(p => role.Name.StartsWith(p, StringComparison.Ordinal))) continue;
            var members = await PageAsync<KeycloakUser>(client, $"{keycloak.AdminUrl}/roles/{Uri.EscapeDataString(role.Name)}/users?briefRepresentation=true", ct);
            foreach (var member in members)
            {
                if (!rolesByUser.TryGetValue(member.Id, out var list))
                {
                    rolesByUser[member.Id] = list = [];
                }
                list.Add(role.Name);
            }
        }

        return (users
            .Select(u => FromKeycloak(u, rolesByUser.GetValueOrDefault(u.Id) ?? [], country.Code))
            .ToList(), users);
    }

    /// <summary>
    /// What a user's number, and a counter customer's stand-in address, should be kept as, when that is
    /// not how they are kept: a number written before numbers had one form (010…), or typed on Keycloak's
    /// own sign-up page, which stores what it is given. Null when there is nothing to change: no number,
    /// not a number here, or already +20….
    /// </summary>
    internal static (string Phone, string? StandInEmail)? PhoneToKeep(KeycloakUser u, string country)
    {
        var stored = u.Attributes?.GetValueOrDefault("phoneNumber")?.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(stored)) return null;
        var phone = PhoneRules.Normalize(stored, country);
        if (phone == stored || !PhoneRules.IsValid(phone, country)) return null;
        // The stand-in address is the number's digits: it follows the number, so the next cashier to add
        // this number is still told it is taken
        var standIn = CounterCustomer.IsStandInEmail(u.Email) && CounterCustomer.StandInEmail(phone) is var email
            && !string.Equals(email, u.Email, StringComparison.OrdinalIgnoreCase) ? email : null;
        return (phone, standIn);
    }

    /// <summary>
    /// Rewrites, in Keycloak, every number not kept in the one form. Repeat-safe and quiet: a user it
    /// cannot write is left for the next load, and a realm that refuses the form (its phone rule not yet
    /// brought up to date) ends the pass.
    /// </summary>
    private async Task KeepPhonesInOneFormAsync(IReadOnlyList<KeycloakUser> stored, CancellationToken ct)
    {
        var changes = stored.Select(u => (User: u, Keep: PhoneToKeep(u, country.Code))).Where(c => c.Keep is not null).ToList();
        if (changes.Count == 0) return;

        var kept = 0;
        try
        {
            var client = await keycloak.AuthorizedClientAsync();
            foreach (var (user, keep) in changes)
            {
                ct.ThrowIfCancellationRequested();
                var (phone, standIn) = keep!.Value;
                if (await keycloak.GetUserAsync(client, user.Id) is not { } full) continue;
                var attributes = full["attributes"] as System.Text.Json.Nodes.JsonObject ?? [];
                full["attributes"] = attributes;
                attributes["phoneNumber"] = new System.Text.Json.Nodes.JsonArray(phone);

                var renamed = (System.Text.Json.Nodes.JsonObject)full.DeepClone();
                if (standIn is not null)
                {
                    renamed["username"] = standIn;
                    renamed["email"] = standIn;
                }
                var response = await keycloak.PutUserAsync(client, user.Id, renamed);
                if (!response.IsSuccessStatusCode && standIn is not null)
                {
                    // The address is taken (the same number added twice) or may not be changed: the number alone
                    response = await keycloak.PutUserAsync(client, user.Id, full);
                }
                if (!response.IsSuccessStatusCode)
                {
                    logger.LogWarning("Could not keep a user's phone in the international form ({Status}); left for the next load", (int)response.StatusCode);
                    if (response.StatusCode == System.Net.HttpStatusCode.BadRequest) break;
                    continue;
                }
                kept++;
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Keeping phones in the international form stopped; the next load carries on");
        }
        if (kept > 0)
        {
            logger.LogInformation("Phones rewritten in the international form: {Count}", kept);
        }
    }

    /// <summary>
    /// A Keycloak user as the apps see them. A customer added at the counter
    /// has a stand-in address only Keycloak needs (see CounterCustomer): it
    /// is nobody's email, so it is neither shown nor searched.
    /// </summary>
    internal static DirectoryUser FromKeycloak(KeycloakUser u, IReadOnlyList<string> roles, string country)
    {
        var phone = u.Attributes?.GetValueOrDefault("phoneNumber")?.FirstOrDefault();
        return new DirectoryUser(
            u.Id,
            CounterCustomer.IsStandInEmail(u.Username) ? phone : u.Username,
            CounterCustomer.VisibleEmail(u.Email),
            u.FirstName,
            u.LastName,
            u.Enabled,
            u.CreatedTimestamp,
            roles,
            phone,
            UserAttributes.BranchesOf(u.Attributes),
            CounterCustomer.IsAddedAtCounter(u.Attributes),
            PhoneRules.Normalize(phone, country),
            UserAttributes.HoldsAllBranches(u.Attributes),
            PhoneRules.SearchDigits(phone, country),
            UserAttributes.MergedIntoOf(u.Attributes),
            UserAttributes.IsRemovedStaff(u.Attributes));
    }

    private async Task<List<T>> PageAsync<T>(HttpClient client, string url, CancellationToken ct)
    {
        var all = new List<T>();
        for (var first = 0; ; first += _pageSize)
        {
            var page = await client.GetFromJsonAsync<List<T>>($"{url}&first={first}&max={_pageSize}", ct) ?? [];
            all.AddRange(page);
            if (page.Count < _pageSize) return all;
        }
    }
}

/// <summary>The Keycloak user attributes the apps read.</summary>
public static class UserAttributes
{
    /// <summary>The branch ids a staff account may work in, from its `branches` attribute.</summary>
    public static List<int> BranchesOf(Dictionary<string, string[]>? attributes) =>
        (attributes?.GetValueOrDefault("branches") ?? [])
            .Select(v => int.TryParse(v, out var id) ? id : (int?)null)
            .OfType<int>()
            .Order()
            .ToList();

    /// <summary>Whether the account was given every branch: its `branches` attribute holds "*" (a call centre's account).</summary>
    public static bool HoldsAllBranches(Dictionary<string, string[]>? attributes) =>
        (attributes?.GetValueOrDefault("branches") ?? []).Any(v => v.Trim() == ClaimsPrincipalExtensions.AllBranchesValue);

    /// <summary>The account a merged-away duplicate went into, from its `mergedInto` attribute (CustomerMergeApi).</summary>
    public const string MergedInto = "mergedInto";

    public static string? MergedIntoOf(Dictionary<string, string[]>? attributes) =>
        attributes?.GetValueOrDefault(MergedInto)?.FirstOrDefault() is { Length: > 0 } id ? id : null;

    /// <summary>Set when an owner removed the staff account (StaffApi): when, as its `removedStaff` attribute.</summary>
    public const string RemovedStaff = "removedStaff";

    /// <summary>The address a removed staff account had, kept beside the parked one.</summary>
    public const string RemovedEmail = "removedEmail";

    /// <summary>The staff roles a removed account held, so bringing it back gives the same.</summary>
    public const string RemovedRoles = "removedRoles";

    public static bool IsRemovedStaff(Dictionary<string, string[]>? attributes) =>
        attributes?.GetValueOrDefault(RemovedStaff)?.FirstOrDefault() is { Length: > 0 };

    /// <summary>The `branches` attribute as kept: "*" alone for every branch, otherwise the ids.</summary>
    public static string[] BranchValues(IEnumerable<int> branchIds, bool allBranches) =>
        allBranches ? [ClaimsPrincipalExtensions.AllBranchesValue] : branchIds.Select(id => id.ToString()).ToArray();
}
