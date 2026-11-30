#nullable enable
using Ninja.Inventory.API.Application.IntegrationEvents.Events;
using Ninja.Inventory.Infrastructure;

namespace Ninja.Inventory.API.Application.Services;

/// <summary>
/// Whether a menu item, or one of its choices, can still be sold at a
/// branch, and telling Catalog when the answer changes. The one place that
/// decides it: a stock movement asks for the recipes it touched, and a
/// change to a recipe or to an ingredient's sell-out switch asks for every
/// branch, so the menu never keeps an answer the recipe no longer gives.
/// Runs inside the caller's transaction.
/// </summary>
public interface IMenuStockStatusService
{
    /// <summary>After stock moved at a branch: these recipes' items and choices, there.</summary>
    Task RecomputeAsync(int branchId, IReadOnlyCollection<Recipe> recipes);

    /// <summary>
    /// After a recipe or a sell-out switch changed: these menu items and
    /// choices at every branch. An item without a recipe, and a choice no
    /// recipe line names any more, are in stock.
    /// </summary>
    Task RefreshAsync(IReadOnlyCollection<int> catalogItemIds, IReadOnlyCollection<int> optionIds);
}

/// <summary>What decides a menu item and a choice, read off the recipes. Pure, so it can be tested.</summary>
public static class MenuStockRules
{
    /// <summary>A menu item needs its defaults: what a sale takes when nothing is chosen.</summary>
    public static Dictionary<int, List<int>> ItemIngredients(IEnumerable<Recipe> recipes)
        => recipes.ToDictionary(
            r => r.CatalogItemId,
            r => r.BaseLines.Select(l => l.StockItemId).Distinct().ToList());

    /// <summary>
    /// A choice needs what its own lines take. A line that needs a
    /// combination (medium + spiced) says nothing about either option on its
    /// own: the menu can hide an option, not a pair, so those lines only
    /// deduct. A none override deducts nothing, so it says nothing either.
    /// </summary>
    public static Dictionary<int, List<int>> OptionIngredients(IEnumerable<Recipe> recipes)
        => recipes
            .SelectMany(r => r.Lines.Where(l => l.OptionIds.Count == 1 && !l.IsNone))
            .GroupBy(l => l.OptionIds[0])
            .ToDictionary(g => g.Key, g => g.Select(l => l.StockItemId).Distinct().ToList());

    /// <summary>
    /// An ingredient holds a sale back when it is one that sells out, the
    /// branch has had it, and none is left. One the branch never stocked
    /// holds nothing back: a storeroom not counted yet is not an empty menu.
    /// </summary>
    public static bool RanOut(bool autoSoldOut, bool everMoved, decimal onHand)
        => autoSoldOut && everMoved && onHand <= 0;
}

