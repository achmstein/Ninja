using Ninja.EventBus.Events;

namespace Ninja.Inventory.API.Application.IntegrationEvents.Events;

/// <summary>
/// A delivery booked by mistake was taken back. Finance voids the invoice
/// it put on the supplier's account, so nothing is owed for it any more.
/// </summary>
public record PurchaseVoidedIntegrationEvent(
    int PurchaseId,
    int BranchId,
    string Reason,
    string VoidedBy) : IntegrationEvent;
