#nullable enable
using Ninja.EventBus.Events;

namespace Ninja.Sales.API.Application.IntegrationEvents.Events;

/// <summary>
/// A credit note was voided: whatever its <see cref="TicketRefundedIntegrationEvent"/>
/// did is undone. Accounts takes the credit back off the tab, Loyalty gives
/// back the points it clawed, Ordering takes the amount off the orders'
/// refunded totals, Finance drops the refund from the day.
/// </summary>
public record TicketRefundVoidedIntegrationEvent(
    int RefundId,
    int Number,
    int TicketId,
    int BranchId,
    decimal Amount,
    string Tender,
    string? CustomerId,
    string Reason,
    string VoidedBy,
    IReadOnlyCollection<RefundOrderReversal> OrderReversals) : IntegrationEvent;
