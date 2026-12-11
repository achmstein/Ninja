using System.ComponentModel;
using System.Security.Claims;
using Ninja.Loyalty.API.Infrastructure;
using Ninja.Loyalty.API.Model;
using Ninja.ServiceDefaults;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Ninja.Loyalty.API.Apis;

public static class LoyaltyApi
{
    /// 100 loyalty points = 1 EGP
    public const int RedemptionPointsPerUnit = 100;

    public static IEndpointRouteBuilder MapLoyaltyApi(this IEndpointRouteBuilder app)
    {
        var vApi = app.NewVersionedApi("Loyalty");
        var api = vApi.MapGroup("api/loyalty").HasApiVersion(1, 0);

        // Account endpoints
        api.MapGet("/accounts", GetAllAccounts)
            .WithName("ListAccounts")
            .WithSummary("List all loyalty accounts")
            .WithDescription("Get all loyalty accounts (Admin only)")
            .WithTags("Accounts")
            .RequireAuthorization("Admin");

        api.MapGet("/accounts/{userId}", GetAccountByUserId)
            .WithName("GetAccount")
            .WithSummary("Get loyalty account")
            .WithDescription("Get a loyalty account by user ID — the user themself, or till staff")
            .WithTags("Accounts")
            .RequireAuthorization();

        api.MapPost("/accounts", CreateAccount)
            .WithName("CreateAccount")
            .WithSummary("Create loyalty account")
            .WithDescription("Enroll a user in the program — themself, or the back office on their behalf")
            .WithTags("Accounts")
            .RequireAuthorization();

        api.MapGet("/accounts/{userId}/balance", GetBalance)
            .WithName("GetBalance")
            .WithSummary("Get points balance")
            .WithDescription("Get the current points balance for a user — the user themself, or till staff")
            .WithTags("Accounts")
            .RequireAuthorization();

        // Transaction endpoints
        api.MapGet("/transactions/{userId}", GetTransactions)
            .WithName("GetTransactions")
            .WithSummary("Get transaction history")
            .WithDescription("Get all transactions for a user — the user themself, or till staff")
            .WithTags("Transactions")
            .RequireAuthorization();

        api.MapPost("/transactions/earn", EarnPoints)
            .WithName("EarnPoints")
            .WithSummary("Earn points")
            .WithDescription("Add points to a user's account (Admin only)")
            .WithTags("Transactions")
            .RequireAuthorization("Admin");

        api.MapPost("/transactions/adjust", AdjustPoints)
            .WithName("AdjustPoints")
            .WithSummary("Adjust points")
            .WithDescription("Manual adjustment of points (Admin only)")
            .WithTags("Transactions")
            .RequireAuthorization("Admin");

        api.MapPost("/transactions/{id:int}/void", VoidAdjustment)
            .WithName("VoidPointsAdjustment")
            .WithSummary("Take back a manual adjustment, with a reason (Admin only)")
            .WithDescription("The line stays on the statement, marked; the balance, the lifetime points it added and the tier are as before. Refused when the customer has already spent the points.")
            .WithTags("Transactions")
            .RequireAuthorization("Admin");

        // Tier endpoints
        api.MapGet("/tiers", GetTierInfo)
            .WithName("GetTierInfo")
            .WithSummary("Get tier information")
            .WithDescription("Get loyalty tier thresholds and benefits")
            .WithTags("Tiers");

        // Points value endpoint (public)
        api.MapGet("/points-value", GetPointsValue)
            .WithName("GetPointsValue")
            .WithSummary("Get discount value for points")
            .WithDescription("Convert loyalty points to their currency discount value")
            .WithTags("Points");

        // Stats endpoints
        api.MapGet("/stats", GetStats)
            .WithName("GetStats")
            .WithSummary("Get loyalty stats")
            .WithDescription("Get loyalty program statistics (Admin only)")
            .WithTags("Stats")
            .RequireAuthorization("Admin");

        return app;
    }

    // Account endpoints
    public static async Task<Ok<List<AccountDto>>> GetAllAccounts(
        LoyaltyContext context,
        [FromQuery] int? first,
        [FromQuery] int? max)
    {
        var query = context.Accounts.OrderByDescending(a => a.LifetimePoints).AsQueryable();

        if (first.HasValue)
            query = query.Skip(first.Value);
        if (max.HasValue)
            query = query.Take(max.Value);
        else
            query = query.Take(50);

        var accounts = await query.ToListAsync();
        return TypedResults.Ok(accounts.Select(a => new AccountDto(a)).ToList());
    }

