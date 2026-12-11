#nullable enable
using Ninja.Inventory.Domain.AggregatesModel.TransferAggregate;
using Ninja.Inventory.API.Application.Services;
using Ninja.Inventory.Infrastructure;

namespace Ninja.Inventory.API.Application.Queries;

public interface IInventoryQueries
{
    Task<IReadOnlyList<StockItemView>> GetStockItemsAsync(bool includeInactive);
    Task<StockItemView?> GetStockItemAsync(int id);

    /// <summary>Every active stock item at the branch, moved or not, with its level.</summary>
    Task<IReadOnlyList<StockLevelView>> GetLevelsAsync(int branchId, bool lowOnly, bool includeRetired = false);

    Task<PagedResult<MovementView>> GetMovementsAsync(int branchId, int? stockItemId, MovementType? type, DateTime? from, DateTime? to, int pageIndex, int pageSize);

    Task<PagedResult<PurchaseView>> GetPurchasesAsync(int branchId, int pageIndex, int pageSize);
    Task<PurchaseView?> GetPurchaseAsync(int id);

    Task<PagedResult<StockCountView>> GetStockCountsAsync(int branchId, int pageIndex, int pageSize);
    Task<StockCountView?> GetStockCountAsync(int id);

    Task<IReadOnlyList<RecipeView>> GetRecipesAsync();
    Task<RecipeView?> GetRecipeAsync(int catalogItemId);

    /// <summary>The menu items the kitchen has a recipe to show for: every recipe but an item sold as it is.</summary>
    Task<IReadOnlyList<int>> GetKitchenRecipeItemIdsAsync();

    /// <summary>A line's recipe for its choices and count; null when the item has none to show.</summary>
    Task<KitchenRecipeView?> GetKitchenRecipeAsync(int catalogItemId, IReadOnlyCollection<int> optionIds, int units);

    /// <summary>Transfers the branch sent or received, newest first.</summary>
    Task<PagedResult<TransferView>> GetTransfersAsync(int branchId, int pageIndex, int pageSize);
    Task<TransferView?> GetTransferAsync(int id);

    Task<UsageReport> GetUsageReportAsync(int branchId, DateTime from, DateTime to);
    Task<VarianceReport> GetVarianceReportAsync(int branchId, DateTime from, DateTime to);

    /// <summary>What the branch last paid per base unit, by stock item: the newest receipt on the ledger.</summary>
    Task<Dictionary<int, (decimal UnitCost, DateTime At)>> GetLastCostsAsync(int branchId);
    Task<IReadOnlyList<CostHistoryView>> GetCostHistoryAsync(int branchId, int stockItemId, int take);
    Task<IReadOnlyList<RecipeCostView>> GetRecipeCostsAsync(int branchId);
}

public class InventoryQueries(InventoryContext context) : IInventoryQueries
{
    public async Task<IReadOnlyList<StockItemView>> GetStockItemsAsync(bool includeInactive)
        => await context.StockItems
            .AsNoTracking()
            .Where(s => includeInactive || s.IsActive)
            .OrderBy(s => s.Name.En ?? s.Name.Ar)
            .Select(s => ToView(s))
            .ToListAsync();

