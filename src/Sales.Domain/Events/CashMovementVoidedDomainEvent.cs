using Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;

namespace Ninja.Sales.Domain.Events;

/// <summary>A movement Payroll or Finance had posted was taken back: their line goes with it.</summary>
public record CashMovementVoidedDomainEvent(Shift Shift, CashMovement Movement) : INotification;