    public static async Task<Results<Ok<AccountDto>, NotFound, ForbidHttpResult>> GetAccountByUserId(
        LoyaltyContext context,
        ClaimsPrincipal user,
        [Description("The user ID")] string userId)
    {
        // A member reads their own card; the till reads the customer's in front of it
        if (!user.CanActFor(userId))
        {
            return TypedResults.Forbid();
        }

        var account = await context.Accounts.FirstOrDefaultAsync(a => a.UserId == userId);

        if (account == null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(new AccountDto(account));
    }

    public static async Task<Results<Created<AccountDto>, Conflict<ProblemDetails>, ForbidHttpResult>> CreateAccount(
        LoyaltyContext context,
        CreateAccountRequest request,
        ClaimsPrincipal user)
    {
        // Joining is the customer's own act in their app, or the back
        // office's on their behalf — never the till's: points are earned and
        // spent in the app, the till only shows them
        var isSelf = string.Equals(user.GetUserId(), request.UserId, StringComparison.Ordinal);
        var isAdmin = user.GetRoles().Contains("Admin", StringComparer.OrdinalIgnoreCase);
        if (!isSelf && !isAdmin)
        {
            return TypedResults.Forbid();
        }

        // Check if account already exists
        var existing = await context.Accounts.FirstOrDefaultAsync(a => a.UserId == request.UserId);
        if (existing != null)
        {
            return TypedResults.Conflict<ProblemDetails>(new()
            {
                Detail = "Account already exists for this user"
            });
        }

        // Joining oneself: the name is on the token. Enrolled by the back
        // office: it sends the customer's name — never the admin's own; a
        // missing one is backfilled by the profile and order events.
        var displayName = isSelf ? user.GetUserName() : request.UserDisplayName;

        var account = new LoyaltyAccount
        {
            UserId = request.UserId,
            UserDisplayName = displayName
        };

        context.Accounts.Add(account);
        await context.SaveChangesAsync();

        return TypedResults.Created($"/api/loyalty/accounts/{account.UserId}", new AccountDto(account));
    }

    public static async Task<Results<Ok<BalanceDto>, NotFound, ForbidHttpResult>> GetBalance(
        LoyaltyContext context,
        ClaimsPrincipal user,
        [Description("The user ID")] string userId)
    {
        if (!user.CanActFor(userId))
        {
            return TypedResults.Forbid();
        }

        var account = await context.Accounts.FirstOrDefaultAsync(a => a.UserId == userId);

        if (account == null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(new BalanceDto(
            account.PointsBalance,
            account.LifetimePoints,
            account.CurrentTier.ToString()
        ));
    }

    // Transaction endpoints
    public static async Task<Results<Ok<List<TransactionDto>>, NotFound, ForbidHttpResult>> GetTransactions(
        LoyaltyContext context,
        ClaimsPrincipal user,
        [Description("The user ID")] string userId,
        [FromQuery] int? first,
        [FromQuery] int? max)
    {
        if (!user.CanActFor(userId))
        {
            return TypedResults.Forbid();
        }

        var account = await context.Accounts.FirstOrDefaultAsync(a => a.UserId == userId);

        if (account == null)
        {
            return TypedResults.NotFound();
        }

        var query = context.Transactions
            .Where(t => t.AccountId == account.Id)
            .OrderByDescending(t => t.CreatedAt)
            .AsQueryable();

        if (first.HasValue)
            query = query.Skip(first.Value);
        if (max.HasValue)
            query = query.Take(max.Value);
        else
            query = query.Take(50);

        var transactions = await query.ToListAsync();
        return TypedResults.Ok(transactions.Select(t => new TransactionDto(t)).ToList());
    }

    public static async Task<Results<Ok<TransactionDto>, NotFound, BadRequest<ProblemDetails>>> EarnPoints(
        LoyaltyContext context,
        EarnPointsRequest request)
    {
        var account = await context.Accounts
            .Include(a => a.Transactions)
            .FirstOrDefaultAsync(a => a.UserId == request.UserId);

        if (account == null)
        {
            // Auto-create account if it doesn't exist
            account = new LoyaltyAccount { UserId = request.UserId, UserDisplayName = request.UserDisplayName };
            context.Accounts.Add(account);
            await context.SaveChangesAsync();
        }
        else if (!string.IsNullOrEmpty(request.UserDisplayName) && string.IsNullOrEmpty(account.UserDisplayName))
        {
            // Fill in a missing name only: the name follows the customer's profile,
            // and a caller may still hold the one from before a rename
            account.UserDisplayName = request.UserDisplayName;
        }

        try
        {
            if (!Enum.TryParse<TransactionType>(request.Type, true, out var transactionType))
            {
                return TypedResults.BadRequest<ProblemDetails>(new() { Detail = $"Invalid transaction type: {request.Type}" });
            }

            account.AddPoints(request.Points, transactionType, request.ReferenceId, request.Description);
            await context.SaveChangesAsync();

            var transaction = account.Transactions.OrderByDescending(t => t.CreatedAt).First();
            return TypedResults.Ok(new TransactionDto(transaction));
        }
        catch (ArgumentException ex)
        {
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = ex.Message });
        }
    }

