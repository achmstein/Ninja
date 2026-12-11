namespace Ninja.Ordering.API.Application.IntegrationEvents.EventHandling;

/// <summary>
/// A voided credit note comes off the orders it had been recorded on, so
/// the customer's list stops saying "refunded". Under the event's own id,
/// as the refund was: the amounts subtract, so a redelivery is recognised.
/// </summary>
public class TicketRefundVoidedIntegrationEventHandler(
    IMediator mediator,
    ILogger<TicketRefundVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<TicketRefundVoidedIntegrationEvent>
{
    public async Task Handle(TicketRefundVoidedIntegrationEvent @event)
    {
        var reversals = @event.OrderReversals ?? [];
        if (reversals.Count == 0)
        {
            return;
        }

        logger.LogInformation("Credit note #{Number} voided - taking its refunds off {Count} order(s)", @event.Number, reversals.Count);

        await mediator.Send(new IdentifiedCommand<RecordOrderRefundsCommand, bool>(
            new RecordOrderRefundsCommand(
                reversals.Select(r => new OrderRefund(r.OrderId, r.RefundedAmount)).ToList(),
                TakenBack: true),
            @event.Id));
    }
}
