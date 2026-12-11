using Ninja.Accounts.Domain.AggregatesModel.CustomerAccountAggregate;
using Ninja.Accounts.API.IntegrationEvents.Events;
using Ninja.EventBus.Abstractions;

namespace Ninja.Accounts.API.IntegrationEvents.EventHandling;

/// <summary>
/// What the till posted on a tab and then took back is voided here under
/// the same reference: the line stays, marked with the till's reason, and
/// the balance is as it was. A redelivery finds the line already voided.
/// </summary>
internal static class TillVoid
{
    public static async Task ApplyAsync(ICustomerAccountRepository accounts, ILogger logger, string? customerId, string reference, string reason, string by)
    {
        if (string.IsNullOrEmpty(customerId))
            return;

        var account = await accounts.GetWithTransactionsByCustomerIdAsync(customerId);
        if (account is null || !account.VoidFromSource(reference, string.IsNullOrWhiteSpace(reason) ? "Voided at the till" : reason, by))
        {
            logger.LogInformation("Nothing standing under {Reference} on {CustomerId}'s tab - nothing to take back", reference, customerId);
            return;
        }

        await accounts.UnitOfWork.SaveEntitiesAsync();
        logger.LogInformation("Line {Reference} on {CustomerId}'s tab voided", reference, customerId);
    }
}

/// <summary>A voided credit note that had credited a tab is taken back off it.</summary>
public class TicketRefundVoidedIntegrationEventHandler(
    ICustomerAccountRepository accounts,
    ILogger<TicketRefundVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<TicketRefundVoidedIntegrationEvent>
{
    public Task Handle(TicketRefundVoidedIntegrationEvent @event)
        => string.Equals(@event.Tender, "Account", StringComparison.OrdinalIgnoreCase)
            ? TillVoid.ApplyAsync(accounts, logger, @event.CustomerId, $"sales-refund:{@event.RefundId}", @event.Reason, @event.VoidedBy)
            : Task.CompletedTask;
}

/// <summary>A voided tab payment: the customer owes the money again.</summary>
public class TabPaymentVoidedIntegrationEventHandler(
    ICustomerAccountRepository accounts,
    ILogger<TabPaymentVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<TabPaymentVoidedIntegrationEvent>
{
    public Task Handle(TabPaymentVoidedIntegrationEvent @event)
        => TillVoid.ApplyAsync(accounts, logger, @event.CustomerId, $"sales-tab-payment:{@event.TabPaymentId}", @event.Reason, @event.VoidedBy);
}