    public static async Task<Results<Ok<TransactionDto>, NotFound, BadRequest<ProblemDetails>>> AdjustPoints(
        LoyaltyContext context,
        ClaimsPrincipal user,
        AdjustPointsRequest request)
    {
        var account = await context.Accounts
            .Include(a => a.Transactions)
            .FirstOrDefaultAsync(a => a.UserId == request.UserId);

        if (account == null)
        {
            return TypedResults.NotFound();
        }

        PointsTransaction transaction;
        try
        {
            transaction = account.Adjust(request.Points, request.Reason, user.GetUserName() ?? user.GetUserId() ?? "admin");
        }
        catch (InvalidOperationException ex)
        {
            return TypedResults.BadRequest(new ProblemDetails { Detail = ex.Message });
        }

        await context.SaveChangesAsync();

        return TypedResults.Ok(new TransactionDto(transaction));
    }

    public static async Task<Results<Ok<TransactionDto>, NotFound, BadRequest<ProblemDetails>>> VoidAdjustment(
        LoyaltyContext context,
        ClaimsPrincipal user,
        int id,
        VoidAdjustmentRequest request)
    {
        var transaction = await context.Transactions.FirstOrDefaultAsync(t => t.Id == id);
        if (transaction is null)
        {
            return TypedResults.NotFound();
        }

        var account = await context.Accounts.FirstAsync(a => a.Id == transaction.AccountId);
        try
        {
            account.VoidAdjustment(transaction, request.Reason, user.GetUserName() ?? user.GetUserId() ?? "admin");
        }
        catch (InvalidOperationException ex)
        {
            return TypedResults.BadRequest(new ProblemDetails { Detail = ex.Message });
        }

        await context.SaveChangesAsync();
        return TypedResults.Ok(new TransactionDto(transaction));
    }

    // Points value endpoint
    public static Ok<PointsValueDto> GetPointsValue([FromQuery] int points)
    {
        var discountValue = (double)points / RedemptionPointsPerUnit;
        return TypedResults.Ok(new PointsValueDto(points, discountValue, RedemptionPointsPerUnit));
    }

    // Tier endpoints
    public static Ok<TierInfoDto[]> GetTierInfo()
    {
        return TypedResults.Ok(new[]
        {
            new TierInfoDto("Bronze", 0, "Starting tier - 2% back on every order"),
            new TierInfoDto("Silver", 1000, "1.25x points (2.5% back)"),
            new TierInfoDto("Gold", 5000, "1.5x points (3% back) + free delivery"),
            new TierInfoDto("Platinum", 10000, "2x points (4% back) + VIP perks")
        });
    }

