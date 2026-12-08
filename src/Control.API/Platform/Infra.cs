using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using Ninja.Control.API.Model;
using Ninja.ServiceDefaults;
using Npgsql;
using Ninja.Control.API.Platform.Nodes;

namespace Ninja.Control.API.Platform;

// The four things a stack needs from the shared box, behind interfaces so a
// dry run can record instead of act. Every operation is idempotent: a retry
// after a failure runs the whole list again.

public interface IKeycloakAdmin
{
    Task<bool> RealmExistsAsync(string realm, CancellationToken ct);
    Task CreateRealmAsync(string realmJson, CancellationToken ct);
    Task DeleteRealmAsync(string realm, CancellationToken ct);
    /// <summary>Creates the user with the roles and a temporary password, or leaves an existing one alone. Returns the user id.</summary>
    Task<string> EnsureUserAsync(string realm, string email, string firstName, string password, IReadOnlyList<string> realmRoles, CancellationToken ct);
    Task<string?> FindUserIdAsync(string realm, string email, CancellationToken ct);
    /// <summary>Whether the user still carries the required action (UPDATE_PASSWORD until the first password is changed); false for a user who is not there.</summary>
    Task<bool> HasRequiredActionAsync(string realm, string email, string action, CancellationToken ct);
    /// <summary>The realm's SMTP settings (Keycloak's smtpServer map, as JSON), so it can send its own password resets.</summary>
    Task SetRealmSmtpAsync(string realm, string smtpServerJson, CancellationToken ct);
    /// <summary>
    /// A realm made from an older template brought up to what this release
    /// expects, as the realm template declares it: the staff roles added since
    /// (Cashier, Kitchen, Rider), the owner's assistant (the mcp client scope with
    /// its audience and role mappings, the realm's default scopes, the ninja-mcp
    /// and assistant-api clients, the anonymous registration policies) and the
    /// rider app's client. Idempotent; a realm created from the current template
    /// gets nothing new. Run on provisioning and on every upgrade.
    /// </summary>
    Task EnsureRealmUpToDateAsync(string realm, string apiUrl, string assistantSecret, CancellationToken ct);
    /// <summary>
    /// The platform's shared Google and Apple providers in a tenant's realm,
    /// so the native apps can exchange a provider token for one of the realm's
    /// own, and the Apple provider for the business's own app when it has one
    /// (<paramref name="appId"/>; gone when it has none), with the customer app's client taking that
    /// app's redirects. Idempotent.
    /// </summary>
    Task EnsureSocialProvidersAsync(string realm, string? appId, CancellationToken ct);
    /// <summary>
    /// The realm's user with this email linked to the provider's account (alias, its subject), when the
    /// user has no link to that provider yet: Keycloak's token exchange makes a new account or takes a
    /// linked one, and refuses an email that is already some unlinked account's. "linked", "already"
    /// (a link to that provider was there), or "none" (no such user: the exchange makes one).
    /// </summary>
    Task<string> LinkSocialAsync(string realm, string email, string alias, string subject, CancellationToken ct);
    /// <summary>
    /// The hub realm every business's browser sign-in with Google and Apple goes through: made when
    /// missing, the platform's apps in it (a rotated secret lands too), a hub record never stopped
    /// to review a profile, and a browser flow per provider that goes straight to it. Idempotent, and
    /// a no-op while the platform holds no social app.
    /// </summary>
    Task EnsureHubAsync(CancellationToken ct);
    /// <summary>
    /// A customer's first and last name as the realm template now asks for them, in a realm made
    /// before: first name labelled as such, last name the customer's to see, edit and fill in, right
    /// after it; and the phone held to the business's country now. Idempotent; a realm that has it
    /// already is left alone.
    /// </summary>
    Task EnsureProfileFieldsAsync(string realm, string country, CancellationToken ct);
    /// <summary>
    /// A business signing in through the hub: its client in the hub per provider, and the business realm's
    /// "ninja-google" / "ninja-apple" pointing at it with the same secret. Idempotent.
    /// </summary>
    Task EnsureTenantBrokersAsync(string slug, CancellationToken ct);
    /// <summary>The business's hub clients and its realm's providers for them gone (turned off, or the business destroyed); nothing there is fine.</summary>
    Task RemoveTenantBrokersAsync(string slug, CancellationToken ct);
    /// <summary>
    /// Keycloak's own account pages (password, authenticator, signed-in
    /// devices) working in a realm whose template declares its own client
    /// scopes: Keycloak creates its built-in account-console client with none
    /// of them, so its token names no user and no account roles and every
    /// account call is refused. Gives it the realm's user and role scopes, and
    /// the roles scope a client-roles mapper (the account API checks
    /// account/manage-account). Idempotent.
    /// </summary>
    Task EnsureAccountConsoleAsync(string realm, CancellationToken ct);
    /// <summary>
    /// The login page's "Remember me" in a realm: ticked, the browser keeps its
    /// sign-in, the authenticator code with it, for 30 days rather than the
    /// realm's working day. Idempotent.
    /// </summary>
    Task EnsureRememberMeAsync(string realm, CancellationToken ct);
    /// <summary>
    /// The web apps' sign-in hardened in a realm made before: five-minute access
    /// tokens, refresh tokens rotated on each renewal and forgiven one reuse,
    /// and each app's client sending its code back to its one callback (not anything under its host), signing out to its one
    /// page, and its sign-ins ending after two idle weeks or thirty days. A
    /// client's other redirects (a business's own app) stay. Idempotent.
    /// </summary>
    Task EnsureWebSignInAsync(string realm, IReadOnlyList<WebSignInClient> clients, CancellationToken ct);
    /// <summary>
    /// Signs the user in without their password, as the master admin may: a
    /// browser session in their realm, returned as the Set-Cookie headers a
    /// browser on <paramref name="publicAuthHost"/> would have received.
    /// </summary>
    Task<IReadOnlyList<string>> ImpersonateAsync(string realm, string userId, string publicAuthHost, CancellationToken ct);
}

public interface ITenantStack
{
    /// <summary>Waits until the stack's gateway answers for every service, or gives up.</summary>
    Task WaitHealthyAsync(Tenant tenant, TimeSpan timeout, CancellationToken ct);
    /// <summary>Puts the brand and the seed images (slot → file) through the stack's own API, as the control service account.</summary>
    Task SeedBrandAsync(Tenant tenant, JsonObject brand, IReadOnlyDictionary<string, string> images, CancellationToken ct);
    /// <summary>The brand as the stack serves it now (a restore keeps what the dump brought).</summary>
    Task<JsonObject?> ReadBrandAsync(Tenant tenant, CancellationToken ct);
    /// <summary>What the plan allows ({ reservations, timeBilling, loyalty, … }), as the control service account; the stack clamps its switches to it.</summary>
    Task PushEntitlementsAsync(Tenant tenant, JsonObject entitled, CancellationToken ct);
    /// <summary>A menu read while the business was created, into its catalog in one go (Catalog's menu import); answers what was made.</summary>
    Task<string> ImportMenuAsync(Tenant tenant, string menu, CancellationToken ct);
}

