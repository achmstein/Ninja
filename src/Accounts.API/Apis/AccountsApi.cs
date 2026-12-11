using System.ComponentModel;
using Ninja.Accounts.API.Application.Commands;
using Ninja.Accounts.API.Application.Queries;
using Ninja.Accounts.Domain.Exceptions;
using Ninja.ServiceDefaults;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Ninja.Accounts.API.Apis;

public static class AccountsApi
{
    public static IEndpointRouteBuilder MapAccountsApi(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("api/accounts");

        // Customer endpoints (Mobile App)
        api.MapGet("/my", GetMyAccount)
            .WithName("GetMyAccount")
            .WithSummary("Get my account")
            .WithDescription("Get the current user's account balance and recent transactions")
            .WithTags("Customer")
            .RequireAuthorization();

        api.MapGet("/my/transactions", GetMyTransactions)
            .WithName("GetMyTransactions")
            .WithSummary("Get my transactions")
            .WithDescription("Get the full transaction history for the current user")
            .WithTags("Customer")
            .RequireAuthorization();

        // Admin endpoints
        api.MapGet("/", GetAllAccounts)
            .WithName("GetAllAccounts")
            .WithSummary("List all accounts")
            .WithDescription("Get all customer accounts with balances (Admin only)")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        api.MapGet("/search", SearchAccounts)
            .WithName("SearchAccounts")
            .WithSummary("Search accounts")
            .WithDescription("Search customer accounts by name (Admin only)")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        // The till reads a balance, never the ledger: "owes 340" on the
        // customer's card and beside their name when a bill goes on account
        api.MapGet("/{customerId}/balance", GetAccountBalance)
            .WithName("GetAccountBalance")
            .WithSummary("Get a customer's tab balance")
            .WithDescription("Balance alone, no transactions (till staff). 404 when the customer has no tab yet. Positive = owed.")
            .WithTags("Pos")
            .RequireAuthorization("Pos");

        api.MapGet("/{customerId}", GetAccountByCustomerId)
            .WithName("GetAccountByCustomerId")
            .WithSummary("Get customer account")
            .WithDescription("Get a specific customer's account details (Admin only)")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        api.MapPost("/{customerId}/charge", AddCharge)
            .WithName("AddCharge")
            .WithSummary("Add charge")
            .WithDescription("Add a charge to a customer's account (Admin only)")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        api.MapPost("/{customerId}/payment", RecordPayment)
            .WithName("RecordPayment")
            .WithSummary("Record payment")
            .WithDescription("Record a payment for a customer's account (Admin only)")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        api.MapPost("/{customerId}/transactions/{transactionId:int}/void", VoidTransaction)
            .WithName("VoidAccountTransaction")
            .WithSummary("Take back a charge or payment keyed by hand")
            .WithDescription("The line stays on the tab, marked with the reason, and the balance is what it was without it. Lines the till posted are corrected on their bill.")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        return app;
    }

