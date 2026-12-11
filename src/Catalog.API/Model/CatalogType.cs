using System.Text.Json.Serialization;

namespace Ninja.Catalog.API.Model;

/// <summary>
/// Represents a category in the business catalog (e.g., Drinks, Food, Snacks, Desserts)
/// </summary>
public class CatalogType
{
    public int Id { get; set; }

    /// <summary>
    /// Localized name of the category
    /// </summary>
    public LocalizedText Name { get; set; } = new();

    /// <summary>
    /// Display order of the category (lower numbers appear first)
    /// </summary>
    public int DisplayOrder { get; set; }

    /// <summary>The menu scan that made this category, when one did.</summary>
    [JsonIgnore]
    public Guid? ImportId { get; set; }

    /// <summary>Hidden with its items when the scan that made it was undone; back when one of them is restored.</summary>
    [JsonIgnore]
    public DateTime? DeletedAt { get; set; }

    /// <summary>
    /// Required for EF Core
    /// </summary>
    private CatalogType() { }

    [JsonConstructor]
    public CatalogType(LocalizedText name)
    {
        Name = name;
    }
}
