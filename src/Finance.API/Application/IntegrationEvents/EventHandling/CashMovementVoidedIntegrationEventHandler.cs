#nullable enable
using Ninja.EventBus.Abstractions;
using Ninja.Finance.API.Application.IntegrationEvents.Events;
using Ninja.Finance.API.Application.Services;

namespace Ninja.Finance.API.Application.IntegrationEvents.EventHandling;

/// <summary>
/// Money the till took back leaves where it had landed: the supplier's
/// payment, the expense or the partner's line stays, voided with the till's
/// reason, and keeps its reference so a redelivered movement cannot post it
/// again.
/// </summary>
public class CashMovementVoidedIntegrationEventHandler(
    IExpenseRepository expenses,
    ISupplierRepository suppliers,
    IPartnerRepository partners,
    FinanceTransaction transaction,
    ILogger<CashMovementVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<CashMovementVoidedIntegrationEvent>
{
    public Task Handle(CashMovementVoidedIntegrationEvent @event)
        => transaction.RunAsync(nameof(CashMovementVoidedIntegrationEvent), () => Void(@event));

    private async Task Void(CashMovementVoidedIntegrationEvent @event)
    {
        var reference = CashMovedIntegrationEventHandler.ReferenceFor(@event.ShiftId, @event.MovementId);
        var reason = string.IsNullOrWhiteSpace(@event.Reason) ? "Voided at the till" : @event.Reason;

        switch (@event.Kind)
        {
            case "Supplier":
                if (await suppliers.FindEntryByReferenceAsync(reference) is { IsVoided: false } payment)
                {
                    payment.Void(reason, @event.VoidedBy);
                    await suppliers.UnitOfWork.SaveEntitiesAsync();
                }
                break;

            case "Expense":
                if (await expenses.FindByReferenceAsync(reference) is { IsVoided: false } expense)
                {
                    expense.Void(reason, @event.VoidedBy);
                    await expenses.UnitOfWork.SaveEntitiesAsync();
                }
                break;

            case "Partner":
                if (await partners.FindEntryByReferenceAsync(reference) is { IsVoided: false } line)
                {
                    line.Void(reason, @event.VoidedBy);
                    await partners.UnitOfWork.SaveEntitiesAsync();
                }
                break;

            default:
                return;
        }

        logger.LogInformation("Movement {Reference} ({Kind}) voided", reference, @event.Kind);
    }
}