    public static async Task<Results<Ok, BadRequest<ProblemDetails>>> VoidTransaction(
        [FromServices] IMediator mediator,
        HttpContext httpContext,
        string customerId,
        int transactionId,
        VoidTransactionRequest request)
    {
        var adminName = httpContext.User.GetUserName() ?? httpContext.User.GetUserId() ?? "admin";

        try
        {
            await mediator.Send(new VoidTransactionCommand(customerId, transactionId, request.Reason, adminName));
            return TypedResults.Ok();
        }
        catch (AccountsDomainException ex)
        {
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = ex.Message });
        }
    }

    // Customer endpoints
    public static async Task<Ok<AccountViewModel?>> GetMyAccount(
        [FromServices] IAccountQueries queries,
        HttpContext httpContext)
    {
        var customerId = httpContext.User.GetUserId();
        if (string.IsNullOrEmpty(customerId))
        {
            return TypedResults.Ok<AccountViewModel?>(null);
        }

        var account = await queries.GetAccountByCustomerIdAsync(customerId);

        // A line staff keyed by mistake and took back is the back office's business, not the customer's
        account?.Transactions.RemoveAll(t => t.VoidedAt is not null);
        return TypedResults.Ok<AccountViewModel?>(account);
    }

    public static async Task<Ok<IEnumerable<TransactionViewModel>>> GetMyTransactions(
        [FromServices] IAccountQueries queries,
        HttpContext httpContext,
        [Description("Maximum number of transactions to return")] int? limit = null)
    {
        var customerId = httpContext.User.GetUserId();
        if (string.IsNullOrEmpty(customerId))
        {
            return TypedResults.Ok<IEnumerable<TransactionViewModel>>([]);
        }

        var transactions = await queries.GetTransactionsByCustomerIdAsync(customerId, limit);
        return TypedResults.Ok(transactions.Where(t => t.VoidedAt is null));
    }

    // Admin endpoints
    public static async Task<Ok<IEnumerable<AccountSummaryViewModel>>> GetAllAccounts(
        [FromServices] IAccountQueries queries)
    {
        var accounts = await queries.GetAllAccountsAsync();
        return TypedResults.Ok(accounts);
    }

    public static async Task<Ok<IEnumerable<AccountSummaryViewModel>>> SearchAccounts(
        [FromServices] IAccountQueries queries,
        [Description("Search term for customer name")] string? q = null)
    {
        var accounts = await queries.SearchAccountsAsync(q);
        return TypedResults.Ok(accounts);
    }

    public static async Task<Results<Ok<AccountSummaryViewModel>, NotFound>> GetAccountBalance(
        [FromServices] IAccountQueries queries,
        [Description("The customer ID")] string customerId)
    {
        var account = await queries.GetAccountSummaryByCustomerIdAsync(customerId);
        return account == null ? TypedResults.NotFound() : TypedResults.Ok(account);
    }

    public static async Task<Results<Ok<AccountViewModel>, NotFound>> GetAccountByCustomerId(
        [FromServices] IAccountQueries queries,
        [Description("The customer ID")] string customerId)
    {
        var account = await queries.GetAccountByCustomerIdAsync(customerId);
        if (account == null)
        {
            return TypedResults.NotFound();
        }
        return TypedResults.Ok(account);
    }

    public static async Task<Results<Ok, BadRequest<ProblemDetails>>> AddCharge(
        [FromServices] IMediator mediator,
        HttpContext httpContext,
        [Description("The customer ID")] string customerId,
        AddChargeRequest request,
        [FromHeader(Name = "x-requestid")] Guid? requestId = null)
    {
        var adminName = httpContext.User.GetUserName() ?? httpContext.User.GetUserId() ?? "admin";

        try
        {
            var command = new AddChargeCommand(
                customerId,
                request.CustomerName,
                request.Amount,
                request.Description,
                adminName,
                requestId is { } key ? $"manual:{key}" : null)
            { On = request.Date };

            await mediator.Send(command);
            return TypedResults.Ok();
        }
        catch (AccountsDomainException ex)
        {
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = ex.Message });
        }
    }

    public static async Task<Results<Ok, NotFound, BadRequest<ProblemDetails>>> RecordPayment(
        [FromServices] IMediator mediator,
        HttpContext httpContext,
        [Description("The customer ID")] string customerId,
        RecordPaymentRequest request,
        [FromHeader(Name = "x-requestid")] Guid? requestId = null)
    {
        var adminName = httpContext.User.GetUserName() ?? httpContext.User.GetUserId() ?? "admin";

        try
        {
            var command = new RecordPaymentCommand(
                customerId,
                request.Amount,
                request.Description,
                adminName,
                // The screen's key for this one entry: trying again cannot post it twice
                requestId is { } key ? $"manual:{key}" : null)
            { On = request.Date };

            await mediator.Send(command);
            return TypedResults.Ok();
        }
        catch (AccountsDomainException ex)
        {
            if (ex.Message.Contains("not found"))
            {
                return TypedResults.NotFound();
            }
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = ex.Message });
        }
    }
}

public record AddChargeRequest(
    decimal Amount,
    string? Description = null,
    string? CustomerName = null,
    [property: Description("The earlier day it happened, for a tab kept on paper; empty is now")] DateOnly? Date = null
);

public record RecordPaymentRequest(
    decimal Amount,
    string? Description = null,
    [property: Description("The earlier day it happened, for a tab kept on paper; empty is now")] DateOnly? Date = null
);

/// <summary>Why a line already on the tab is being taken back; shown beside it from then on.</summary>
public record VoidTransactionRequest(string Reason);
