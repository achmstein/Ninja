using Ninja.EventBus.Events;

namespace Ninja.Payroll.API.Application.IntegrationEvents.Events;

/// <summary>
/// Sales voided a cash movement it had announced: the line posted here
/// under the shift and movement is voided with the same reason.
/// </summary>
public record CashMovementVoidedIntegrationEvent : IntegrationEvent
{
    public int ShiftId { get; init; }

    public int MovementId { get; init; }

    public int BranchId { get; init; }

    /// <summary>The movement's kind, as Sales names its <c>CashMovementKind</c>.</summary>
    public string Kind { get; init; } = string.Empty;

    public string Reason { get; init; } = string.Empty;

    public string VoidedBy { get; init; } = string.Empty;
}