    // Stats endpoints
    public static async Task<Ok<LoyaltyStatsDto>> GetStats(LoyaltyContext context)
    {
        var totalAccounts = await context.Accounts.CountAsync();
        var tierCounts = await context.Accounts
            .GroupBy(a => a.CurrentTier)
            .Select(g => new { Tier = g.Key, Count = g.Count() })
            .ToListAsync();

        var (today, thisWeek, thisMonth) = StatsWindows(TenantClock.UtcNow());

        // Issued is net: points earned, given or adjusted, less those clawed
        // back for refunds and voids. Redeemed is net of redemptions given
        // back when the bill they were spent on was voided
        // The week can reach back into last month
        var earliest = thisWeek < thisMonth ? thisWeek : thisMonth;
        var since = await context.Transactions
            .Where(t => t.CreatedAt >= earliest)
            .Select(t => new { t.CreatedAt, t.Points, t.Type })
            .ToListAsync();

        int Issued(DateTime from) => since.Where(t => t.CreatedAt >= from && t.Type != TransactionType.Redemption).Sum(t => t.Points);
        int Redeemed(DateTime from) => -since.Where(t => t.CreatedAt >= from && t.Type == TransactionType.Redemption).Sum(t => t.Points);

        var outstanding = await context.Accounts.SumAsync(a => a.PointsBalance);

        return TypedResults.Ok(new LoyaltyStatsDto(
            totalAccounts,
            tierCounts.ToDictionary(t => t.Tier.ToString(), t => t.Count),
            Issued(today),
            Issued(thisWeek),
            Issued(thisMonth),
            Redeemed(today),
            Redeemed(thisWeek),
            Redeemed(thisMonth),
            outstanding,
            today,
            thisWeek,
            thisMonth
        ));
    }

    /// <summary>
    /// Where the stats' windows start, as UTC instants, in the business's own
    /// zone: today since local midnight, the week as the last seven local days
    /// with today, the month since the 1st of the local calendar month.
    /// </summary>
    public static (DateTime Today, DateTime Week, DateTime Month) StatsWindows(DateTime utcNow)
    {
        var local = TenantClock.ToLocal(utcNow).Date;
        DateTime Utc(DateTime localMidnight) => TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(localMidnight, DateTimeKind.Unspecified), TenantClock.Zone);

        return (Utc(local), Utc(local.AddDays(-6)), Utc(new DateTime(local.Year, local.Month, 1)));
    }
}

// DTOs
public record CreateAccountRequest(string UserId, string? UserDisplayName = null);
public record EarnPointsRequest(string UserId, int Points, string Type, string? ReferenceId = null, string? Description = null, string? UserDisplayName = null);
public record AdjustPointsRequest(string UserId, int Points, string Reason);

public record VoidAdjustmentRequest(string Reason);

public record AccountDto(
    int Id,
    string UserId,
    string? UserDisplayName,
    int PointsBalance,
    int LifetimePoints,
    string CurrentTier,
    DateTime CreatedAt,
    DateTime UpdatedAt)
{
    public AccountDto(LoyaltyAccount account) : this(
        account.Id,
        account.UserId,
        account.UserDisplayName,
        account.PointsBalance,
        account.LifetimePoints,
        account.CurrentTier.ToString(),
        account.CreatedAt,
        account.UpdatedAt)
    { }
}

public record BalanceDto(int Balance, int LifetimePoints, string Tier);

public record TransactionDto(
    int Id,
    int Points,
    string Type,
    string? ReferenceId,
    string? Description,  // Only used for Adjustment type
    DateTime CreatedAt,
    string? CreatedBy = null,
    DateTime? VoidedAt = null,
    string? VoidedBy = null,
    string? VoidReason = null)
{
    public TransactionDto(PointsTransaction t) : this(
        t.Id, t.Points, t.Type.ToString(), t.ReferenceId, t.Description, t.CreatedAt, t.CreatedBy, t.VoidedAt, t.VoidedBy, t.VoidReason)
    { }
}

public record TierInfoDto(string Name, int PointsRequired, string Benefits);

public record PointsValueDto(int Points, double DiscountValue, int RedemptionRate);

/// <summary>
/// The programme at a glance. Windows are the business's own (its time zone):
/// today since local midnight, this week the last seven days with today, this
/// month since the 1st; each starts at the instant given beside it.
/// </summary>
/// <param name="PointsIssuedToday">Points earned, given or adjusted, net of those clawed back by refunds and voids.</param>
/// <param name="PointsRedeemedToday">Points spent on orders, net of those given back when their bill was voided.</param>
/// <param name="PointsOutstanding">Every account's balance together: what the business still owes in points.</param>
public record LoyaltyStatsDto(
    int TotalAccounts,
    Dictionary<string, int> AccountsByTier,
    int PointsIssuedToday,
    int PointsIssuedThisWeek,
    int PointsIssuedThisMonth,
    int PointsRedeemedToday = 0,
    int PointsRedeemedThisWeek = 0,
    int PointsRedeemedThisMonth = 0,
    int PointsOutstanding = 0,
    DateTime? TodayStartsAt = null,
    DateTime? WeekStartsAt = null,
    DateTime? MonthStartsAt = null
);
