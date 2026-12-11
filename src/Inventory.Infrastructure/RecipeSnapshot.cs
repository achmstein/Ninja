#nullable enable
namespace Ninja.Inventory.Infrastructure;

/// <summary>
/// A menu item's recipe as it was before its last change (an edit, a
/// removal, a stock item swapped for another), so one slip does not cost
/// the whole recipe. One per menu item: bringing it back swaps the two, so
/// that is undone the same way. Empty lines mean the item had no recipe.
/// </summary>
public class RecipeSnapshot
{
    public int CatalogItemId { get; set; }

    /// <summary>The lines as JSON: stock item, quantity, options, slot, none.</summary>
    public string Lines { get; set; } = "[]";

    public DateTime SavedAt { get; set; }

    public string SavedBy { get; set; } = string.Empty;

    /// <summary>What changed many recipes at once ("replace:12"), so they are undone together; null for a single edit.</summary>
    public string? Batch { get; set; }
}
