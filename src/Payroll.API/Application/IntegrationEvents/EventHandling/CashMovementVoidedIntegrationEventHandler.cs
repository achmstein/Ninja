#nullable enable
using Ninja.EventBus.Abstractions;
using Ninja.Payroll.API.Application.IntegrationEvents.Events;
using Ninja.Payroll.API.Application.Services;

namespace Ninja.Payroll.API.Application.IntegrationEvents.EventHandling;

/// <summary>
/// A wage or an advance the till took back comes off the employee's
/// account: the line stays, voided with the till's reason, and keeps its
/// reference so a redelivered pay-out cannot post it again. The month's
/// statement is refreshed the way the pay-out refreshed it.
/// </summary>
public class CashMovementVoidedIntegrationEventHandler(
    IEmployeeRepository employees,
    ILedgerRepository ledger,
    IPayslipGenerator generator,
    PayrollTransaction transaction,
    ILogger<CashMovementVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<CashMovementVoidedIntegrationEvent>
{
    public Task Handle(CashMovementVoidedIntegrationEvent @event)
        => transaction.RunAsync(nameof(CashMovementVoidedIntegrationEvent), () => Void(@event));

    private async Task Void(CashMovementVoidedIntegrationEvent @event)
    {
        if (@event.Kind is not ("Wage" or "Advance"))
            return;

        var reference = CashPaidOutIntegrationEventHandler.ReferenceFor(@event.ShiftId, @event.MovementId);
        var entry = await ledger.FindByReferenceAsync(reference);
        if (entry is null)
        {
            // The pay-out named nobody on the register, so nothing was posted
            logger.LogInformation("Voided pay-out {Reference} is not on the ledger - nothing to take back", reference);
            return;
        }

        if (entry.IsVoided)
            return;

        entry.Void(string.IsNullOrWhiteSpace(@event.Reason) ? "Voided at the till" : @event.Reason, @event.VoidedBy);
        await ledger.UnitOfWork.SaveEntitiesAsync();

        if (await employees.GetAsync(entry.EmployeeId) is { } employee)
            await generator.RefreshCurrentAsync([employee], entry.Date, @event.VoidedBy);

        logger.LogInformation("Pay-out {Reference} voided on the ledger", reference);
    }
}