/// <summary>Once, at start: the platform's own databases and the maintenance one stop accepting anyone but the superuser, which is what keeps every tenant role out of them.</summary>
public sealed class PlatformLockdownService(INodes nodes, ILogger<PlatformLockdownService> logger) : BackgroundService
{
    public static readonly string[] Databases = ["controldb", "keycloak", "postgres"];

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        foreach (var db in Databases)
        {
            try
            {
                await nodes.Home.Databases.LockDownAsync(db, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogWarning(ex, "Could not close {Db} to PUBLIC", db);
            }
        }
    }
}

/// <summary>
/// The master realm admin's token, fetched once and kept until shortly before
/// it expires, not on every call (a stamp makes a dozen). Shared by everything
/// that speaks Keycloak's admin REST API.
/// </summary>
public sealed class KeycloakAdminToken(IHttpClientFactory httpClientFactory, IOptions<PlatformOptions> options)
{
    private static readonly TimeSpan Margin = TimeSpan.FromSeconds(30);

    private readonly SemaphoreSlim _tokenGate = new(1, 1);
    private (string Token, DateTimeOffset ExpiresAt)? _token;

    public string Base => options.Value.KeycloakInternalUrl.TrimEnd('/');

    /// <summary>A client carrying the admin token.</summary>
    public async Task<HttpClient> ClientAsync(CancellationToken ct)
    {
        var client = httpClientFactory.CreateClient("keycloak");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", await TokenAsync(ct));
        return client;
    }

    private async Task<string> TokenAsync(CancellationToken ct)
    {
        if (_token is { } cached && cached.ExpiresAt - Margin > DateTimeOffset.UtcNow) return cached.Token;
        await _tokenGate.WaitAsync(ct);
        try
        {
            if (_token is { } again && again.ExpiresAt - Margin > DateTimeOffset.UtcNow) return again.Token;
            var client = httpClientFactory.CreateClient("keycloak");
            var response = await client.PostAsync($"{Base}/realms/master/protocol/openid-connect/token", new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "password",
                ["client_id"] = "admin-cli",
                ["username"] = options.Value.KeycloakAdminUser,
                ["password"] = options.Value.KeycloakAdminPassword,
            }), ct);
            response.EnsureSuccessStatusCode();
            var body = (await response.Content.ReadFromJsonAsync<JsonObject>(ct))!;
            var token = body["access_token"]!.GetValue<string>();
            var expiresIn = body["expires_in"]?.GetValue<int>() ?? 60;
            _token = (token, DateTimeOffset.UtcNow.AddSeconds(expiresIn));
            return token;
        }
        finally
        {
            _tokenGate.Release();
        }
    }
}

/// <summary>Keycloak's admin REST API as the master realm's admin: realms in and out, the first owner in.</summary>
public sealed class KeycloakRestAdmin(KeycloakAdminToken admin, IHttpClientFactory httpClientFactory, IOptions<PlatformOptions> options) : IKeycloakAdmin
{
    /// <summary>With a token of its own, for a caller outside the container.</summary>
    public KeycloakRestAdmin(IHttpClientFactory httpClientFactory, IOptions<PlatformOptions> options)
        : this(new KeycloakAdminToken(httpClientFactory, options), httpClientFactory, options) { }

    /// <summary>
    /// An offline session (the apps' lasting sign-in) ends only when signed out, switched off, or left unused
    /// this long: a year, as the realm template says. Used at all, it never runs out.
    /// </summary>
    public const int OfflineSessionIdle = 365 * 24 * 60 * 60;

    private string Base => admin.Base;

    private Task<HttpClient> AdminClientAsync(CancellationToken ct) => admin.ClientAsync(ct);

    public async Task<bool> RealmExistsAsync(string realm, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var response = await client.GetAsync($"{Base}/admin/realms/{realm}", ct);
        if (response.StatusCode == HttpStatusCode.NotFound) return false;
        response.EnsureSuccessStatusCode();
        return true;
    }

    public async Task CreateRealmAsync(string realmJson, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var response = await client.PostAsync($"{Base}/admin/realms", new StringContent(realmJson, System.Text.Encoding.UTF8, "application/json"), ct);
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException($"Keycloak refused the realm ({(int)response.StatusCode}): {await response.Content.ReadAsStringAsync(ct)}");
    }

    public async Task DeleteRealmAsync(string realm, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var response = await client.DeleteAsync($"{Base}/admin/realms/{realm}", ct);
        if (response.StatusCode != HttpStatusCode.NotFound) response.EnsureSuccessStatusCode();
    }

    public async Task<string> EnsureUserAsync(string realm, string email, string firstName, string password, IReadOnlyList<string> realmRoles, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var users = $"{Base}/admin/realms/{realm}/users";

        var existing = await client.GetFromJsonAsync<JsonArray>($"{users}?email={Uri.EscapeDataString(email)}&exact=true", ct);
        string id;
        if (existing is { Count: > 0 })
        {
            id = existing[0]!["id"]!.GetValue<string>();
        }
        else
        {
            var body = new JsonObject
            {
                ["username"] = email,
                ["email"] = email,
                ["firstName"] = firstName,
                ["enabled"] = true,
                ["emailVerified"] = true,
                ["requiredActions"] = new JsonArray("UPDATE_PASSWORD"),
                ["credentials"] = new JsonArray(new JsonObject { ["type"] = "password", ["value"] = password, ["temporary"] = true }),
            };
            var created = await client.PostAsJsonAsync(users, body, ct);
            if (!created.IsSuccessStatusCode)
                throw new InvalidOperationException($"Keycloak refused the owner ({(int)created.StatusCode}): {await created.Content.ReadAsStringAsync(ct)}");
            id = created.Headers.Location!.Segments[^1];
        }

        var roles = new JsonArray();
        foreach (var role in realmRoles)
        {
            var rep = await client.GetFromJsonAsync<JsonObject>($"{Base}/admin/realms/{realm}/roles/{role}", ct);
            roles.Add(new JsonObject { ["id"] = rep!["id"]!.GetValue<string>(), ["name"] = role });
        }
        var mapped = await client.PostAsJsonAsync($"{users}/{id}/role-mappings/realm", roles, ct);
        mapped.EnsureSuccessStatusCode();
        return id;
    }

    public async Task<string?> FindUserIdAsync(string realm, string email, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var users = await client.GetFromJsonAsync<JsonArray>($"{Base}/admin/realms/{realm}/users?email={Uri.EscapeDataString(email)}&exact=true", ct);
        return users is { Count: > 0 } ? users[0]!["id"]!.GetValue<string>() : null;
    }

