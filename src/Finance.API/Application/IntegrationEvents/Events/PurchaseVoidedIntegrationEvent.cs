using Ninja.EventBus.Events;

namespace Ninja.Finance.API.Application.IntegrationEvents.Events;

/// <summary>
/// Received when Inventory takes back a delivery booked by mistake: the
/// invoice it put on the supplier's account is voided with it.
/// </summary>
public record PurchaseVoidedIntegrationEvent : IntegrationEvent
{
    public int PurchaseId { get; init; }

    public int BranchId { get; init; }

    public string Reason { get; init; } = string.Empty;

    public string VoidedBy { get; init; } = string.Empty;
}
