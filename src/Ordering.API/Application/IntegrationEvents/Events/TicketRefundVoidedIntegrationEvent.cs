#nullable enable
namespace Ninja.Ordering.API.Application.IntegrationEvents.Events;

/// <summary>Sales voided a credit note: what it gave back against each order comes off the order's refunded amount.</summary>
public record TicketRefundVoidedIntegrationEvent(
    int RefundId,
    int Number,
    int TicketId,
    IReadOnlyCollection<RefundOrderReversal>? OrderReversals = null) : IntegrationEvent;