    public async Task<string> LinkSocialAsync(string realm, string email, string alias, string subject, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var admin = $"{Base}/admin/realms/{realm}";
        var users = await client.GetFromJsonAsync<JsonArray>($"{admin}/users?email={Uri.EscapeDataString(email)}&exact=true", ct);
        if (users is not { Count: > 0 } || users[0]?["id"]?.GetValue<string>() is not { } userId) return "none";
        var links = await client.GetFromJsonAsync<JsonArray>($"{admin}/users/{userId}/federated-identity", ct) ?? [];
        if (links.OfType<JsonObject>().Any(l => l["identityProvider"]?.GetValue<string>() == alias)) return "already";
        await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/users/{userId}/federated-identity/{alias}",
            new JsonObject { ["identityProvider"] = alias, ["userId"] = subject, ["userName"] = email }, ct), $"the {alias} link of {email} in {realm}", ct);
        return "linked";
    }

    public async Task<bool> HasRequiredActionAsync(string realm, string email, string action, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var users = await client.GetFromJsonAsync<JsonArray>($"{Base}/admin/realms/{realm}/users?email={Uri.EscapeDataString(email)}&exact=true", ct);
        if (users is not { Count: > 0 }) return false;
        return users[0]!["requiredActions"] is JsonArray actions && actions.Any(a => a?.GetValue<string>() == action);
    }

    public async Task SetRealmSmtpAsync(string realm, string smtpServerJson, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var body = new JsonObject { ["smtpServer"] = JsonNode.Parse(smtpServerJson) };
        var response = await client.PutAsJsonAsync($"{Base}/admin/realms/{realm}", body, ct);
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException($"Keycloak refused the SMTP settings for {realm} ({(int)response.StatusCode}): {await response.Content.ReadAsStringAsync(ct)}");
    }

    public async Task EnsureRealmUpToDateAsync(string realm, string apiUrl, string assistantSecret, CancellationToken ct)
    {
        var parts = Templates.AssistantRealmParts(apiUrl, assistantSecret);
        var client = await AdminClientAsync(ct);
        var admin = $"{Base}/admin/realms/{realm}";

        // Roles the template gained after this realm was made: a cashier's, a kitchen display's own account, a rider's
        foreach (var (role, description) in RoleNames.RealmStaffRoles)
        {
            using var found = await client.GetAsync($"{admin}/roles/{role}", ct);
            if (found.StatusCode == System.Net.HttpStatusCode.NotFound)
            {
                await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/roles", new JsonObject
                {
                    ["name"] = role,
                    ["description"] = description,
                }, ct), $"the {role} role in {realm}", ct);
            }
        }

        // Offline sessions are how every app stays signed in: until signed out or switched off, with no
        // end date, and dropped only after a year unused (a phone long lost). The admin app's own client
        // shortens that to a month unused (EnsureWebSignInAsync)
        var current = await client.GetFromJsonAsync<JsonObject>(admin, ct);
        if (current?["offlineSessionMaxLifespanEnabled"]?.GetValue<bool>() != false
            || current?["offlineSessionIdleTimeout"]?.GetValue<int>() != OfflineSessionIdle)
        {
            await ThrowIfRefusedAsync(await client.PutAsJsonAsync(admin, new JsonObject
            {
                ["offlineSessionIdleTimeout"] = OfflineSessionIdle,
                ["offlineSessionMaxLifespanEnabled"] = false,
            }, ct), $"offline session limits in {realm}", ct);
        }

        // The mcp client scope, and its audience mapper kept on the current API host
        var scopes = await client.GetFromJsonAsync<JsonArray>($"{admin}/client-scopes", ct) ?? [];
        string? ScopeId(string name) => scopes.FirstOrDefault(s => s?["name"]?.GetValue<string>() == name)?["id"]?.GetValue<string>();
        var mcpId = ScopeId("mcp");
        if (mcpId is null)
        {
            var created = await client.PostAsJsonAsync($"{admin}/client-scopes", parts.McpScope, ct);
            await ThrowIfRefusedAsync(created, $"the mcp client scope in {realm}", ct);
            mcpId = created.Headers.Location!.Segments[^1];
        }
        else
        {
            // Each mapper by name: the endpoint audience follows the API host, the exchange-client one stays
            var mappers = await client.GetFromJsonAsync<JsonArray>($"{admin}/client-scopes/{mcpId}/protocol-mappers/models", ct) ?? [];
            foreach (var wanted in parts.McpScope["protocolMappers"]!.AsArray().Select(m => (JsonObject)m!.DeepClone()))
            {
                var name = wanted["name"]!.GetValue<string>();
                var existing = mappers.FirstOrDefault(m => m?["name"]?.GetValue<string>() == name) as JsonObject;
                if (existing is null)
                {
                    await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/client-scopes/{mcpId}/protocol-mappers/models", wanted, ct), $"mapper '{name}' in {realm}", ct);
                }
                else
                {
                    wanted["id"] = existing["id"]!.GetValue<string>();
                    await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/client-scopes/{mcpId}/protocol-mappers/models/{wanted["id"]}", wanted, ct), $"mapper '{name}' in {realm}", ct);
                }
            }
        }

        // Realm defaults for clients that register themselves (ChatGPT, Claude): the template's lists
        foreach (var name in parts.DefaultScopes)
        {
            var id = ScopeId(name) ?? (name == "mcp" ? mcpId : null);
            if (id is null) continue;
            await ThrowIfRefusedAsync(await client.PutAsync($"{admin}/default-default-client-scopes/{id}", null, ct), $"default scope {name} in {realm}", ct);
        }
        foreach (var name in parts.OptionalScopes)
        {
            if (ScopeId(name) is not { } id) continue;
            await ThrowIfRefusedAsync(await client.PutAsync($"{admin}/default-optional-client-scopes/{id}", null, ct), $"optional scope {name} in {realm}", ct);
        }

        // The realm roles the mcp scope hands a client that may not see every role
        var roles = new JsonArray();
        foreach (var role in parts.McpRoles)
        {
            using var lookup = await client.GetAsync($"{admin}/roles/{role}", ct);
            if (!lookup.IsSuccessStatusCode) continue;
            var rep = await lookup.Content.ReadFromJsonAsync<JsonObject>(ct);
            if (rep is not null) roles.Add(new JsonObject { ["id"] = rep["id"]!.GetValue<string>(), ["name"] = role });
        }
        if (roles.Count > 0)
            await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/client-scopes/{mcpId}/scope-mappings/realm", roles, ct), $"the mcp role mappings in {realm}", ct);

        // The assistant's two clients and the rider app: created, or brought up to the template (redirect URIs, scopes, the secret on the record)
        foreach (var wanted in parts.Clients.Select(c => (JsonObject)c!.DeepClone()))
        {
            var clientId = wanted["clientId"]!.GetValue<string>();
            var found = await client.GetFromJsonAsync<JsonArray>($"{admin}/clients?clientId={Uri.EscapeDataString(clientId)}", ct) ?? [];
            if (found.Count == 0)
            {
                await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/clients", wanted, ct), $"client {clientId} in {realm}", ct);
            }
            else
            {
                var id = found[0]!["id"]!.GetValue<string>();
                wanted["id"] = id;
                await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/clients/{id}", wanted, ct), $"client {clientId} in {realm}", ct);
            }
        }

        // The anonymous registration policies: trusted hosts and allowed scopes for the clients that register themselves
        var realmRep = await client.GetFromJsonAsync<JsonObject>(admin, ct);
        var realmId = realmRep!["id"]!.GetValue<string>();
        var components = await client.GetFromJsonAsync<JsonArray>($"{admin}/components?type={Uri.EscapeDataString(Templates.ClientRegistrationPolicyType)}", ct) ?? [];
        foreach (var wanted in parts.Policies.Select(p => (JsonObject)p!.DeepClone()))
        {
            var providerId = wanted["providerId"]!.GetValue<string>();
            var subType = wanted["subType"]!.GetValue<string>();
            var existing = components.FirstOrDefault(c => c?["providerId"]?.GetValue<string>() == providerId && c?["subType"]?.GetValue<string>() == subType) as JsonObject;
            wanted["parentId"] = realmId;
            wanted["providerType"] = Templates.ClientRegistrationPolicyType;
            wanted.Remove("subComponents"); // import-only; the admin API rejects it on a component
            if (existing is null)
            {
                await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/components", wanted, ct), $"registration policy {providerId} in {realm}", ct);
            }
            else
            {
                wanted["id"] = existing["id"]!.GetValue<string>();
                await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/components/{wanted["id"]}", wanted, ct), $"registration policy {providerId} in {realm}", ct);
            }
        }
    }

    public async Task EnsureSocialProvidersAsync(string realm, string? appId, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var wanted = Templates.SocialProviders(options.Value, appId);
        // A rotated secret (Apple's expires) lands on the realm that already has the provider
        if (wanted.Count > 0) await UpsertProvidersAsync(client, realm, wanted, ct);
        // No app of its own (any more): its provider goes, so a token signed for that app is taken no longer
        if (appId is null)
        {
            var gone = await client.DeleteAsync($"{Base}/admin/realms/{realm}/identity-provider/instances/{TenantNaming.AppAppleAlias}", ct);
            if (gone.StatusCode != HttpStatusCode.NotFound) gone.EnsureSuccessStatusCode();
        }
        // A browser sign-in in the business's own app comes back to its own scheme
        var admin = $"{Base}/admin/realms/{realm}";
        var mobile = (await client.GetFromJsonAsync<JsonArray>($"{admin}/clients?clientId=mobile-app", ct))?.OfType<JsonObject>().FirstOrDefault();
        if (mobile is not null && Templates.WithAppRedirects(mobile, realm, appId))
            await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/clients/{mobile["id"]!.GetValue<string>()}", mobile, ct), $"the customer app's redirects in {realm}", ct);

        // The app signs in natively and hands Keycloak the provider's token (token exchange): Keycloak takes it
        // only from a client each provider's token-exchange permission allows, which is the customer app's
        if (mobile is not null)
        {
            var aliases = wanted.Select(p => p?["alias"]?.GetValue<string>()).OfType<string>().ToList();
            if (aliases.Count > 0) await AllowTokenExchangeAsync(client, admin, mobile["id"]!.GetValue<string>(), aliases, ct);
        }
    }

    public const string TokenExchangePolicy = "mobile-app-policy";

    /// <summary>
    /// Each provider's token-exchange permission (fine-grained admin permissions, v1) granted to the customer
    /// app's client by one client policy in realm-management, as Chillax's own deploy did: without it the
    /// app's Google or Apple sign-in is refused at the exchange though the browser's works.
    /// </summary>
    private async Task AllowTokenExchangeAsync(HttpClient client, string admin, string mobileId, IReadOnlyList<string> aliases, CancellationToken ct)
    {
        var management = (await client.GetFromJsonAsync<JsonArray>($"{admin}/clients?clientId=realm-management", ct))?.OfType<JsonObject>().FirstOrDefault()?["id"]?.GetValue<string>();
        if (management is null) return;
        var authz = $"{admin}/clients/{management}/authz/resource-server";

        // Each provider's permissions on first: realm-management has no authorization (its policies answer 404) until then
        var permissionIds = new List<(string Alias, string Id)>();
        foreach (var alias in aliases)
        {
            using var enabled = await client.PutAsJsonAsync($"{admin}/identity-provider/instances/{alias}/management/permissions", new JsonObject { ["enabled"] = true }, ct);
            if (!enabled.IsSuccessStatusCode)
                throw new InvalidOperationException($"Keycloak refused permissions on {alias} ({(int)enabled.StatusCode}): {await enabled.Content.ReadAsStringAsync(ct)}");
            var permissions = await enabled.Content.ReadFromJsonAsync<JsonObject>(ct);
            if (permissions?["scopePermissions"]?["token-exchange"]?.GetValue<string>() is { } id) permissionIds.Add((alias, id));
        }
        if (permissionIds.Count == 0) return;

        string? policyId = null;
        foreach (var attempt in new[] { 0, 1 })
        {
            var policies = await client.GetFromJsonAsync<JsonArray>($"{authz}/policy/client?name={TokenExchangePolicy}", ct) ?? [];
            var policy = policies.OfType<JsonObject>().FirstOrDefault(p => p["name"]?.GetValue<string>() == TokenExchangePolicy);
            if (policy is not null)
            {
                policyId = policy["id"]!.GetValue<string>();
                var clients = policy["clients"]?.AsArray().Select(c => c?.GetValue<string>()).ToList() ?? [];
                if (!clients.Contains(mobileId))
                {
                    policy["clients"] = new JsonArray(JsonValue.Create(mobileId));
                    await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{authz}/policy/client/{policyId}", policy, ct), "the token-exchange policy", ct);
                }
                break;
            }
            if (attempt == 1) break;
            await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{authz}/policy/client", new JsonObject
            {
                ["name"] = TokenExchangePolicy,
                ["description"] = "The customer app may exchange a Google or Apple token",
                ["logic"] = "POSITIVE",
                ["clients"] = new JsonArray(JsonValue.Create(mobileId)),
            }, ct), "the token-exchange policy", ct);
        }
        if (policyId is null) throw new InvalidOperationException("Keycloak made no token-exchange policy");

        foreach (var (alias, permissionId) in permissionIds)
        {
            var permission = await client.GetFromJsonAsync<JsonObject>($"{authz}/permission/scope/{permissionId}", ct);
            if (permission is null) continue;
            var given = await client.GetFromJsonAsync<JsonArray>($"{authz}/policy/{permissionId}/associatedPolicies", ct) ?? [];
            if (given.OfType<JsonObject>().Any(p => p["id"]?.GetValue<string>() == policyId)) continue;
            permission["policies"] = new JsonArray(JsonValue.Create(policyId));
            permission["decisionStrategy"] = "AFFIRMATIVE";
            await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{authz}/permission/scope/{permissionId}", permission, ct), $"the token-exchange permission on {alias}", ct);
        }
    }

    public async Task EnsureProfileFieldsAsync(string realm, string country, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var endpoint = $"{Base}/admin/realms/{realm}/users/profile";
        if (await client.GetFromJsonAsync<JsonObject>(endpoint, ct) is not { } profile || profile["attributes"] is not JsonArray attributes) return;
        // Both, not either: the second must run even when the first changed something
        var names = Templates.WithNameFields(attributes);
        var phone = Templates.WithPhoneRule(attributes, country);
        if (names || phone)
            await ThrowIfRefusedAsync(await client.PutAsJsonAsync(endpoint, profile, ct), $"the name and phone fields in {realm}", ct);
    }

    public async Task EnsureHubAsync(CancellationToken ct)
    {
        var kinds = Templates.SocialKinds(options.Value);
        if (kinds.Count == 0) return;

        var client = await AdminClientAsync(ct);
        var hub = TenantNaming.HubRealm;
        var admin = $"{Base}/admin/realms/{hub}";
        if (!await RealmExistsAsync(hub, ct))
            await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{Base}/admin/realms", Templates.HubRealm(), ct), "the hub realm", ct);

        // A hub record is a pass through: Apple gives a name only the first time, and nobody should be
        // asked for one at the hub's door, so nothing in its profile is required
        if (await client.GetFromJsonAsync<JsonObject>($"{admin}/users/profile", ct) is { } profile && profile["attributes"] is JsonArray attributes)
        {
            var changed = false;
            foreach (var attribute in attributes.OfType<JsonObject>())
            {
                if (attribute["name"]?.GetValue<string>() is "email" or "firstName" or "lastName" && attribute["required"] is not null)
                {
                    attribute.Remove("required");
                    changed = true;
                }
            }
            if (changed)
                await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/users/profile", profile, ct), "the hub's user profile", ct);
        }

        await UpsertProvidersAsync(client, hub, Templates.HubProviders(options.Value), ct);
        foreach (var kind in kinds) await EnsureHubFlowAsync(client, kind, ct);
    }

    /// <summary>
    /// The hub's browser flow for one provider: the identity-provider redirector alone, set to it, so a
    /// business's client bound to it goes straight to Google or Apple. No cookie step: a person signed in
    /// at the hub with Google who taps Apple for a business must reach Apple, not be handed back as Google.
    /// </summary>
    private async Task<string> EnsureHubFlowAsync(HttpClient client, string kind, CancellationToken ct)
    {
        var admin = $"{Base}/admin/realms/{TenantNaming.HubRealm}/authentication";
        var alias = TenantNaming.HubFlow(kind);
        string? FlowId(JsonArray? flows) => flows?.FirstOrDefault(f => f?["alias"]?.GetValue<string>() == alias)?["id"]?.GetValue<string>();

        if (FlowId(await client.GetFromJsonAsync<JsonArray>($"{admin}/flows", ct)) is { } existing) return existing;

        await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/flows", new JsonObject
        {
            ["alias"] = alias,
            ["description"] = $"Straight to {kind}, for the businesses' clients",
            ["providerId"] = "basic-flow",
            ["topLevel"] = true,
            ["builtIn"] = false,
        }, ct), $"the hub flow {alias}", ct);
        await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/flows/{alias}/executions/execution", new JsonObject { ["provider"] = "identity-provider-redirector" }, ct), $"the redirector in {alias}", ct);

        var execution = (await client.GetFromJsonAsync<JsonArray>($"{admin}/flows/{alias}/executions", ct))!.OfType<JsonObject>().Single();
        execution["requirement"] = "REQUIRED";
        await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/flows/{alias}/executions", execution, ct), $"the redirector in {alias}", ct);
        await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/executions/{execution["id"]!.GetValue<string>()}/config", new JsonObject
        {
            ["alias"] = alias,
            ["config"] = new JsonObject { ["defaultProvider"] = kind },
        }, ct), $"the redirector's provider in {alias}", ct);

        return FlowId(await client.GetFromJsonAsync<JsonArray>($"{admin}/flows", ct)) ?? throw new InvalidOperationException($"The hub flow {alias} was made but cannot be found.");
    }

    public async Task EnsureTenantBrokersAsync(string slug, CancellationToken ct)
    {
        var kinds = Templates.SocialKinds(options.Value);
        if (kinds.Count == 0) return;

        var client = await AdminClientAsync(ct);
        var hub = $"{Base}/admin/realms/{TenantNaming.HubRealm}";
        var brokers = new JsonArray();
        foreach (var kind in kinds)
        {
            var flowId = await EnsureHubFlowAsync(client, kind, ct);
            var clientId = TenantNaming.HubClient(slug, kind);
            var found = (await client.GetFromJsonAsync<JsonArray>($"{hub}/clients?clientId={Uri.EscapeDataString(clientId)}", ct))?.OfType<JsonObject>().FirstOrDefault();
            string secret;
            if (found is null)
            {
                secret = TenantNaming.NewSecret();
                await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{hub}/clients", Templates.HubClient(slug, kind, secret, flowId, options.Value), ct), $"the hub client {clientId}", ct);
            }
            else
            {
                // Kept as it was made, the redirect and the flow put right: the business realm has the same secret
                var id = found["id"]!.GetValue<string>();
                secret = (await client.GetFromJsonAsync<JsonObject>($"{hub}/clients/{id}/client-secret", ct))?["value"]?.GetValue<string>()
                    ?? throw new InvalidOperationException($"The hub client {clientId} has no secret.");
                var wanted = Templates.HubClient(slug, kind, secret, flowId, options.Value);
                wanted["id"] = id;
                await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{hub}/clients/{id}", wanted, ct), $"the hub client {clientId}", ct);
            }
            brokers.Add(Templates.TenantBroker(slug, kind, secret, options.Value));
        }
        await UpsertProvidersAsync(client, TenantNaming.Realm(slug), brokers, ct);
    }

    public async Task RemoveTenantBrokersAsync(string slug, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var hub = $"{Base}/admin/realms/{TenantNaming.HubRealm}";
        // Both providers the platform has ever offered, whether or not it holds an app for them now
        foreach (var kind in new[] { "google", "apple" })
        {
            var gone = await client.DeleteAsync($"{Base}/admin/realms/{TenantNaming.Realm(slug)}/identity-provider/instances/{TenantNaming.BrokerAlias(kind)}", ct);
            if (gone.StatusCode != HttpStatusCode.NotFound) gone.EnsureSuccessStatusCode();

            var clientId = TenantNaming.HubClient(slug, kind);
            var response = await client.GetAsync($"{hub}/clients?clientId={Uri.EscapeDataString(clientId)}", ct);
            if (response.StatusCode == HttpStatusCode.NotFound) continue; // no hub at all
            response.EnsureSuccessStatusCode();
            foreach (var found in (await response.Content.ReadFromJsonAsync<JsonArray>(ct) ?? []).OfType<JsonObject>())
            {
                var deleted = await client.DeleteAsync($"{hub}/clients/{found["id"]!.GetValue<string>()}", ct);
                if (deleted.StatusCode != HttpStatusCode.NotFound) deleted.EnsureSuccessStatusCode();
            }
        }
    }

    /// <summary>Each provider in, as given: posted when new, put over the one there by its alias (a rotated secret lands).</summary>
    private async Task UpsertProvidersAsync(HttpClient client, string realm, JsonArray wanted, CancellationToken ct)
    {
        var admin = $"{Base}/admin/realms/{realm}";
        var existing = await client.GetFromJsonAsync<JsonArray>($"{admin}/identity-provider/instances", ct) ?? [];
        foreach (var provider in wanted.Select(p => (JsonObject)p!.DeepClone()))
        {
            var alias = provider["alias"]!.GetValue<string>();
            var found = existing.FirstOrDefault(p => p?["alias"]?.GetValue<string>() == alias) as JsonObject;
            if (found is null)
            {
                await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/identity-provider/instances", provider, ct), $"the {alias} identity provider in {realm}", ct);
            }
            else
            {
                provider["internalId"] = found["internalId"]?.GetValue<string>();
                await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/identity-provider/instances/{alias}", provider, ct), $"the {alias} identity provider in {realm}", ct);
            }
        }
    }

    public async Task EnsureRememberMeAsync(string realm, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var body = new JsonObject
        {
            ["rememberMe"] = true,
            ["ssoSessionIdleTimeoutRememberMe"] = Templates.RememberMeSeconds,
            ["ssoSessionMaxLifespanRememberMe"] = Templates.RememberMeSeconds,
        };
        var response = await client.PutAsJsonAsync($"{Base}/admin/realms/{realm}", body, ct);
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException($"Keycloak refused Remember me for {realm} ({(int)response.StatusCode}): {await response.Content.ReadAsStringAsync(ct)}");
    }

    public async Task EnsureWebSignInAsync(string realm, IReadOnlyList<WebSignInClient> clients, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var admin = $"{Base}/admin/realms/{realm}";

        // The realm's tokens: five-minute access tokens whatever the realm said before, and a
        // refresh token rotated on each renewal, forgiven one reuse (a reply lost on the way)
        var current = await client.GetFromJsonAsync<JsonObject>(admin, ct);
        var realmUpdate = new JsonObject();
        if (current?["accessTokenLifespan"]?.GetValue<int>() != Templates.AccessTokenSeconds)
        {
            realmUpdate["accessTokenLifespan"] = Templates.AccessTokenSeconds;
            realmUpdate["accessTokenLifespanForImplicitFlow"] = Templates.AccessTokenSeconds;
        }
        if (current?["revokeRefreshToken"]?.GetValue<bool>() != true || current?["refreshTokenMaxReuse"]?.GetValue<int>() != Templates.RefreshTokenMaxReuse)
        {
            realmUpdate["revokeRefreshToken"] = true;
            realmUpdate["refreshTokenMaxReuse"] = Templates.RefreshTokenMaxReuse;
        }
        if (realmUpdate.Count > 0)
            await ThrowIfRefusedAsync(await client.PutAsJsonAsync(admin, realmUpdate, ct), $"the token settings of {realm}", ct);

        foreach (var wanted in clients)
        {
            var found = await client.GetFromJsonAsync<JsonArray>($"{admin}/clients?clientId={Uri.EscapeDataString(wanted.ClientId)}", ct) ?? [];
            if (found.FirstOrDefault()?["id"]?.GetValue<string>() is not { } id) continue;
            var rep = await client.GetFromJsonAsync<JsonObject>($"{admin}/clients/{id}", ct);
            if (rep is null) continue;

            // The wildcard under the app's host gives way to its callback; every other redirect stays
            var redirects = (rep["redirectUris"] as JsonArray ?? [])
                .Select(r => r?.GetValue<string>())
                .OfType<string>()
                .Where(r => r != wanted.Wildcard && r != wanted.Callback)
                .Prepend(wanted.Callback)
                .ToList();
            rep["redirectUris"] = new JsonArray(redirects.Select(r => (JsonNode)JsonValue.Create(r)!).ToArray());

            var attributes = rep["attributes"] as JsonObject ?? new JsonObject();
            attributes["post.logout.redirect.uris"] = wanted.PostLogout;
            if (wanted.Limited)
            {
                attributes["client.session.idle.timeout"] = wanted.IdleSeconds.ToString(System.Globalization.CultureInfo.InvariantCulture);
                attributes["client.session.max.lifespan"] = wanted.MaxSeconds.ToString(System.Globalization.CultureInfo.InvariantCulture);
                // Its lasting (offline) sign-in: the realm's, or this app's own shorter time unused; never an end date
                if (wanted.OfflineIdleSeconds is { } offlineIdle)
                    attributes["client.offline.session.idle.timeout"] = offlineIdle.ToString(System.Globalization.CultureInfo.InvariantCulture);
                else
                    attributes.Remove("client.offline.session.idle.timeout");
                attributes.Remove("client.offline.session.max.lifespan");
            }
            rep["attributes"] = attributes;
            // The customers' web app takes a phone number and its code on its own page, as their phone app does
            if (wanted.Customer) rep["directAccessGrantsEnabled"] = true;
            await ThrowIfRefusedAsync(await client.PutAsJsonAsync($"{admin}/clients/{id}", rep, ct), $"client {wanted.ClientId} in {realm}", ct);
        }
    }

    public async Task EnsureAccountConsoleAsync(string realm, CancellationToken ct)
    {
        var client = await AdminClientAsync(ct);
        var admin = $"{Base}/admin/realms/{realm}";
        var scopes = await client.GetFromJsonAsync<JsonArray>($"{admin}/client-scopes", ct) ?? [];
        string? ScopeId(string name) => scopes.FirstOrDefault(s => s?["name"]?.GetValue<string>() == name)?["id"]?.GetValue<string>();

        // resource_access.account.roles, where the account API looks for manage-account
        if (ScopeId("roles") is { } roles)
        {
            var mappers = await client.GetFromJsonAsync<JsonArray>($"{admin}/client-scopes/{roles}/protocol-mappers/models", ct) ?? [];
            if (!mappers.Any(m => m?["protocolMapper"]?.GetValue<string>() == Templates.ClientRolesMapperType))
                await ThrowIfRefusedAsync(await client.PostAsJsonAsync($"{admin}/client-scopes/{roles}/protocol-mappers/models", Templates.ClientRolesMapper(), ct), $"the client roles mapper in {realm}", ct);
        }

        var found = await client.GetFromJsonAsync<JsonArray>($"{admin}/clients?clientId=account-console", ct) ?? [];
        if (found.FirstOrDefault()?["id"]?.GetValue<string>() is not { } console) return;
        var current = (await client.GetFromJsonAsync<JsonArray>($"{admin}/clients/{console}/default-client-scopes", ct) ?? [])
            .Select(s => s?["name"]?.GetValue<string>()).ToHashSet();
        // basic is Keycloak's own home of sub; our templates put sub in openid instead. Whichever the realm has.
        foreach (var name in Templates.AccountConsoleScopes)
        {
            if (current.Contains(name) || ScopeId(name) is not { } id) continue;
            await ThrowIfRefusedAsync(await client.PutAsync($"{admin}/clients/{console}/default-client-scopes/{id}", null, ct), $"scope {name} on account-console in {realm}", ct);
        }
    }

    private static async Task ThrowIfRefusedAsync(HttpResponseMessage response, string what, CancellationToken ct)
    {
        using (response)
        {
            if (response.IsSuccessStatusCode || response.StatusCode == HttpStatusCode.Conflict) return;
            throw new InvalidOperationException($"Keycloak refused {what} ({(int)response.StatusCode}): {await response.Content.ReadAsStringAsync(ct)}");
        }
    }

    public async Task<IReadOnlyList<string>> ImpersonateAsync(string realm, string userId, string publicAuthHost, CancellationToken ct)
    {
        // Keycloak (KC_PROXY_HEADERS=xforwarded) mints the cookies for the host and scheme the browser will use, not for the
        // internal name. It also checks the admin token's issuer against that same host, so the token for this one call is
        // minted through the same forwarded headers (the cached one was issued for the internal name and would be refused).
        var client = httpClientFactory.CreateClient("keycloak");
        using var grant = new HttpRequestMessage(HttpMethod.Post, $"{Base}/realms/master/protocol/openid-connect/token")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "password",
                ["client_id"] = "admin-cli",
                ["username"] = options.Value.KeycloakAdminUser,
                ["password"] = options.Value.KeycloakAdminPassword,
            }),
        };
        grant.Headers.Add("X-Forwarded-Proto", "https");
        grant.Headers.Add("X-Forwarded-Host", publicAuthHost);
        using var granted = await client.SendAsync(grant, ct);
        granted.EnsureSuccessStatusCode();
        var token = (await granted.Content.ReadFromJsonAsync<JsonObject>(ct))!["access_token"]!.GetValue<string>();

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{Base}/admin/realms/{realm}/users/{userId}/impersonation");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.Add("X-Forwarded-Proto", "https");
        request.Headers.Add("X-Forwarded-Host", publicAuthHost);
        using var response = await client.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException($"Keycloak refused the impersonation ({(int)response.StatusCode}): {await response.Content.ReadAsStringAsync(ct)}");
        return response.Headers.TryGetValues("Set-Cookie", out var cookies) ? cookies.ToList() : [];
    }
}

