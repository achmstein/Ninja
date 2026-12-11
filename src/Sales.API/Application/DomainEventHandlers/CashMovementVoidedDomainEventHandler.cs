#nullable enable
using Ninja.Sales.API.Application.IntegrationEvents.Events;
using Ninja.Sales.Domain.Events;

namespace Ninja.Sales.API.Application.DomainEventHandlers;

/// <summary>
/// The void rides the outbox with the shift row that records it, so Payroll
/// and Finance take their line back only once the drawer has.
/// </summary>
public class CashMovementVoidedDomainEventHandler(
    ISalesIntegrationEventService integrationEvents,
    ILogger<CashMovementVoidedDomainEventHandler> logger) : INotificationHandler<CashMovementVoidedDomainEvent>
{
    public async Task Handle(CashMovementVoidedDomainEvent notification, CancellationToken cancellationToken)
    {
        var (shift, movement) = notification;

        logger.LogInformation(
            "{Kind} movement {MovementId} on shift {ShiftId} voided - queueing for Payroll and Finance",
            movement.Kind, movement.Id, shift.Id);

        await integrationEvents.AddAndSaveEventAsync(new CashMovementVoidedIntegrationEvent(
            shift.Id,
            movement.Id,
            shift.BranchId,
            movement.Kind.ToString(),
            movement.VoidReason ?? string.Empty,
            movement.VoidedBy ?? string.Empty));
    }
}
