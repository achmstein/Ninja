using Ninja.Loyalty.API.IntegrationEvents.Events;
using Ninja.Loyalty.API.Infrastructure;

namespace Ninja.Loyalty.API.IntegrationEvents.EventHandling;

/// <summary>
/// A refund taken back gives back exactly the points it took: each
/// claw-back line it wrote is answered by one under the same reference
/// with ":void" on the end, so a redelivery returns nothing twice.
/// </summary>
public class TicketRefundVoidedIntegrationEventHandler(
    LoyaltyContext context,
    ILogger<TicketRefundVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<TicketRefundVoidedIntegrationEvent>
{
    public async Task Handle(TicketRefundVoidedIntegrationEvent @event)
    {
        foreach (var reversal in @event.OrderReversals ?? [])
        {
            var reference = $"refund:{@event.RefundId}:{reversal.OrderId}";
            var clawed = await context.Transactions.FirstOrDefaultAsync(t => t.ReferenceId == reference);
            if (clawed is null || clawed.Points >= 0)
                continue;

            var back = $"{reference}:void";
            if (await context.Transactions.AnyAsync(t => t.ReferenceId == back))
                continue;

            var account = await context.Accounts.FirstAsync(a => a.Id == clawed.AccountId);
            account.ReturnDeductedPoints(-clawed.Points, back, $"Credit note #{@event.Number} voided (order #{reversal.OrderId})");

            logger.LogInformation("Returned {Points} points to account {AccountId}: credit note #{Number} was voided",
                -clawed.Points, account.Id, @event.Number);
        }

        await context.SaveChangesAsync();
    }
}