/// <summary>Talks to a freshly stamped stack through its gateway on the shared network.</summary>
public sealed class HttpTenantStack(IStackProxy proxy, ILogger<HttpTenantStack> logger) : ITenantStack
{
    public async Task WaitHealthyAsync(Tenant tenant, TimeSpan timeout, CancellationToken ct)
    {
        var deadline = DateTimeOffset.UtcNow + timeout;
        // The services the plan stamps; a module's service that is not there has no probe to answer
        var pending = PlanCatalog.Services(tenant).ToHashSet();
        while (pending.Count > 0)
        {
            foreach (var service in pending.ToArray())
            {
                try
                {
                    using var response = await proxy.SendAsync(tenant, HttpMethod.Get, $"/health/{service}", null, StackAuth.Anonymous, ct);
                    if (response.IsSuccessStatusCode) pending.Remove(service);
                }
                // Not up yet: refused, dropped, or hanging past the client's timeout (which surfaces as a cancellation that is not ours)
                catch (Exception ex) when (ex is HttpRequestException || (ex is OperationCanceledException or TimeoutException && !ct.IsCancellationRequested)) { }
            }
            if (pending.Count == 0) break;
            if (DateTimeOffset.UtcNow > deadline)
                throw new TimeoutException($"Still not healthy after {timeout}: {string.Join(", ", pending)}");
            logger.LogInformation("Waiting for {Count} services: {Pending}", pending.Count, string.Join(", ", pending));
            await Task.Delay(TimeSpan.FromSeconds(5), ct);
        }
    }

