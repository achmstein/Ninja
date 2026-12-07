#nullable enable
namespace Ninja.Ordering.API.Application.IntegrationEvents.Events;

/// <summary>
/// The kitchen marked a confirmed order ready, or brought it back to the
/// board. Consumed by Notification.API to nudge the kitchen screens, the
/// rider waiting to collect a delivery, and the customer of an order to be
/// collected; nothing about money.
/// </summary>
/// <param name="RiderUserId">The rider a delivery was given to, while it has not left; null otherwise.</param>
/// <param name="CollectorIdentityGuid">The signed-in customer who collects it from the counter; null for a delivery, a table's order, or a guest.</param>
/// <param name="CollectorGuestId">The device of a guest who collects it; null otherwise.</param>
/// <param name="CustomerIdentityGuid">The signed-in customer whose order it is, however it reaches them: their page follows the kitchen. Null for a guest's, or a walk-in keyed at the till.</param>
/// <param name="CustomerGuestId">The device of the guest whose order it is; null otherwise.</param>
public record OrderReadyChangedIntegrationEvent(
    int OrderId,
    int BranchId,
    bool IsReady,
    string? RiderUserId = null,
    string? CollectorIdentityGuid = null,
    string? CollectorGuestId = null,
    string? CustomerIdentityGuid = null,
    string? CustomerGuestId = null) : IntegrationEvent;
