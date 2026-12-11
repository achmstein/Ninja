#nullable enable
using Microsoft.AspNetCore.Http.HttpResults;

namespace Ninja.Ordering.API.Deliveries;

/// <summary>The signed-in customer's own saved delivery addresses.</summary>
public static partial class DeliveryApi
{
    public static async Task<Results<Ok<List<CustomerAddressView>>, UnauthorizedHttpResult>> GetAddressesAsync(
        IIdentityService identity,
        OrderingContext context)
    {
        var userId = identity.GetUserIdentity();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Unauthorized();
        }

        var addresses = await context.CustomerAddresses
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.LastUsedAt)
            .Select(a => CustomerAddressView.From(a))
            .ToListAsync();

        return TypedResults.Ok(addresses);
    }

    public static Task<Results<Ok<CustomerAddressView>, ProblemHttpResult, UnauthorizedHttpResult>> SaveAddressAsync(
        CustomerAddressRequest request, IIdentityService identity, IMediator mediator) =>
        SaveAsync(null, request, identity, mediator);

    public static Task<Results<Ok<CustomerAddressView>, ProblemHttpResult, UnauthorizedHttpResult>> UpdateAddressAsync(
        int addressId, CustomerAddressRequest request, IIdentityService identity, IMediator mediator) =>
        SaveAsync(addressId, request, identity, mediator);

    private static async Task<Results<Ok<CustomerAddressView>, ProblemHttpResult, UnauthorizedHttpResult>> SaveAsync(
        int? addressId, CustomerAddressRequest request, IIdentityService identity, IMediator mediator)
    {
        var userId = identity.GetUserIdentity();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Unauthorized();
        }

        try
        {
            return TypedResults.Ok(await mediator.Send(new SaveCustomerAddressCommand(userId, addressId, request)));
        }
        catch (OrderingDomainException ex)
        {
            return OrderingProblems.From(ex);
        }
    }

    public static async Task<Results<NoContent, ProblemHttpResult, UnauthorizedHttpResult>> DeleteAddressAsync(
        int addressId,
        IIdentityService identity,
        IMediator mediator)
    {
        var userId = identity.GetUserIdentity();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Unauthorized();
        }

        return await mediator.Send(new DeleteCustomerAddressCommand(userId, addressId))
            ? TypedResults.NoContent()
            : OrderingProblems.Of(AddressErrors.NotFound, "That address isn't one of yours.");
    }

    // ---- the admin, for a customer. Who changed whose address is logged by ids: never the address

    public static async Task<Ok<List<CustomerAddressView>>> GetCustomerAddressesAsync(
        string customerId, OrderingContext context) =>
        TypedResults.Ok(await context.CustomerAddresses
            .AsNoTracking()
            .Where(a => a.UserId == customerId)
            .OrderByDescending(a => a.LastUsedAt)
            .Select(a => CustomerAddressView.From(a))
            .ToListAsync());

    public static async Task<Results<Ok<CustomerAddressView>, ProblemHttpResult>> UpdateCustomerAddressAsync(
        string customerId, int addressId, CustomerAddressRequest request,
        IIdentityService identity, IMediator mediator, ILoggerFactory loggers)
    {
        try
        {
            var saved = await mediator.Send(new SaveCustomerAddressCommand(customerId, addressId, request));
            loggers.CreateLogger("Ninja.Ordering.API.CustomerAddresses").LogInformation(
                "Saved address {AddressId} of customer {CustomerId} corrected by {Actor}", addressId, customerId, identity.GetUserIdentity());
            return TypedResults.Ok(saved);
        }
        catch (OrderingDomainException ex)
        {
            return OrderingProblems.From(ex);
        }
    }

    public static async Task<Results<NoContent, ProblemHttpResult>> DeleteCustomerAddressAsync(
        string customerId, int addressId,
        IIdentityService identity, IMediator mediator, ILoggerFactory loggers)
    {
        if (!await mediator.Send(new DeleteCustomerAddressCommand(customerId, addressId)))
            return OrderingProblems.Of(AddressErrors.NotFound, "That address isn't one of this customer's.");

        loggers.CreateLogger("Ninja.Ordering.API.CustomerAddresses").LogInformation(
            "Saved address {AddressId} of customer {CustomerId} deleted by {Actor}", addressId, customerId, identity.GetUserIdentity());
        return TypedResults.NoContent();
    }
}
