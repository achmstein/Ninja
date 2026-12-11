#nullable enable
using Ninja.Inventory.API.Application.IntegrationEvents.Events;

namespace Ninja.Inventory.API.Application.Services;

/// <summary>
/// The one place stock is posted from: the sale handler, receipts, counts
/// and adjustments all come through here, so the consequences of a movement
/// (a menu item going out of stock or coming back, an ingredient running
/// low) are decided once and ride the outbox with the movement itself.
/// Runs inside the caller's transaction.
/// </summary>
public interface IStockPostingService
{
    // at: when it happened, so what it cost lands on that day (a sale an
    // offline till sent late); now when not given. A draft that carries its
    // own time keeps it
    Task<IReadOnlyList<LevelChange>> PostAsync(int branchId, IReadOnlyList<MovementDraft> drafts, string actor, DateTime? at = null);
}

public class StockPostingService(
    IStockLedger ledger,
    IRecipeRepository recipes,
    IStockItemRepository stockItems,
    IMenuStockStatusService menuStock,
    IInventoryIntegrationEventService integrationEvents,
    ILogger<StockPostingService> logger) : IStockPostingService
{
    public async Task<IReadOnlyList<LevelChange>> PostAsync(int branchId, IReadOnlyList<MovementDraft> drafts, string actor, DateTime? at = null)
    {
        if (at is { } happened)
            drafts = drafts.Select(d => d.OccurredAt is null ? d with { OccurredAt = happened } : d).ToList();

        var posted = await ledger.PostAsync(branchId, drafts, actor);

        if (posted.Count == 0)
            return posted;

        // One change per item, from before the first draft to after the last:
        // a released sale reverses and writes off the same item, which leaves
        // its level where it was and must not look like a crossing
        var changes = posted
            .GroupBy(c => c.StockItemId)
            .Select(g => g.Last() with { Pre = g.First().Pre })
            .ToList();

        var items = (await stockItems.GetManyAsync(changes.Select(c => c.StockItemId)))
            .ToDictionary(s => s.Id);

        await AnnounceSoldOutChangesAsync(branchId, changes, items);
        await AnnounceLowStockAsync(branchId, changes, items);
        await AnnounceConsumptionAsync(branchId, drafts, changes, DateTime.UtcNow);

        return changes;
    }

    /// <summary>
    /// What a sale or waste posting cost, at the average the units left
    /// at, so Finance can put the cost of goods beside the sales; and what a
    /// sale given back returns to it, at the cost the sale went out at (one
    /// that went out at nothing returns nothing). Stock a count found short,
    /// or taken off by hand, is lost all the same (Shrinkage); found over, or
    /// put back by hand at the average, it comes back (ShrinkageFound). Stock
    /// put on with a price of its own (opening stock) is not income, and
    /// receipts and transfers cost nothing here. Each is dated when it
    /// happened: a sale given back on its sale's day, its waste today.
    /// A movement that takes an earlier one back says the opposite of what
    /// that one said, at the cost that one went at: waste returned, lost
    /// stock found, found stock lost again; opening stock taken back says
    /// nothing, as putting it on said nothing.
    /// </summary>
    private async Task AnnounceConsumptionAsync(int branchId, IReadOnlyList<MovementDraft> drafts, IReadOnlyList<LevelChange> changes, DateTime now)
    {
        var avg = changes.ToDictionary(c => c.StockItemId, c => c.AvgUnitCost);

        foreach (var group in drafts.GroupBy(d => d.OccurredAt ?? now))
        {
            var at = group.Key;

            foreach (var kind in new[] { MovementType.Sale, MovementType.Waste, MovementType.SaleReversal })
            {
                var cost = kind == MovementType.SaleReversal
                    ? group
                        .Where(d => d.Type == kind && d.Quantity > 0 && !d.Voids)
                        .Sum(d => d.Quantity * (d.UnitCost ?? 0))
                    : group
                        .Where(d => d.Type == kind && d.Quantity < 0 && !d.Voids)
                        .Sum(d => -d.Quantity * (d.UnitCost ?? avg.GetValueOrDefault(d.StockItemId)));

                if (cost <= 0)
                    continue;

                var reference = group.FirstOrDefault(d => d.Type == kind)?.Reference;
                await integrationEvents.AddAndSaveEventAsync(new StockConsumedIntegrationEvent(
                    branchId, kind.ToString(), reference, Math.Round(cost, 2), at));
            }

            var wasteReturned = group
                .Where(d => d.Type == MovementType.Waste && d.Voids && d.Quantity > 0)
                .Sum(d => d.Quantity * (d.UnitCost ?? avg.GetValueOrDefault(d.StockItemId)));

            if (Math.Round(wasteReturned, 2) > 0)
            {
                await integrationEvents.AddAndSaveEventAsync(new StockConsumedIntegrationEvent(
                    branchId, "WasteReturned", group.First(d => d.Type == MovementType.Waste && d.Voids).Reference, Math.Round(wasteReturned, 2), at));
            }

            var corrections = group
                .Where(d => d.Type is MovementType.Count or MovementType.Adjustment
                    && (d.Voids ? d.Quantity > 0 || d.UnitCost is null : d.Quantity < 0 || d.UnitCost is null))
                .ToList();
            var lost = corrections.Sum(d => -d.Quantity * (d.Voids && d.UnitCost is { } left ? left : avg.GetValueOrDefault(d.StockItemId)));

            if (Math.Round(lost, 2) != 0)
            {
                await integrationEvents.AddAndSaveEventAsync(new StockConsumedIntegrationEvent(
                    branchId, lost > 0 ? "Shrinkage" : "ShrinkageFound", corrections[0].Reference, Math.Round(Math.Abs(lost), 2), at));
            }
        }
    }

    /// <summary>
    /// For every auto-sold-out item that crossed zero either way, the menu
    /// items and choices whose recipes use it are decided again, and Catalog
    /// is told about the ones whose answer changed.
    /// </summary>
    private async Task AnnounceSoldOutChangesAsync(int branchId, IReadOnlyList<LevelChange> changes, Dictionary<int, StockItem> items)
    {
        var crossed = changes
            .Where(c => items.TryGetValue(c.StockItemId, out var item) && item.AutoSoldOut
                && (StockTransitions.CrossedToZero(c.Pre, c.Post) || StockTransitions.CrossedAboveZero(c.Pre, c.Post)))
            .Select(c => c.StockItemId)
            .ToList();

        if (crossed.Count == 0)
            return;

        await menuStock.RecomputeAsync(branchId, await recipes.GetUsingAsync(crossed));
    }

    private async Task AnnounceLowStockAsync(int branchId, IReadOnlyList<LevelChange> changes, Dictionary<int, StockItem> items)
    {
        foreach (var change in changes)
        {
            if (!StockTransitions.CrossedBelowReorder(change.Pre, change.Post, change.ReorderLevel))
                continue;

            if (!items.TryGetValue(change.StockItemId, out var item))
                continue;

            logger.LogInformation(
                "Branch {BranchId}: {Item} low ({OnHand} {Unit}, reorder at {ReorderLevel})",
                branchId, item.Name.Primary, change.Post, item.Unit, change.ReorderLevel);

            await integrationEvents.AddAndSaveEventAsync(new StockLowIntegrationEvent(
                branchId, item.Id, item.Name, item.Unit, change.Post, change.ReorderLevel!.Value));
        }
    }
}
