using Ninja.Catalog.API.Model;

namespace Ninja.Catalog.API.Dtos;

/// <summary>
/// Extension methods for mapping entities to DTOs
/// </summary>
public static class CatalogMappers
{
    private static readonly IReadOnlySet<int> NoOptionStockOuts = new HashSet<int>();

    public static CatalogItemDto ToDto(this CatalogItem item, string? baseUrl = null)
    {
        return new CatalogItemDto
        {
            Id = item.Id,
            Name = item.Name,
            Description = item.Description,
            Price = item.Price,
            PictureUri = string.IsNullOrEmpty(item.PictureFileName)
                ? null
                : $"{baseUrl}/api/catalog/items/{item.Id}/pic?v={Uri.EscapeDataString(item.PictureFileName)}",
            HasPreviousPicture = !string.IsNullOrEmpty(item.PreviousPictureFileName),
            CatalogTypeId = item.CatalogTypeId,
            CatalogTypeName = item.CatalogType?.Name ?? new LocalizedText(),
            IsAvailable = item.IsAvailable,
            IsOnOffer = item.IsOfferActive,
            OfferPrice = item.OfferPrice,
            EffectivePrice = item.EffectivePrice,
            OfferWeekdays = item.OfferWeekdays,
            OfferFrom = Clock(item.OfferFrom),
            OfferTo = Clock(item.OfferTo),
            IsPopular = item.IsPopular,
            PreparationTimeMinutes = item.PreparationTimeMinutes,
            DisplayOrder = item.DisplayOrder,
            Customizations = item.Customizations.OrderBy(c => c.DisplayOrder).Select(c => c.ToDto()).ToList(),
            PairedItemIds = PairedIds(item),
            Base = new CatalogItemBaseDto(item.Price, item.OfferPrice, item.IsOnOffer, item.IsAvailable, item.OfferWeekdays, Clock(item.OfferFrom), Clock(item.OfferTo))
        };
    }

    /// <summary>
    /// Maps a catalog item to DTO with branch-specific overrides applied.
    /// </summary>
    public static CatalogItemDto ToDto(this CatalogItem item, BranchItemOverride? branchOverride, IReadOnlySet<int> outOfStockOptionIds, string? baseUrl = null)
    {
        // A required group with nothing left to pick: the item cannot be sold, whatever its own switch says
        var nothingLeft = NothingLeftToChoose(item, outOfStockOptionIds);

        if (branchOverride == null)
        {
            var plain = item.ToDto(baseUrl);
            return plain with
            {
                IsAvailable = plain.IsAvailable && !nothingLeft,
                IsOutOfStock = plain.IsOutOfStock || nothingLeft,
                Customizations = item.Customizations.OrderBy(c => c.DisplayOrder).Select(c => c.ToDto(outOfStockOptionIds)).ToList()
            };
        }

        // A branch overrides the switch and the price; the window is the item's
        var (price, offerPrice, isOnOffer, effectivePrice) = item.PriceAt(branchOverride, TenantClock.Now);

        return new CatalogItemDto
        {
            Id = item.Id,
            Name = item.Name,
            Description = item.Description,
            Price = price,
            PictureUri = string.IsNullOrEmpty(item.PictureFileName)
                ? null
                : $"{baseUrl}/api/catalog/items/{item.Id}/pic?v={Uri.EscapeDataString(item.PictureFileName)}",
            HasPreviousPicture = !string.IsNullOrEmpty(item.PreviousPictureFileName),
            CatalogTypeId = item.CatalogTypeId,
            CatalogTypeName = item.CatalogType?.Name ?? new LocalizedText(),
            // A branch can only restrict: a global sold-out always wins, and a
            // stock-out is a restriction Inventory applies on top of the manual switch
            IsAvailable = item.IsAvailable && branchOverride.IsAvailable && !branchOverride.IsOutOfStock && !nothingLeft,
            IsOutOfStock = branchOverride.IsOutOfStock || nothingLeft,
            IsOnOffer = isOnOffer,
            OfferPrice = offerPrice,
            EffectivePrice = effectivePrice,
            OfferWeekdays = item.OfferWeekdays,
            OfferFrom = Clock(item.OfferFrom),
            OfferTo = Clock(item.OfferTo),
            IsPopular = item.IsPopular,
            PreparationTimeMinutes = item.PreparationTimeMinutes,
            DisplayOrder = item.DisplayOrder,
            Customizations = item.Customizations.OrderBy(c => c.DisplayOrder).Select(c => c.ToDto(outOfStockOptionIds)).ToList(),
            PairedItemIds = PairedIds(item),
            Base = new CatalogItemBaseDto(item.Price, item.OfferPrice, item.IsOnOffer, item.IsAvailable, item.OfferWeekdays, Clock(item.OfferFrom), Clock(item.OfferTo))
        };
    }