    public async Task<JsonObject?> ReadBrandAsync(Tenant tenant, CancellationToken ct)
    {
        using var response = await proxy.SendAsync(tenant, HttpMethod.Get, "/api/tenant", null, StackAuth.Anonymous, ct);
        return response.IsSuccessStatusCode ? await response.Content.ReadFromJsonAsync<JsonObject>(ct) : null;
    }

    public async Task PushEntitlementsAsync(Tenant tenant, JsonObject entitled, CancellationToken ct)
    {
        using var put = await proxy.SendAsync(tenant, HttpMethod.Put, "/api/tenant/entitlements", JsonContent.Create(entitled), StackAuth.Control, ct);
        if (!put.IsSuccessStatusCode)
            throw new InvalidOperationException($"The stack refused the entitlements ({(int)put.StatusCode}): {await put.Content.ReadAsStringAsync(ct)}");
    }

    public async Task SeedBrandAsync(Tenant tenant, JsonObject brand, IReadOnlyDictionary<string, string> images, CancellationToken ct)
    {
        using var put = await proxy.SendAsync(tenant, HttpMethod.Put, "/api/tenant", JsonContent.Create(brand), StackAuth.Control, ct);
        if (!put.IsSuccessStatusCode)
            throw new InvalidOperationException($"The stack refused the brand ({(int)put.StatusCode}): {await put.Content.ReadAsStringAsync(ct)}");

        foreach (var (slot, path) in images)
        {
            using var form = new MultipartFormDataContent();
            var file = new ByteArrayContent(await File.ReadAllBytesAsync(path, ct));
            file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
            form.Add(file, "file", $"{slot}.png");
            using var upload = await proxy.SendAsync(tenant, HttpMethod.Put, $"/api/tenant/images/{slot}", form, StackAuth.Control, ct);
            if (!upload.IsSuccessStatusCode)
                throw new InvalidOperationException($"The stack refused the {slot} ({(int)upload.StatusCode}): {await upload.Content.ReadAsStringAsync(ct)}");
        }
    }

