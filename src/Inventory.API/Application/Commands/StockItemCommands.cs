#nullable enable
using Ninja.Inventory.API.Application.Services;
using Ninja.Inventory.Infrastructure.Idempotency;

namespace Ninja.Inventory.API.Application.Commands;

public record CreateStockItemCommand(
    LocalizedText Name,
    string Unit,
    decimal? PackSize,
    LocalizedText? PackName,
    bool AutoSoldOut) : IRequest<int>;

public class CreateStockItemCommandHandler(IStockItemRepository stockItems) : IRequestHandler<CreateStockItemCommand, int>
{
    public async Task<int> Handle(CreateStockItemCommand command, CancellationToken cancellationToken)
    {
        var item = stockItems.Add(StockItem.Create(command.Name, command.Unit, command.PackSize, command.PackName, command.AutoSoldOut));
        await stockItems.UnitOfWork.SaveEntitiesAsync(cancellationToken);
        return item.Id;
    }
}

/// <summary>A retried create answers 0: the first attempt made the item, the list shows it.</summary>
public class CreateStockItemIdentifiedCommandHandler(
    IMediator mediator,
    IRequestManager requestManager,
    ILogger<IdentifiedCommandHandler<CreateStockItemCommand, int>> logger)
    : IdentifiedCommandHandler<CreateStockItemCommand, int>(mediator, requestManager, logger)
{
    protected override Task<int> CreateResultForDuplicateRequestAsync(CreateStockItemCommand command, CancellationToken cancellationToken)
        => Task.FromResult(0);
}

public record UpdateStockItemCommand(
    int Id,
    LocalizedText Name,
    string Unit,
    decimal? PackSize,
    LocalizedText? PackName,
    bool AutoSoldOut,
    bool IsActive) : IRequest<bool>;

public class UpdateStockItemCommandHandler(
    IStockItemRepository stockItems,
    IRecipeRepository recipes,
    IStockLedger ledger,
    IMenuStockStatusService menuStock) : IRequestHandler<UpdateStockItemCommand, bool>
{
    public async Task<bool> Handle(UpdateStockItemCommand command, CancellationToken cancellationToken)
    {
        var item = await stockItems.GetAsync(command.Id)
            ?? throw new InventoryDomainException("Stock item not found.");

        var switched = item.AutoSoldOut != command.AutoSoldOut;

        // Nothing is converted when the unit changes: what is on the shelf,
        // what it cost and every recipe amount would simply be read in the
        // new unit (500 g becoming 500 kg). Free while the item is new;
        // after that it is another item
        if (!string.IsNullOrWhiteSpace(command.Unit) && item.Unit != command.Unit.Trim()
            && (await ledger.HasEverMovedAsync(item.Id) || (await recipes.GetUsingAsync([item.Id])).Count > 0))
        {
            throw new InventoryDomainException(
                $"{item.Name.Primary} is already counted in {item.Unit}: its stock, cost and recipes are in that unit. Add a new item in the other unit and use it instead.");
        }

        item.Update(command.Name, command.Unit, command.PackSize, command.PackName, command.AutoSoldOut);
        item.SetActive(command.IsActive);

        await stockItems.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        // The switch decides now, not the next time the shelf empties or fills
        if (switched)
        {
            var affected = await recipes.GetUsingAsync([item.Id]);
            await menuStock.RefreshAsync(affected.Select(r => r.CatalogItemId).ToList(), []);
        }

        return true;
    }
}

/// <summary>
/// Use another stock item instead of this one in every recipe (a new brand, another supplier): each
/// line keeps its slot, amount and choices. Both must be counted in the same unit. With
/// <paramref name="Retire"/> the old item is retired once nothing uses it any more. A recipe that
/// already takes the replacement for the same choice is left as it was and reported, so the owner
/// can merge it by hand.
/// </summary>
public record ReplaceStockItemCommand(int StockItemId, int ReplacementId, bool Retire) : IRequest<ReplaceStockItemResult>;

/// <param name="Recipes">How many menu items' recipes changed.</param>
/// <param name="Lines">How many recipe lines changed.</param>
/// <param name="Skipped">The menu items left as they were: they already take the replacement for the same choice.</param>
/// <param name="Retired">Whether the old item was retired.</param>
public record ReplaceStockItemResult(int Recipes, int Lines, IReadOnlyList<int> Skipped, bool Retired);

public class ReplaceStockItemCommandHandler(
    IStockItemRepository stockItems,
    IRecipeRepository recipes,
    IMenuStockStatusService menuStock) : IRequestHandler<ReplaceStockItemCommand, ReplaceStockItemResult>
{
    public async Task<ReplaceStockItemResult> Handle(ReplaceStockItemCommand command, CancellationToken cancellationToken)
    {
        if (command.StockItemId == command.ReplacementId)
            throw new InventoryDomainException("Pick another stock item to use instead.");

        var item = await stockItems.GetAsync(command.StockItemId)
            ?? throw new InventoryDomainException("Stock item not found.");
        var replacement = await stockItems.GetAsync(command.ReplacementId)
            ?? throw new InventoryDomainException("The stock item to use instead was not found.");

        if (!replacement.IsActive)
            throw new InventoryDomainException("The stock item to use instead is retired; restore it first.");

        // Amounts carry over as they are, so 7.5 g must stay 7.5 g
        if (!string.Equals(item.Unit, replacement.Unit, StringComparison.OrdinalIgnoreCase))
            throw new InventoryDomainException($"These are counted in different units ({item.Unit} and {replacement.Unit}); pick one counted in {item.Unit}.");

        var using_ = await recipes.GetNamingAsync(item.Id);
        var before = MenuStockRules.OptionIngredients(using_).Keys.ToList();

        var changedRecipes = 0;
        var changedLines = 0;
        var skipped = new List<int>();
        foreach (var recipe in using_)
        {
            try
            {
                changedLines += recipe.ReplaceStockItem(item.Id, replacement.Id);
                changedRecipes++;
            }
            catch (InventoryDomainException)
            {
                skipped.Add(recipe.CatalogItemId);
            }
        }

        // Retired only when nothing takes it any more; its history and levels stay
        var retired = command.Retire && skipped.Count == 0;
        if (retired)
            item.SetActive(false);

        await recipes.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        // The menu's answer follows: a drink held back by the old item now looks at the new one
        await menuStock.RefreshAsync(using_.Select(r => r.CatalogItemId).ToList(), before);

        return new ReplaceStockItemResult(changedRecipes, changedLines, skipped, retired);
    }
}

/// <summary>Where the low-stock line sits for this item at this branch; null turns the warning off.</summary>
public record SetReorderLevelCommand(int BranchId, int StockItemId, decimal? ReorderLevel) : IRequest<bool>;

public class SetReorderLevelCommandHandler(IStockItemRepository stockItems, IStockLedger ledger) : IRequestHandler<SetReorderLevelCommand, bool>
{
    public async Task<bool> Handle(SetReorderLevelCommand command, CancellationToken cancellationToken)
    {
        if (command.ReorderLevel is < 0)
            throw new InventoryDomainException("A reorder level cannot be negative.");

        _ = await stockItems.GetAsync(command.StockItemId)
            ?? throw new InventoryDomainException("Stock item not found.");

        await ledger.SetReorderLevelAsync(command.BranchId, command.StockItemId, command.ReorderLevel);
        return true;
    }
}
