using Ninja.EventBus.Events;

namespace Ninja.Finance.API.Application.IntegrationEvents.Events;

/// <summary>Sales voided a credit note: the refund leaves the day it had been counted on.</summary>
public record TicketRefundVoidedIntegrationEvent : IntegrationEvent
{
    public int RefundId { get; init; }

    public int BranchId { get; init; }

    public decimal Amount { get; init; }
}