    public async Task<StockItemView?> GetStockItemAsync(int id)
    {
        var item = await context.StockItems.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id);
        return item is null ? null : ToView(item);
    }

    public async Task<IReadOnlyList<StockLevelView>> GetLevelsAsync(int branchId, bool lowOnly, bool includeRetired = false)
    {
        // Retired items keep their level rows; the admin asks for them to restore one
        var items = await context.StockItems.AsNoTracking()
            .Where(s => s.IsActive || includeRetired)
            .OrderBy(s => s.Name.En ?? s.Name.Ar)
            .ToListAsync();
        var levels = await context.StockLevels.AsNoTracking().Where(l => l.BranchId == branchId).ToDictionaryAsync(l => l.StockItemId);
        var lastCosts = await GetLastCostsAsync(branchId);
        var dailyUse = await GetDailyUseAsync(branchId, DateTime.UtcNow);

        // How many menu items take each one, and which ever came in at the branch
        var usedIn = (await context.RecipeLines.AsNoTracking()
                .Where(l => !l.IsNone)
                .Select(l => new { l.StockItemId, CatalogItemId = EF.Property<int>(l, "CatalogItemId") })
                .Distinct()
                .ToListAsync())
            .GroupBy(x => x.StockItemId)
            .ToDictionary(g => g.Key, g => g.Count());
        MovementType[] stockingIn = [MovementType.Purchase, MovementType.Count, MovementType.Adjustment, MovementType.TransferIn];
        var stocked = (await context.StockMovements.AsNoTracking()
                .Where(m => m.BranchId == branchId && stockingIn.Contains(m.Type) && !m.IsVoid)
                .Select(m => m.StockItemId)
                .Distinct()
                .ToListAsync())
            .ToHashSet();

        var views = items.Select(s =>
        {
            levels.TryGetValue(s.Id, out var level);
            var onHand = level?.OnHand ?? 0;
            var reorder = level?.ReorderLevel;
            var avg = level?.AvgUnitCost ?? 0;
            var last = lastCosts.TryGetValue(s.Id, out var l) ? l : default((decimal UnitCost, DateTime At)?);
            return new StockLevelView(
                s.Id, s.Name, s.Unit, s.PackSize, s.PackName, s.AutoSoldOut, s.IsActive,
                onHand, reorder, avg,
                IsLow: reorder is { } r && onHand <= r,
                Value: StockValue(onHand, avg),
                LastCost: last?.UnitCost,
                LastCostAt: last?.At,
                DailyUse: dailyUse.TryGetValue(s.Id, out var use) ? use : null,
                UsedInRecipes: usedIn.GetValueOrDefault(s.Id),
                NeverStocked: !stocked.Contains(s.Id));
        });

        return (lowOnly ? views.Where(v => v.IsLow) : views).ToList();
    }

    public async Task<PagedResult<MovementView>> GetMovementsAsync(int branchId, int? stockItemId, MovementType? type, DateTime? from, DateTime? to, int pageIndex, int pageSize)
    {
        var query = context.StockMovements.AsNoTracking().Where(m => m.BranchId == branchId);

        if (stockItemId is { } id)
            query = query.Where(m => m.StockItemId == id);
        if (type is { } kind)
            query = query.Where(m => m.Type == kind);
        if (from is { } f)
            query = query.Where(m => m.RecordedAt >= f);
        if (to is { } t)
            query = query.Where(m => m.RecordedAt < t);

        var total = await query.CountAsync();

        var rows = await query
            .OrderByDescending(m => m.RecordedAt)
            .ThenByDescending(m => m.Id)
            .Skip(pageIndex * pageSize)
            .Take(pageSize)
            .Join(context.StockItems.AsNoTracking(), m => m.StockItemId, s => s.Id, (m, s) => new MovementView(
                m.Id, m.StockItemId, s.Name, s.Unit, m.Type.ToString(), m.Quantity, m.UnitCost,
                m.Reference, m.Reason, m.RecordedBy, m.RecordedAt, m.OccurredAt, m.IsVoid))
            .ToListAsync();

        return new PagedResult<MovementView>(rows, total);
    }

    public async Task<PagedResult<PurchaseView>> GetPurchasesAsync(int branchId, int pageIndex, int pageSize)
    {
        var query = context.Purchases.AsNoTracking().Where(p => p.BranchId == branchId);
        var total = await query.CountAsync();
        var rows = await query.OrderByDescending(p => p.ReceivedAt).ThenByDescending(p => p.Id).Skip(pageIndex * pageSize).Take(pageSize).ToListAsync();
        var names = await NamesAsync(rows.SelectMany(p => p.Lines).Select(l => l.StockItemId));
        return new PagedResult<PurchaseView>(rows.Select(p => ToView(p, names)).ToList(), total);
    }

    public async Task<PurchaseView?> GetPurchaseAsync(int id)
    {
        var purchase = await context.Purchases.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id);
        if (purchase is null) return null;
        return ToView(purchase, await NamesAsync(purchase.Lines.Select(l => l.StockItemId)));
    }

    public async Task<PagedResult<StockCountView>> GetStockCountsAsync(int branchId, int pageIndex, int pageSize)
    {
        var query = context.StockCounts.AsNoTracking().Where(c => c.BranchId == branchId);
        var total = await query.CountAsync();
        var rows = await query.OrderByDescending(c => c.CountedAt).ThenByDescending(c => c.Id).Skip(pageIndex * pageSize).Take(pageSize).ToListAsync();
        var names = await NamesAsync(rows.SelectMany(c => c.Lines).Select(l => l.StockItemId));
        return new PagedResult<StockCountView>(rows.Select(c => ToView(c, names)).ToList(), total);
    }

    public async Task<StockCountView?> GetStockCountAsync(int id)
    {
        var count = await context.StockCounts.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
        if (count is null) return null;
        return ToView(count, await NamesAsync(count.Lines.Select(l => l.StockItemId)));
    }

    public async Task<IReadOnlyList<RecipeView>> GetRecipesAsync()
    {
        var recipes = await context.Recipes.AsNoTracking().OrderBy(r => r.CatalogItemId).ToListAsync();
        var names = await NamesAsync(recipes.SelectMany(r => r.Lines).Select(l => l.StockItemId));
        return recipes.Select(r => ToView(r, names)).ToList();
    }

    public async Task<RecipeView?> GetRecipeAsync(int catalogItemId)
    {
        var recipe = await context.Recipes.AsNoTracking().FirstOrDefaultAsync(r => r.CatalogItemId == catalogItemId);
        if (recipe is null) return null;
        return ToView(recipe, await NamesAsync(recipe.Lines.Select(l => l.StockItemId)));
    }

    public async Task<IReadOnlyList<int>> GetKitchenRecipeItemIdsAsync()
    {
        var recipes = await context.Recipes.AsNoTracking().ToListAsync();
        var items = await NamesAsync(recipes.SelectMany(r => r.Lines).Select(l => l.StockItemId));
        return recipes.Where(r => !SoldAsIs(r, items)).Select(r => r.CatalogItemId).ToList();
    }

    public async Task<KitchenRecipeView?> GetKitchenRecipeAsync(int catalogItemId, IReadOnlyCollection<int> optionIds, int units)
    {
        var recipe = await context.Recipes.AsNoTracking().FirstOrDefaultAsync(r => r.CatalogItemId == catalogItemId);
        if (recipe is null) return null;
        var items = await NamesAsync(recipe.Lines.Select(l => l.StockItemId));
        if (SoldAsIs(recipe, items)) return null;
        // As a sale takes it out of the storeroom: each slot resolved for the choices, times the count
        var lines = recipe.Explode(units, optionIds)
            .GroupBy(x => x.StockItemId)
            .Select(g => new KitchenRecipeLineView(g.Key, Name(items, g.Key), Unit(items, g.Key), g.Sum(x => x.Quantity)))
            .ToList();
        return new KitchenRecipeView(catalogItemId, units, lines);
    }

    /// <summary>Tracked by the unit (a can, a bottle): one of a stock item that sells out with it, nothing to make</summary>
    private static bool SoldAsIs(Recipe recipe, Dictionary<int, StockItem> items)
        => recipe.Lines.Count == 1
           && recipe.Lines.First().Quantity == 1
           && items.TryGetValue(recipe.Lines.First().StockItemId, out var item)
           && item.AutoSoldOut;

    public async Task<PagedResult<TransferView>> GetTransfersAsync(int branchId, int pageIndex, int pageSize)
    {
        var query = context.Transfers.AsNoTracking().Where(t => t.FromBranchId == branchId || t.ToBranchId == branchId);
        var total = await query.CountAsync();
        var rows = await query.OrderByDescending(t => t.SentAt).ThenByDescending(t => t.Id).Skip(pageIndex * pageSize).Take(pageSize).ToListAsync();
        var names = await NamesAsync(rows.SelectMany(t => t.Lines).Select(l => l.StockItemId));
        return new PagedResult<TransferView>(rows.Select(t => ToView(t, names)).ToList(), total);
    }

    public async Task<TransferView?> GetTransferAsync(int id)
    {
        var transfer = await context.Transfers.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id);
        if (transfer is null) return null;
        return ToView(transfer, await NamesAsync(transfer.Lines.Select(l => l.StockItemId)));
    }

    public async Task<UsageReport> GetUsageReportAsync(int branchId, DateTime from, DateTime to)
    {
        // Each movement is valued at the cost it was posted with, so the
        // period's figures never move when a later receipt changes the average,
        // and falls in the period it happened in: a sale an offline till sent
        // the next morning is the evening's
        var sums = await context.StockMovements
            .AsNoTracking()
            .Where(m => m.BranchId == branchId && m.OccurredAt >= from && m.OccurredAt < to)
            .GroupBy(m => new { m.StockItemId, m.Type })
            .Select(g => new
            {
                g.Key.StockItemId,
                g.Key.Type,
                Quantity = g.Sum(m => m.Quantity),
                Value = g.Sum(m => m.Quantity * m.UnitCost),
            })
            .ToListAsync();

        var byItem = sums.GroupBy(s => s.StockItemId).ToDictionary(g => g.Key, g => g.ToList());
        var names = await NamesAsync(byItem.Keys);

        var rows = byItem
            .Select(kv =>
            {
                decimal Qty(MovementType type) => kv.Value.Where(s => s.Type == type).Sum(s => s.Quantity);
                decimal Val(MovementType type) => Math.Round(kv.Value.Where(s => s.Type == type).Sum(s => s.Value), 2, MidpointRounding.AwayFromZero);

                return new UsageReportRow(
                    kv.Key, Name(names, kv.Key), Unit(names, kv.Key),
                    Purchased: Qty(MovementType.Purchase), PurchasedValue: Val(MovementType.Purchase),
                    // A sale given back (the order cancelled or voided) was never sold
                    Sold: -(Qty(MovementType.Sale) + Qty(MovementType.SaleReversal)),
                    SoldValue: -(Val(MovementType.Sale) + Val(MovementType.SaleReversal)),
                    Wasted: -Qty(MovementType.Waste), WastedValue: -Val(MovementType.Waste),
                    Adjusted: Qty(MovementType.Adjustment), AdjustedValue: Val(MovementType.Adjustment),
                    CountVariance: Qty(MovementType.Count), CountVarianceValue: Val(MovementType.Count),
                    TransferredIn: Qty(MovementType.TransferIn), TransferredOut: -Qty(MovementType.TransferOut),
                    TransferredValue: Val(MovementType.TransferIn) + Val(MovementType.TransferOut));
            })
            .OrderBy(r => r.Name.Primary)
            .ToList();

        var stockValue = await context.StockLevels
            .AsNoTracking()
            .Where(l => l.BranchId == branchId)
            .Select(l => new { l.OnHand, l.AvgUnitCost })
            .ToListAsync();

        return new UsageReport(
            from, to, rows,
            PurchasedValue: rows.Sum(r => r.PurchasedValue),
            SoldValue: rows.Sum(r => r.SoldValue),
            WastedValue: rows.Sum(r => r.WastedValue),
            CountVarianceValue: rows.Sum(r => r.CountVarianceValue),
            StockValue: stockValue.Sum(l => StockValue(l.OnHand, l.AvgUnitCost)));
    }

    public async Task<VarianceReport> GetVarianceReportAsync(int branchId, DateTime from, DateTime to)
    {
        // The period's movements by item and type, valued as posted (the
        // usage report's principle) and dated when they happened; what was
        // there before the period is the ledger summed up to it
        var within = await context.StockMovements
            .AsNoTracking()
            .Where(m => m.BranchId == branchId && m.OccurredAt >= from && m.OccurredAt < to)
            .GroupBy(m => new { m.StockItemId, m.Type })
            .Select(g => new
            {
                g.Key.StockItemId,
                g.Key.Type,
                Quantity = g.Sum(m => m.Quantity),
                Value = g.Sum(m => m.Quantity * m.UnitCost),
            })
            .ToListAsync();

        var opening = await context.StockMovements
            .AsNoTracking()
            .Where(m => m.BranchId == branchId && m.OccurredAt < from)
            .GroupBy(m => m.StockItemId)
            .Select(g => new { StockItemId = g.Key, Quantity = g.Sum(m => m.Quantity) })
            .ToDictionaryAsync(x => x.StockItemId, x => x.Quantity);

        var ids = within.Select(s => s.StockItemId).Concat(opening.Keys).Distinct().ToList();
        var names = await NamesAsync(ids);
        // Opening and closing stock valued at the average as it stood then,
        // not today's: a price rise since must not revalue last month's shelf
        var current = await context.StockLevels
            .AsNoTracking()
            .Where(l => l.BranchId == branchId && ids.Contains(l.StockItemId))
            .ToDictionaryAsync(l => l.StockItemId, l => l.AvgUnitCost);
        var openingAverages = await AveragesAsOfAsync(branchId, from);
        var closingAverages = await AveragesAsOfAsync(branchId, to);
        var byItem = within.GroupBy(s => s.StockItemId).ToDictionary(g => g.Key, g => g.ToList());

        var rows = ids
            .Select(id =>
            {
                byItem.TryGetValue(id, out var sums);
                sums ??= [];
                decimal Qty(MovementType type) => sums.Where(s => s.Type == type).Sum(s => s.Quantity);
                decimal Val(MovementType type) => Money(sums.Where(s => s.Type == type).Sum(s => s.Value));

                var open = opening.GetValueOrDefault(id);
                var close = open + sums.Sum(s => s.Quantity);
                var openAvg = openingAverages.TryGetValue(id, out var o) ? o : (decimal?)null;
                var closeAvg = closingAverages.TryGetValue(id, out var c) ? c : (decimal?)null;
                // What the sales should have used: net of the sales given back
                var theoretical = -(Qty(MovementType.Sale) + Qty(MovementType.SaleReversal));
                var countVariance = Qty(MovementType.Count);

                return new VarianceRow(
                    id, Name(names, id), Unit(names, id),
                    Opening: open, OpeningValue: StockValue(open, openAvg ?? current.GetValueOrDefault(id)),
                    Received: Qty(MovementType.Purchase), ReceivedValue: Val(MovementType.Purchase),
                    TransferredIn: Qty(MovementType.TransferIn), TransferredOut: -Qty(MovementType.TransferOut),
                    TransferredValue: Val(MovementType.TransferIn) + Val(MovementType.TransferOut),
                    Theoretical: theoretical, TheoreticalValue: -(Val(MovementType.Sale) + Val(MovementType.SaleReversal)),
                    Wasted: -Qty(MovementType.Waste), WastedValue: -Val(MovementType.Waste),
                    Adjusted: Qty(MovementType.Adjustment), AdjustedValue: Val(MovementType.Adjustment),
                    CountVariance: countVariance, CountVarianceValue: Val(MovementType.Count),
                    Closing: close, ClosingValue: StockValue(close, closeAvg ?? current.GetValueOrDefault(id)),
                    VariancePercent: theoretical > 0 ? Math.Round(countVariance / theoretical * 100, 1, MidpointRounding.AwayFromZero) : null,
                    // No average was recorded by then (stock moved before the
                    // ledger kept one): valued at today's instead, and said so
                    ValuedAtCurrentAverage: (open > 0 && openAvg is null) || (close > 0 && closeAvg is null));
            })
            .Where(r => r.Opening != 0 || r.Closing != 0 || byItem.ContainsKey(r.StockItemId))
            .OrderBy(r => r.Name.Primary)
            .ToList();

        return new VarianceReport(
            from, to, rows,
            OpeningValue: rows.Sum(r => r.OpeningValue),
            ReceivedValue: rows.Sum(r => r.ReceivedValue),
            TheoreticalValue: rows.Sum(r => r.TheoreticalValue),
            WastedValue: rows.Sum(r => r.WastedValue),
            CountVarianceValue: rows.Sum(r => r.CountVarianceValue),
            ClosingValue: rows.Sum(r => r.ClosingValue),
            ValuedAtCurrentAverage: rows.Any(r => r.ValuedAtCurrentAverage));
    }

    /// <summary>
    /// Each item's average unit cost at the branch as it stood at
    /// <paramref name="at"/>: what the last movement posted before then left
    /// behind. Items with no such movement are absent.
    /// </summary>
    private async Task<Dictionary<int, decimal>> AveragesAsOfAsync(int branchId, DateTime at)
    {
        var last = await context.StockMovements
            .FromSqlInterpolated($"""
                SELECT DISTINCT ON ("StockItemId") *
                FROM inventory.stock_movements
                WHERE "BranchId" = {branchId} AND "RecordedAt" < {at} AND "AvgUnitCostAfter" IS NOT NULL
                ORDER BY "StockItemId", "RecordedAt" DESC, "Id" DESC
                """)
            .AsNoTracking()
            .ToListAsync();

        return last.ToDictionary(m => m.StockItemId, m => m.AvgUnitCostAfter!.Value);
    }

    /// <summary>
    /// What the branch uses of each item in a day: what sales (less those taken
    /// back) and waste took out over the last two weeks, by the days in them.
    /// Items nothing went out of are left out.
    /// </summary>
    private async Task<Dictionary<int, decimal>> GetDailyUseAsync(int branchId, DateTime now)
    {
        var from = now - DailyUse.Window;
        var went = await context.StockMovements.AsNoTracking()
            .Where(m => m.BranchId == branchId && m.OccurredAt >= from
                && (m.Type == MovementType.Sale || m.Type == MovementType.SaleReversal || m.Type == MovementType.Waste))
            .GroupBy(m => m.StockItemId)
            .Select(g => new { StockItemId = g.Key, Quantity = g.Sum(m => m.Quantity) })
            .ToListAsync();
        if (went.Count == 0) return [];

        // An item the branch has had for less than the two weeks is averaged
        // over the days it has had it, or its use would read as too little
        var ids = went.Select(w => w.StockItemId).ToList();
        var since = await context.StockMovements.AsNoTracking()
            .Where(m => m.BranchId == branchId && ids.Contains(m.StockItemId))
            .GroupBy(m => m.StockItemId)
            .Select(g => new { StockItemId = g.Key, First = g.Min(m => m.RecordedAt) })
            .ToDictionaryAsync(g => g.StockItemId, g => g.First);

        var use = new Dictionary<int, decimal>();
        foreach (var w in went)
            if (DailyUse.Of(-w.Quantity, since.GetValueOrDefault(w.StockItemId, from), now) is { } perDay)
                use[w.StockItemId] = perDay;
        return use;
    }

    public async Task<Dictionary<int, (decimal UnitCost, DateTime At)>> GetLastCostsAsync(int branchId)
    {
        // The newest receipt per item; Postgres' DISTINCT ON does it in one pass
        var newest = await context.StockMovements
            .FromSqlInterpolated($"""
                SELECT DISTINCT ON ("StockItemId") *
                FROM inventory.stock_movements
                WHERE "BranchId" = {branchId} AND "Type" = {nameof(MovementType.Purchase)} AND NOT "IsVoid"
                ORDER BY "StockItemId", "RecordedAt" DESC, "Id" DESC
                """)
            .AsNoTracking()
            .ToListAsync();

        return newest.ToDictionary(m => m.StockItemId, m => (m.UnitCost, m.RecordedAt));
    }

    public async Task<IReadOnlyList<CostHistoryView>> GetCostHistoryAsync(int branchId, int stockItemId, int take)
    {
        var receipts = await context.StockMovements
            .AsNoTracking()
            .Where(m => m.BranchId == branchId && m.StockItemId == stockItemId && m.Type == MovementType.Purchase && !m.IsVoid)
            .OrderByDescending(m => m.RecordedAt).ThenByDescending(m => m.Id)
            .Take(take)
            .Select(m => new { m.RecordedAt, m.Reference, m.Quantity, m.UnitCost })
            .ToListAsync();

        // A receipt's reference is purchase:{id}; the purchase names the supplier
        var purchaseIds = receipts
            .Select(r => PurchaseIdOf(r.Reference))
            .Where(id => id is not null)
            .Select(id => id!.Value)
            .Distinct()
            .ToList();
        var suppliers = await context.Purchases
            .AsNoTracking()
            .Where(p => purchaseIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.Supplier);

        return receipts.Select(r =>
        {
            var purchaseId = PurchaseIdOf(r.Reference);
            return new CostHistoryView(r.RecordedAt, purchaseId, purchaseId is { } id ? suppliers.GetValueOrDefault(id) : null, r.Quantity, r.UnitCost);
        }).ToList();
    }

    public async Task<IReadOnlyList<RecipeCostView>> GetRecipeCostsAsync(int branchId)
    {
        var recipes = await context.Recipes.AsNoTracking().OrderBy(r => r.CatalogItemId).ToListAsync();
        var items = await NamesAsync(recipes.SelectMany(r => r.Lines).Select(l => l.StockItemId));
        var averages = await context.StockLevels
            .AsNoTracking()
            .Where(l => l.BranchId == branchId)
            .ToDictionaryAsync(l => l.StockItemId, l => l.AvgUnitCost);

        return recipes.Select(r => RecipeCosting.Cost(r, averages, items)).ToList();
    }

    private static int? PurchaseIdOf(string? reference)
        => reference is not null && reference.StartsWith("purchase:", StringComparison.Ordinal)
            && int.TryParse(reference.AsSpan("purchase:".Length), out var id)
            ? id
            : null;

    private static decimal Money(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    private static decimal StockValue(decimal onHand, decimal avgUnitCost)
        => onHand <= 0 ? 0 : Math.Round(onHand * avgUnitCost, 2, MidpointRounding.AwayFromZero);

    private static TransferView ToView(Transfer t, Dictionary<int, StockItem> names)
        => new(t.Id, t.FromBranchId, t.ToBranchId, t.Note, t.SentBy, t.SentAt,
            t.Lines.Select(l => new TransferLineView(l.StockItemId, Name(names, l.StockItemId), Unit(names, l.StockItemId), l.Quantity)).ToList(),
            t.VoidedAt, t.VoidedBy, t.VoidReason);

    private async Task<Dictionary<int, StockItem>> NamesAsync(IEnumerable<int> stockItemIds)
    {
        var ids = stockItemIds.Distinct().ToList();
        return await context.StockItems.AsNoTracking().Where(s => ids.Contains(s.Id)).ToDictionaryAsync(s => s.Id);
    }

    private static StockItemView ToView(StockItem s)
        => new(s.Id, s.Name, s.Unit, s.PackSize, s.PackName, s.AutoSoldOut, s.IsActive);

    private static PurchaseView ToView(Purchase p, Dictionary<int, StockItem> names)
        => new(p.Id, p.BranchId, p.Supplier, p.InvoiceRef, p.ReceivedBy, p.ReceivedAt, p.Total,
            p.Lines.Select(l => new PurchaseLineView(l.StockItemId, Name(names, l.StockItemId), Unit(names, l.StockItemId), l.Quantity, l.UnitCost, l.Total)).ToList(),
            p.SupplierId, p.VoidedAt, p.VoidedBy, p.VoidReason);

    private static StockCountView ToView(StockCount c, Dictionary<int, StockItem> names)
        => new(c.Id, c.BranchId, c.Note, c.CountedBy, c.CountedAt, c.Lines.Count, c.Differences.Count(),
            c.Lines.Select(l => new StockCountLineView(l.StockItemId, Name(names, l.StockItemId), Unit(names, l.StockItemId), l.Expected, l.Counted, l.Variance)).ToList(),
            c.VoidedAt, c.VoidedBy, c.VoidReason);

    private static RecipeView ToView(Recipe r, Dictionary<int, StockItem> names)
        => new(r.CatalogItemId,
            // Ids climb in the order the lines were saved: the back office's own order
            r.Lines.OrderBy(l => l.Slot).ThenBy(l => l.Id).Select(l => new RecipeLineView(l.Id, l.StockItemId, Name(names, l.StockItemId), Unit(names, l.StockItemId), l.Quantity, l.OptionIds, l.Slot, l.IsNone)).ToList());

    private static LocalizedText Name(Dictionary<int, StockItem> names, int id)
        => names.TryGetValue(id, out var s) ? s.Name : new LocalizedText($"#{id}", null);

    private static string Unit(Dictionary<int, StockItem> names, int id)
        => names.TryGetValue(id, out var s) ? s.Unit : string.Empty;
}
