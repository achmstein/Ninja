namespace Ninja.Catalog.API.Model;

public enum PriceChangeKind
{
    /// <summary>The item's own price.</summary>
    Price = 0,
    /// <summary>Its offer: the offer price, or null while it has none.</summary>
    Offer = 1,
    /// <summary>What one of its options adds to the price.</summary>
    Option = 2,
}

/// <summary>
/// One change to what an item costs: what it was, what it became, when and
/// by whom. Written with the save that made the change, so a wrong price is
/// seen and put back.
/// </summary>
public class PriceChange
{
    public int Id { get; set; }

    public int CatalogItemId { get; set; }

    /// <summary>The option whose price moved; null for the item's own price and its offer.</summary>
    public int? OptionId { get; set; }

    public PriceChangeKind Kind { get; set; }

    /// <summary>Before the change. Null is "no offer".</summary>
    public decimal? Was { get; set; }

    /// <summary>After it. Null is "no offer".</summary>
    public decimal? Now { get; set; }

    public DateTime At { get; set; }

    public string? By { get; set; }
}