    public async Task<string> ImportMenuAsync(Tenant tenant, string menu, CancellationToken ct)
    {
        using var content = new StringContent(menu, System.Text.Encoding.UTF8, "application/json");
        using var response = await proxy.SendAsync(tenant, HttpMethod.Post, "/api/catalog/menu/import?api-version=1.0", content, StackAuth.Control, ct);
        var body = await response.Content.ReadAsStringAsync(ct);
        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException($"The stack refused the menu ({(int)response.StatusCode}): {body}");
        var result = JsonNode.Parse(body);
        return $"{result?["itemIds"]?.AsArray().Count ?? 0} items in {result?["categoriesCreated"]?.GetValue<int>() ?? 0} new categories";
    }
}

// ---------- dry run: records, answers yes ----------

public sealed class DryRunKeycloakAdmin(ILogger<DryRunKeycloakAdmin> logger) : IKeycloakAdmin
{
    public Dictionary<string, string> Realms { get; } = [];
    public Task<bool> RealmExistsAsync(string realm, CancellationToken ct) => Task.FromResult(Realms.ContainsKey(realm));
    public Task CreateRealmAsync(string realmJson, CancellationToken ct)
    {
        var realm = JsonNode.Parse(realmJson)!["realm"]!.GetValue<string>();
        Realms[realm] = realmJson;
        logger.LogInformation("(dry run) create realm {Realm} ({Bytes} bytes)", realm, realmJson.Length);
        return Task.CompletedTask;
    }
    public Task DeleteRealmAsync(string realm, CancellationToken ct) { Realms.Remove(realm); return Task.CompletedTask; }
    public Task<string> EnsureUserAsync(string realm, string email, string firstName, string password, IReadOnlyList<string> realmRoles, CancellationToken ct)
    {
        logger.LogInformation("(dry run) owner {Email} in {Realm} with {Roles}", email, realm, string.Join(",", realmRoles));
        return Task.FromResult(Guid.NewGuid().ToString());
    }
    public Task<string?> FindUserIdAsync(string realm, string email, CancellationToken ct) => Task.FromResult<string?>($"dry-run-{email}");
    public Task<bool> HasRequiredActionAsync(string realm, string email, string action, CancellationToken ct) => Task.FromResult(true);
    public Task<string> LinkSocialAsync(string realm, string email, string alias, string subject, CancellationToken ct) => Task.FromResult("none");
    public Task SetRealmSmtpAsync(string realm, string smtpServerJson, CancellationToken ct) { logger.LogInformation("(dry run) smtp on {Realm}", realm); return Task.CompletedTask; }
    public Task EnsureRealmUpToDateAsync(string realm, string apiUrl, string assistantSecret, CancellationToken ct)
    {
        // The template must still yield the parts, so a broken realm file fails a dry run too
        var parts = Templates.AssistantRealmParts(apiUrl, assistantSecret);
        logger.LogInformation("(dry run) realm {Realm} up to date: {Roles} staff roles, mcp scope, {Clients} clients, {Policies} policies", realm, RoleNames.RealmStaffRoles.Count, parts.Clients.Count, parts.Policies.Count);
        return Task.CompletedTask;
    }
    public Task EnsureSocialProvidersAsync(string realm, string? appId, CancellationToken ct)
    {
        logger.LogInformation("(dry run) social providers in {Realm}, own app {AppId}", realm, appId ?? "none");
        return Task.CompletedTask;
    }
    public List<string> AccountConsolesEnsured { get; } = [];
    public Task EnsureHubAsync(CancellationToken ct)
    {
        logger.LogInformation("(dry run) hub realm {Realm}: {Providers} providers", TenantNaming.HubRealm, Templates.HubProviders(new PlatformOptions()).Count);
        return Task.CompletedTask;
    }
    public Task EnsureTenantBrokersAsync(string slug, CancellationToken ct) { logger.LogInformation("(dry run) {Slug} signs in through the hub", slug); return Task.CompletedTask; }
    public Task EnsureProfileFieldsAsync(string realm, string country, CancellationToken ct) { logger.LogInformation("(dry run) first and last name and the {Country} phone in {Realm}", country, realm); return Task.CompletedTask; }
    public Task RemoveTenantBrokersAsync(string slug, CancellationToken ct) { logger.LogInformation("(dry run) {Slug} off the hub", slug); return Task.CompletedTask; }
    public Task EnsureRememberMeAsync(string realm, CancellationToken ct)
    {
        logger.LogInformation("(dry run) remember me in {Realm}", realm);
        return Task.CompletedTask;
    }
    public List<string> WebSignInsEnsured { get; } = [];
    public Task EnsureWebSignInAsync(string realm, IReadOnlyList<WebSignInClient> clients, CancellationToken ct)
    {
        WebSignInsEnsured.Add(realm);
        logger.LogInformation("(dry run) web sign-in hardened in {Realm}: {Clients}", realm, string.Join(", ", clients.Select(c => c.Callback)));
        return Task.CompletedTask;
    }
    public Task EnsureAccountConsoleAsync(string realm, CancellationToken ct)
    {
        AccountConsolesEnsured.Add(realm);
        logger.LogInformation("(dry run) account console in {Realm}", realm);
        return Task.CompletedTask;
    }
    public Task<IReadOnlyList<string>> ImpersonateAsync(string realm, string userId, string publicAuthHost, CancellationToken ct)
        => Task.FromResult<IReadOnlyList<string>>([$"KEYCLOAK_IDENTITY=dry-run; Path=/realms/{realm}/; Secure; HttpOnly; SameSite=None"]);
}

