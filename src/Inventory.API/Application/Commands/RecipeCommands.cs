#nullable enable
using Ninja.Inventory.API.Application.Services;
using Ninja.Inventory.Infrastructure.Idempotency;

namespace Ninja.Inventory.API.Application.Commands;

/// <summary>
/// The one-tap way to track a menu item sold as-is (a can, a bottle, a
/// slice): a stock item named after it, counted in pieces, selling the menu
/// item out when it runs dry, and a recipe of one each.
/// </summary>
public record TrackByUnitCommand(int CatalogItemId, LocalizedText Name) : IRequest<int>;

public class TrackByUnitCommandHandler(
    IStockItemRepository stockItems,
    IRecipeRepository recipes) : IRequestHandler<TrackByUnitCommand, int>
{
    public async Task<int> Handle(TrackByUnitCommand command, CancellationToken cancellationToken)
    {
        if (await recipes.GetAsync(command.CatalogItemId) is not null)
            throw new InventoryDomainException("This menu item already has a recipe.");

        var item = stockItems.Add(StockItem.Create(command.Name, "pcs", null, null, autoSoldOut: true));
        await stockItems.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        recipes.Add(Recipe.ForUnit(command.CatalogItemId, item.Id));
        await recipes.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        return item.Id;
    }
}

public class TrackByUnitIdentifiedCommandHandler(
    IMediator mediator,
    IRequestManager requestManager,
    ILogger<IdentifiedCommandHandler<TrackByUnitCommand, int>> logger)
    : IdentifiedCommandHandler<TrackByUnitCommand, int>(mediator, requestManager, logger)
{
    protected override Task<int> CreateResultForDuplicateRequestAsync(TrackByUnitCommand command, CancellationToken cancellationToken)
        => Task.FromResult(0);
}

/// <summary>
/// A line. <paramref name="OptionIds"/> empty or omitted is the slot's
/// default; <paramref name="Slot"/> 0 makes the line a slot of its own (a
/// plain list of ingredients); <paramref name="None"/> is an override that
/// deducts nothing for its options.
/// </summary>
public record RecipeLineInput(int StockItemId, decimal Quantity, List<int>? OptionIds = null, int Slot = 0, bool None = false);

/// <summary>Replace a menu item's recipe (creating it if the item was untracked).</summary>
public record SetRecipeCommand(int CatalogItemId, IReadOnlyList<RecipeLineInput> Lines, string By = "") : IRequest<bool>;

public class SetRecipeCommandHandler(
    IStockItemRepository stockItems,
    IRecipeRepository recipes,
    IRecipeHistory history,
    IMenuStockStatusService menuStock) : IRequestHandler<SetRecipeCommand, bool>
{
    public async Task<bool> Handle(SetRecipeCommand command, CancellationToken cancellationToken)
    {
        var known = await stockItems.GetManyAsync(command.Lines.Select(l => l.StockItemId));
        var missing = command.Lines.Select(l => l.StockItemId).Except(known.Select(s => s.Id)).ToList();

        if (missing.Count > 0)
            throw new InventoryDomainException("A recipe line names a stock item that does not exist.");

        var lines = command.Lines.Select(l => l.None
            ? RecipeLine.None(l.Slot, l.StockItemId, l.OptionIds ?? [])
            : new RecipeLine(l.StockItemId, l.Quantity, l.OptionIds, l.Slot)).ToList();

        var recipe = await recipes.GetAsync(command.CatalogItemId);

        // The choices the old lines spoke for: one the new recipe no longer names is in stock again
        List<int> before = recipe is null ? [] : MenuStockRules.OptionIngredients([recipe]).Keys.ToList();

        // What it was is kept, so a slip in the editor is one tap to take back
        await history.KeepAsync(command.CatalogItemId, recipe, command.By);

        if (recipe is null)
            recipes.Add(new Recipe(command.CatalogItemId, lines));
        else
            recipe.SetLines(lines);

        await recipes.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        // The menu's answer follows the recipe: an item that was out for an ingredient it no longer uses is back
        await menuStock.RefreshAsync([command.CatalogItemId], before);
        return true;
    }
}

/// <summary>Stop tracking a menu item. Its stock items and their history stay.</summary>
public record RemoveRecipeCommand(int CatalogItemId, string By = "") : IRequest<bool>;

public class RemoveRecipeCommandHandler(IRecipeRepository recipes, IRecipeHistory history, IMenuStockStatusService menuStock) : IRequestHandler<RemoveRecipeCommand, bool>
{
    public async Task<bool> Handle(RemoveRecipeCommand command, CancellationToken cancellationToken)
    {
        var recipe = await recipes.GetAsync(command.CatalogItemId);

        if (recipe is null)
            return false;

        var options = MenuStockRules.OptionIngredients([recipe]).Keys.ToList();

        await history.KeepAsync(command.CatalogItemId, recipe, command.By);
        recipes.Remove(recipe);
        await recipes.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        // Not tracked any more: nothing in the storeroom can keep it, or a choice of it, off the menu
        await menuStock.RefreshAsync([command.CatalogItemId], options);
        return true;
    }
}

/// <summary>
/// Bring back the recipe as it was before its last change: a wrong edit,
/// or tracking stopped by mistake. The one it replaces is kept in its
/// turn, so bringing back twice returns to where it started.
/// </summary>
public record BringBackRecipeCommand(int CatalogItemId, string By) : IRequest<bool>;

public class BringBackRecipeCommandHandler(
    IRecipeRepository recipes,
    IRecipeHistory history,
    IMenuStockStatusService menuStock) : IRequestHandler<BringBackRecipeCommand, bool>
{
    public async Task<bool> Handle(BringBackRecipeCommand command, CancellationToken cancellationToken)
    {
        var before = await history.BringBackAsync(command.CatalogItemId, command.By);
        await recipes.UnitOfWork.SaveEntitiesAsync(cancellationToken);
        await menuStock.RefreshAsync([command.CatalogItemId], before);
        return true;
    }
}
