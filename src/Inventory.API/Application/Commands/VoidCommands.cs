#nullable enable
using Ninja.Inventory.API.Application.Services;
using Ninja.Inventory.Domain.AggregatesModel.TransferAggregate;

namespace Ninja.Inventory.API.Application.Commands;

/// <summary>
/// Take a count back: one keyed against the wrong item, with a slipped
/// figure, or posted twice. Every difference it wrote goes back the other
/// way on the count's own day, and a price it gave an item that nothing
/// else prices goes with it. Only an item's latest count can be taken back:
/// a later count has already said what is really there.
/// </summary>
public record VoidStockCountCommand(int BranchId, int StockCountId, string Reason, string VoidedBy) : IRequest<bool>;

public class VoidStockCountCommandHandler(
    IStockCountRepository counts,
    IStockLedger ledger,
    IStockVoid voids) : IRequestHandler<VoidStockCountCommand, bool>
{
    public async Task<bool> Handle(VoidStockCountCommand command, CancellationToken cancellationToken)
    {
        var count = await counts.GetAsync(command.StockCountId);

        if (count is null || count.BranchId != command.BranchId)
            throw new InventoryDomainException("Count not found.");

        count.Void(command.Reason, command.VoidedBy);

        var reference = $"count:{count.Id}";
        var written = (await ledger.GetByReferenceAsync(reference)).Where(m => !m.IsVoid).ToList();

        var lastCountedAt = await ledger.GetLastCountedAtAsync(count.BranchId, written.Select(m => m.StockItemId));
        var countedSince = written.Count(m => lastCountedAt.TryGetValue(m.StockItemId, out var at) && at > m.OccurredAt);

        if (countedSince > 0)
            throw new InventoryDomainException(
                $"{countedSince} of this count's items have been counted again since, so the later count already says what is there. Count them again instead.");

        await voids.PostAsync(count.BranchId, written, count.VoidReason!, command.VoidedBy);
        await counts.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        await ledger.MarkVoidAsync(reference);
        await ledger.ClearCostWhereUnpricedAsync(count.BranchId, written.Where(m => m.PricedOnEntry).Select(m => m.StockItemId));

        return true;
    }
}

/// <summary>
/// Take back one movement keyed by hand: waste written off against the
/// wrong item, an adjustment with a slipped figure. A movement a document
/// wrote (a receipt, a count, a transfer, a sale) is taken back with its
/// document, not on its own.
/// </summary>
public record VoidMovementCommand(int BranchId, int MovementId, string Reason, string VoidedBy) : IRequest<bool>;

public class VoidMovementCommandHandler(
    IStockItemRepository stockItems,
    IStockLedger ledger,
    IStockVoid voids) : IRequestHandler<VoidMovementCommand, bool>
{
    public async Task<bool> Handle(VoidMovementCommand command, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(command.Reason))
            throw new InventoryDomainException("Voiding a movement needs a reason.");

        var movement = await ledger.GetAsync(command.MovementId);

        if (movement is null || movement.BranchId != command.BranchId)
            throw new InventoryDomainException("Movement not found.");

        if (movement.IsVoid)
            throw new InventoryDomainException("This movement is already voided.");

        if (movement.Reference is not null || movement.Type is not (MovementType.Waste or MovementType.Adjustment))
            throw new InventoryDomainException("Only waste and adjustments keyed by hand are voided on their own. A receipt, a count or a transfer is voided as a whole, from its own page.");

        await voids.PostAsync(movement.BranchId, [movement], command.Reason.Trim(), command.VoidedBy);
        await stockItems.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        await ledger.MarkVoidAsync(movement.Id);
        await ledger.ClearCostWhereUnpricedAsync(movement.BranchId, movement.PricedOnEntry ? [movement.StockItemId] : []);

        return true;
    }
}

/// <summary>
/// Take a transfer back: stock sent to the wrong branch, or in the wrong
/// quantity. Both sides are undone at once from either branch, at the cost
/// the stock travelled at, so nobody has to send it back by hand.
/// </summary>
public record VoidTransferCommand(int BranchId, int TransferId, string Reason, string VoidedBy) : IRequest<bool>;

public class VoidTransferCommandHandler(
    ITransferRepository transfers,
    IStockLedger ledger,
    IStockVoid voids) : IRequestHandler<VoidTransferCommand, bool>
{
    public async Task<bool> Handle(VoidTransferCommand command, CancellationToken cancellationToken)
    {
        var transfer = await transfers.GetAsync(command.TransferId);

        if (transfer is null || (transfer.FromBranchId != command.BranchId && transfer.ToBranchId != command.BranchId))
            throw new InventoryDomainException("Transfer not found.");

        transfer.Void(command.Reason, command.VoidedBy);

        var reference = $"transfer:{transfer.Id}";
        var written = await ledger.GetByReferenceAsync(reference);

        // Out of where it arrived first, then back where it came from
        foreach (var branchId in new[] { transfer.ToBranchId, transfer.FromBranchId })
            await voids.PostAsync(branchId, written.Where(m => m.BranchId == branchId).ToList(), transfer.VoidReason!, command.VoidedBy);

        await transfers.UnitOfWork.SaveEntitiesAsync(cancellationToken);
        await ledger.MarkVoidAsync(reference);

        return true;
    }
}

/// <summary>
/// Put right what a base unit of an item is worth at the branch: an opening
/// price keyed wrong, an average an old mistake left behind. No stock
/// moves; the ledger keeps the old figure, the new one and the reason.
/// </summary>
public record SetStockCostCommand(int BranchId, int StockItemId, decimal UnitCost, string Reason, string SetBy) : IRequest<bool>;

public class SetStockCostCommandHandler(
    IStockItemRepository stockItems,
    IStockLedger ledger) : IRequestHandler<SetStockCostCommand, bool>
{
    public async Task<bool> Handle(SetStockCostCommand command, CancellationToken cancellationToken)
    {
        await StockItemsMustExist.CheckAsync(stockItems, [command.StockItemId]);

        if (command.UnitCost < 0)
            throw new InventoryDomainException("A cost cannot be negative.");

        if (string.IsNullOrWhiteSpace(command.Reason))
            throw new InventoryDomainException("A reason is required.");

        await ledger.SetCostAsync(command.BranchId, command.StockItemId, command.UnitCost, command.Reason, command.SetBy);

        await stockItems.UnitOfWork.SaveEntitiesAsync(cancellationToken);
        return true;
    }
}
