using Ninja.EventBus.Events;

namespace Ninja.Sales.API.Application.IntegrationEvents.Events;

/// <summary>
/// A cash movement that had been announced (<see cref="CashPaidOutIntegrationEvent"/>
/// for staff money, <see cref="CashMovedIntegrationEvent"/> for a supplier,
/// an expense or a partner) was voided at the till's shift. Whoever posted
/// a line under the shift and movement voids that line, with the same reason.
/// </summary>
/// <param name="Kind">The movement's kind, as Sales names its <c>CashMovementKind</c>.</param>
public record CashMovementVoidedIntegrationEvent(
    int ShiftId,
    int MovementId,
    int BranchId,
    string Kind,
    string Reason,
    string VoidedBy) : IntegrationEvent;
