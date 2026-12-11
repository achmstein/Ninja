namespace Ninja.Loyalty.API.IntegrationEvents.Events;

/// <summary>Sales voided a credit note: the points its refund clawed back are returned.</summary>
public record TicketRefundVoidedIntegrationEvent(
    int RefundId,
    int Number,
    int TicketId,
    IReadOnlyCollection<RefundOrderReversal> OrderReversals) : IntegrationEvent;
