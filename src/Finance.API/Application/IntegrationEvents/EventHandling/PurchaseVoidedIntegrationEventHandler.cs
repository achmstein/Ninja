#nullable enable
using Ninja.EventBus.Abstractions;
using Ninja.Finance.API.Application.IntegrationEvents.Events;
using Ninja.Finance.API.Application.Services;

namespace Ninja.Finance.API.Application.IntegrationEvents.EventHandling;

/// <summary>
/// A delivery taken back is no longer owed for: the invoice the receipt put
/// on the supplier's account is voided, with the storeroom's reason. A
/// receipt that named no supplier put nothing here and takes nothing off;
/// one already voided (a redelivery) is left as it is.
/// </summary>
public class PurchaseVoidedIntegrationEventHandler(
    ISupplierRepository suppliers,
    FinanceTransaction transaction,
    ILogger<PurchaseVoidedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<PurchaseVoidedIntegrationEvent>
{
    public Task Handle(PurchaseVoidedIntegrationEvent @event)
        => transaction.RunAsync(nameof(PurchaseVoidedIntegrationEvent), () => Void(@event));

    private async Task Void(PurchaseVoidedIntegrationEvent @event)
    {
        var reference = PurchaseReceivedIntegrationEventHandler.ReferenceFor(@event.PurchaseId);

        if (await suppliers.FindEntryByReferenceAsync(reference) is not { IsVoided: false } invoice)
            return;

        invoice.Void(string.IsNullOrWhiteSpace(@event.Reason) ? "Receipt voided" : @event.Reason, @event.VoidedBy);
        await suppliers.UnitOfWork.SaveEntitiesAsync();

        logger.LogInformation("Invoice for purchase {PurchaseId} voided on supplier {SupplierId}", @event.PurchaseId, invoice.SupplierId);
    }
}
