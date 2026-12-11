#nullable enable
using System.Text.Json;
using Ninja.Inventory.API.Application.Commands;
using Ninja.Inventory.Infrastructure;

namespace Ninja.Inventory.API.Application.Services;

public record PreviousRecipeView(DateTime SavedAt, string SavedBy, int Lines);

/// <summary>
/// Keeps each recipe as it was before its last change and brings it back.
/// Both work on the tracked context: the caller saves.
/// </summary>
public interface IRecipeHistory
{
    /// <summary>Call before changing or removing a recipe (null: the item had none).</summary>
    Task KeepAsync(int catalogItemId, Recipe? asItIs, string by, string? batch = null);

    /// <summary>Swaps the recipe with the one kept. Answers the options the outgoing recipe spoke for.</summary>
    Task<List<int>> BringBackAsync(int catalogItemId, string by);

    Task<PreviousRecipeView?> GetAsync(int catalogItemId);

    Task<List<int>> InBatchAsync(string batch);
}

public class RecipeHistory(InventoryContext context, IRecipeRepository recipes, IStockItemRepository stockItems) : IRecipeHistory
{
    private static List<RecipeLineInput> Lines(Recipe? recipe)
        => recipe is null ? [] : recipe.Lines.Select(l => new RecipeLineInput(l.StockItemId, l.Quantity, l.OptionIds.ToList(), l.Slot, l.IsNone)).ToList();

    public async Task KeepAsync(int catalogItemId, Recipe? asItIs, string by, string? batch = null)
    {
        var snapshot = await context.RecipeSnapshots.FirstOrDefaultAsync(s => s.CatalogItemId == catalogItemId);
        if (snapshot is null)
        {
            snapshot = new RecipeSnapshot { CatalogItemId = catalogItemId };
            context.RecipeSnapshots.Add(snapshot);
        }

        snapshot.Lines = JsonSerializer.Serialize(Lines(asItIs));
        snapshot.SavedAt = DateTime.UtcNow;
        snapshot.SavedBy = by;
        snapshot.Batch = batch;
    }

    public async Task<List<int>> BringBackAsync(int catalogItemId, string by)
    {
        var snapshot = await context.RecipeSnapshots.FirstOrDefaultAsync(s => s.CatalogItemId == catalogItemId)
            ?? throw new InventoryDomainException("There is no earlier recipe to bring back.");

        var kept = JsonSerializer.Deserialize<List<RecipeLineInput>>(snapshot.Lines) ?? [];

        var known = await stockItems.GetManyAsync(kept.Select(l => l.StockItemId));
        if (kept.Select(l => l.StockItemId).Except(known.Select(s => s.Id)).Any())
            throw new InventoryDomainException("The earlier recipe uses a stock item that has since been deleted.");

        var recipe = await recipes.GetAsync(catalogItemId);
        var before = recipe is null ? [] : MenuStockRules.OptionIngredients([recipe]).Keys.ToList();

        // What goes out is kept in its turn: bringing back is undone by bringing back
        snapshot.Lines = JsonSerializer.Serialize(Lines(recipe));
        snapshot.SavedAt = DateTime.UtcNow;
        snapshot.SavedBy = by;
        snapshot.Batch = null;

        var lines = kept.Select(l => l.None
            ? RecipeLine.None(l.Slot, l.StockItemId, l.OptionIds ?? [])
            : new RecipeLine(l.StockItemId, l.Quantity, l.OptionIds, l.Slot)).ToList();

        if (lines.Count == 0)
        {
            if (recipe is not null)
                recipes.Remove(recipe);
        }
        else if (recipe is null)
            recipes.Add(new Recipe(catalogItemId, lines));
        else
            recipe.SetLines(lines);

        return before;
    }

    public async Task<PreviousRecipeView?> GetAsync(int catalogItemId)
    {
        var snapshot = await context.RecipeSnapshots.AsNoTracking().FirstOrDefaultAsync(s => s.CatalogItemId == catalogItemId);
        if (snapshot is null)
            return null;

        var lines = JsonSerializer.Deserialize<List<RecipeLineInput>>(snapshot.Lines) ?? [];
        return new PreviousRecipeView(snapshot.SavedAt, snapshot.SavedBy, lines.Count);
    }

    public Task<List<int>> InBatchAsync(string batch)
        => context.RecipeSnapshots.Where(s => s.Batch == batch).Select(s => s.CatalogItemId).ToListAsync();
}