public sealed class DryRunTenantStack(DryRunStackProxy proxy, ILogger<DryRunTenantStack> logger) : ITenantStack
{
    public Task WaitHealthyAsync(Tenant tenant, TimeSpan timeout, CancellationToken ct) { logger.LogInformation("(dry run) {Gateway} healthy", TenantNaming.Gateway(tenant.Slug)); return Task.CompletedTask; }
    public Task<JsonObject?> ReadBrandAsync(Tenant tenant, CancellationToken ct) => Task.FromResult<JsonObject?>(proxy.BrandOf(tenant));
    public async Task PushEntitlementsAsync(Tenant tenant, JsonObject entitled, CancellationToken ct)
    {
        using var response = await proxy.SendAsync(tenant, HttpMethod.Put, "/api/tenant/entitlements", JsonContent.Create(entitled), StackAuth.Control, ct);
        logger.LogInformation("(dry run) entitlements for {Slug}: {Entitled}", tenant.Slug, entitled.ToJsonString());
    }
    public async Task SeedBrandAsync(Tenant tenant, JsonObject brand, IReadOnlyDictionary<string, string> images, CancellationToken ct)
    {
        // Through the same double the control app reads, so what was seeded is what it shows
        using var response = await proxy.SendAsync(tenant, HttpMethod.Put, "/api/tenant", JsonContent.Create(brand), StackAuth.Control, ct);
        logger.LogInformation("(dry run) brand seeded for {Slug} with {Count} image(s): {Brand}", tenant.Slug, images.Count, brand.ToJsonString());
    }

    public Task<string> ImportMenuAsync(Tenant tenant, string menu, CancellationToken ct)
    {
        logger.LogInformation("(dry run) menu imported for {Slug}: {Bytes} bytes", tenant.Slug, menu.Length);
        return Task.FromResult("the menu (dry run)");
    }
}