    /// <summary>
    /// Whether a group the customer must pick from has every option out of
    /// stock at the branch (every milkshake flavour gone): there is no way
    /// left to order the item, so the menu shows it as out.
    /// </summary>
    public static bool NothingLeftToChoose(CatalogItem item, IReadOnlySet<int> outOfStockOptionIds)
        => outOfStockOptionIds.Count > 0
            && item.Customizations.Any(c => c.IsRequired && c.Options.Count > 0 && c.Options.All(o => outOfStockOptionIds.Contains(o.Id)));

    private static List<int> PairedIds(CatalogItem item)
        => item.Pairings.OrderBy(p => p.DisplayOrder).Select(p => p.PairedItemId).ToList();

    private static string? Clock(TimeOnly? time) => time?.ToString("HH:mm");

    public static List<CatalogItemDto> ToDtoList(this IEnumerable<CatalogItem> items, string? baseUrl = null)
    {
        return items.Select(i => i.ToDto(baseUrl)).ToList();
    }

    /// <summary>
    /// Maps items to DTOs with branch-specific overrides applied.
    /// </summary>
    public static List<CatalogItemDto> ToDtoList(this IEnumerable<CatalogItem> items, Dictionary<int, BranchItemOverride> overrides, IReadOnlySet<int> outOfStockOptionIds, string? baseUrl = null)
    {
        return items.Select(i => i.ToDto(overrides.GetValueOrDefault(i.Id), outOfStockOptionIds, baseUrl)).ToList();
    }

    public static CatalogTypeDto ToDto(this CatalogType type)
    {
        return new CatalogTypeDto
        {
            Id = type.Id,
            Name = type.Name,
            DisplayOrder = type.DisplayOrder
        };
    }

    public static List<CatalogTypeDto> ToDtoList(this IEnumerable<CatalogType> types)
    {
        return types.Select(t => t.ToDto()).ToList();
    }

    public static ItemCustomizationDto ToDto(this ItemCustomization customization)
    {
        return customization.ToDto(NoOptionStockOuts);
    }

    /// <summary>
    /// Maps a customization with a branch's option stock-outs applied.
    /// </summary>
    public static ItemCustomizationDto ToDto(this ItemCustomization customization, IReadOnlySet<int> outOfStockOptionIds)
    {
        return new ItemCustomizationDto
        {
            Id = customization.Id,
            Name = customization.Name,
            IsRequired = customization.IsRequired,
            AllowMultiple = customization.AllowMultiple,
            DisplayOrder = customization.DisplayOrder,
            Options = customization.Options.Where(o => o.DeletedAt == null).OrderBy(o => o.DisplayOrder).Select(o => o.ToDto(outOfStockOptionIds)).ToList()
        };
    }

    public static List<ItemCustomizationDto> ToDtoList(this IEnumerable<ItemCustomization> customizations)
    {
        return customizations.Select(c => c.ToDto()).ToList();
    }

    /// <summary>
    /// Maps customizations with a branch's option stock-outs applied.
    /// </summary>
    public static List<ItemCustomizationDto> ToDtoList(this IEnumerable<ItemCustomization> customizations, IReadOnlySet<int> outOfStockOptionIds)
    {
        return customizations.Select(c => c.ToDto(outOfStockOptionIds)).ToList();
    }

    public static CustomizationOptionDto ToDto(this CustomizationOption option)
    {
        return option.ToDto(NoOptionStockOuts);
    }

    /// <summary>
    /// Maps an option, flagging it sold out when the branch's stock-outs name it.
    /// </summary>
    public static CustomizationOptionDto ToDto(this CustomizationOption option, IReadOnlySet<int> outOfStockOptionIds)
    {
        return new CustomizationOptionDto
        {
            Id = option.Id,
            Name = option.Name,
            PriceAdjustment = option.PriceAdjustment,
            IsDefault = option.IsDefault,
            DisplayOrder = option.DisplayOrder,
            IsOutOfStock = outOfStockOptionIds.Contains(option.Id)
        };
    }

    public static UserItemPreferenceDto ToDto(this UserItemPreference preference)
    {
        return new UserItemPreferenceDto
        {
            CatalogItemId = preference.CatalogItemId,
            LastUpdated = preference.LastUpdated,
            SelectedOptions = preference.SelectedOptions
                .Select(o => new UserPreferenceOptionDto
                {
                    CustomizationId = o.CustomizationId,
                    OptionId = o.OptionId
                })
                .ToList()
        };
    }

    public static List<UserItemPreferenceDto> ToDtoList(this IEnumerable<UserItemPreference> preferences)
    {
        return preferences.Select(p => p.ToDto()).ToList();
    }
}