public class MenuStockStatusService(
    IStockLedger ledger,
    IRecipeRepository recipes,
    IStockItemRepository stockItems,
    InventoryContext context,
    IInventoryIntegrationEventService integrationEvents,
    ILogger<MenuStockStatusService> logger) : IMenuStockStatusService
{
    public Task RecomputeAsync(int branchId, IReadOnlyCollection<Recipe> recipes)
        => recipes.Count == 0
            ? Task.CompletedTask
            : ApplyAsync(branchId, MenuStockRules.ItemIngredients(recipes), MenuStockRules.OptionIngredients(recipes));

    public async Task RefreshAsync(IReadOnlyCollection<int> catalogItemIds, IReadOnlyCollection<int> optionIds)
    {
        var current = await recipes.GetManyAsync(catalogItemIds);

        var items = MenuStockRules.ItemIngredients(current);
        foreach (var id in catalogItemIds)
            items.TryAdd(id, []);

        var options = MenuStockRules.OptionIngredients(current);
        foreach (var id in optionIds)
            options.TryAdd(id, []);

        if (items.Count == 0 && options.Count == 0)
            return;

        // Every branch that keeps stock or was ever told an answer
        var branches = await context.StockLevels.Select(l => l.BranchId)
            .Union(context.MenuItemStockStatuses.Select(s => s.BranchId))
            .Union(context.MenuOptionStockStatuses.Select(s => s.BranchId))
            .Distinct()
            .OrderBy(id => id)
            .ToListAsync();

        foreach (var branchId in branches)
            await ApplyAsync(branchId, items, options);
    }

    private async Task ApplyAsync(int branchId, Dictionary<int, List<int>> items, Dictionary<int, List<int>> options)
    {
        // Lock the status rows before reading any level, so two postings
        // touching different ingredients of one item recompute one after
        // the other, each seeing what the other committed
        var itemStatuses = await LockItemStatusesAsync(branchId, items.Keys);
        var optionStatuses = await LockOptionStatusesAsync(branchId, options.Keys);

        var ingredientIds = items.Values.Concat(options.Values).SelectMany(ids => ids).Distinct().ToList();
        var ingredients = (await stockItems.GetManyAsync(ingredientIds)).ToDictionary(s => s.Id);
        var onHand = await ledger.GetOnHandAsync(branchId, ingredientIds);
        var moved = await ledger.GetEverMovedAsync(branchId, ingredientIds);

        bool InStock(List<int> stockItemIds) => !stockItemIds.Any(id =>
            ingredients.TryGetValue(id, out var ingredient)
            && MenuStockRules.RanOut(ingredient.AutoSoldOut, moved.Contains(id), onHand[id]));

        var itemsOut = new List<int>();
        var itemsIn = new List<int>();

        foreach (var (catalogItemId, stockItemIds) in items.OrderBy(kv => kv.Key))
        {
            var inStock = InStock(stockItemIds);
            if (itemStatuses[catalogItemId].InStock == inStock)
                continue;

            await context.MenuItemStockStatuses
                .Where(s => s.BranchId == branchId && s.CatalogItemId == catalogItemId)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(x => x.InStock, inStock)
                    .SetProperty(x => x.ChangedAt, DateTime.UtcNow));

            (inStock ? itemsIn : itemsOut).Add(catalogItemId);
        }

        var optionsOut = new List<int>();
        var optionsIn = new List<int>();

        foreach (var (optionId, stockItemIds) in options.OrderBy(kv => kv.Key))
        {
            var inStock = InStock(stockItemIds);
            if (optionStatuses[optionId].InStock == inStock)
                continue;

            await context.MenuOptionStockStatuses
                .Where(s => s.BranchId == branchId && s.OptionId == optionId)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(x => x.InStock, inStock)
                    .SetProperty(x => x.ChangedAt, DateTime.UtcNow));

            (inStock ? optionsIn : optionsOut).Add(optionId);
        }

        if (itemsOut.Count > 0)
        {
            logger.LogInformation("Branch {BranchId}: menu items {Items} out of stock", branchId, itemsOut);
            await integrationEvents.AddAndSaveEventAsync(new CatalogItemStockChangedIntegrationEvent(branchId, itemsOut, false));
        }

        if (itemsIn.Count > 0)
        {
            logger.LogInformation("Branch {BranchId}: menu items {Items} back in stock", branchId, itemsIn);
            await integrationEvents.AddAndSaveEventAsync(new CatalogItemStockChangedIntegrationEvent(branchId, itemsIn, true));
        }

        if (optionsOut.Count > 0)
        {
            logger.LogInformation("Branch {BranchId}: options {Options} out of stock", branchId, optionsOut);
            await integrationEvents.AddAndSaveEventAsync(new CatalogOptionStockChangedIntegrationEvent(branchId, optionsOut, false));
        }

        if (optionsIn.Count > 0)
        {
            logger.LogInformation("Branch {BranchId}: options {Options} back in stock", branchId, optionsIn);
            await integrationEvents.AddAndSaveEventAsync(new CatalogOptionStockChangedIntegrationEvent(branchId, optionsIn, true));
        }
    }

    private async Task<Dictionary<int, MenuItemStockStatus>> LockItemStatusesAsync(int branchId, IEnumerable<int> catalogItemIds)
    {
        var ids = catalogItemIds.Distinct().OrderBy(id => id).ToList();
        if (ids.Count == 0)
            return [];

        foreach (var id in ids)
        {
            await context.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO inventory.menu_item_stock_statuses ("BranchId", "CatalogItemId", "InStock", "ChangedAt")
                VALUES ({branchId}, {id}, TRUE, {DateTime.UtcNow})
                ON CONFLICT DO NOTHING
                """);
        }

        var rows = await context.MenuItemStockStatuses
            .FromSqlInterpolated($"""
                SELECT * FROM inventory.menu_item_stock_statuses
                WHERE "BranchId" = {branchId} AND "CatalogItemId" = ANY({ids.ToArray()})
                ORDER BY "CatalogItemId"
                FOR UPDATE
                """)
            .AsNoTracking()
            .ToListAsync();

        return rows.ToDictionary(r => r.CatalogItemId);
    }

    private async Task<Dictionary<int, MenuOptionStockStatus>> LockOptionStatusesAsync(int branchId, IEnumerable<int> optionIds)
    {
        var ids = optionIds.Distinct().OrderBy(id => id).ToList();
        if (ids.Count == 0)
            return [];

        foreach (var id in ids)
        {
            await context.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO inventory.menu_option_stock_statuses ("BranchId", "OptionId", "InStock", "ChangedAt")
                VALUES ({branchId}, {id}, TRUE, {DateTime.UtcNow})
                ON CONFLICT DO NOTHING
                """);
        }

        var rows = await context.MenuOptionStockStatuses
            .FromSqlInterpolated($"""
                SELECT * FROM inventory.menu_option_stock_statuses
                WHERE "BranchId" = {branchId} AND "OptionId" = ANY({ids.ToArray()})
                ORDER BY "OptionId"
                FOR UPDATE
                """)
            .AsNoTracking()
            .ToListAsync();

        return rows.ToDictionary(r => r.OptionId);
    }
}
