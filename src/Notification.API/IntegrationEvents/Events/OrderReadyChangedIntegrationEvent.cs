using Ninja.EventBus.Events;

namespace Ninja.Notification.API.IntegrationEvents.Events;

/// <summary>
/// Consumer copy of the event Ordering publishes when the kitchen marks a
/// confirmed order ready or brings it back. Fanned out to the staff SignalR
/// group, to the rider waiting to collect a delivery, and to the customer who
/// collects an order from the counter. The page of whoever's order it is
/// (<c>Customer…</c>) follows the kitchen too, a delivery's and a table's
/// included; only the one who collects is rung.
/// </summary>
public record OrderReadyChangedIntegrationEvent(
    int OrderId,
    int BranchId,
    bool IsReady,
    string? RiderUserId = null,
    string? CollectorIdentityGuid = null,
    string? CollectorGuestId = null,
    string? CustomerIdentityGuid = null,
    string? CustomerGuestId = null) : IntegrationEvent;
