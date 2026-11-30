#nullable enable
namespace Ninja.Inventory.Domain.AggregatesModel.RecipeAggregate;

public interface IRecipeRepository : IRepository<Recipe>
{
    Recipe Add(Recipe recipe);

    void Remove(Recipe recipe);

    Task<Recipe?> GetAsync(int catalogItemId);

    Task<List<Recipe>> GetManyAsync(IEnumerable<int> catalogItemIds);

    /// <summary>Every recipe with a line, default or override, that uses any of these stock items.</summary>
    Task<List<Recipe>> GetUsingAsync(IEnumerable<int> stockItemIds);
}
