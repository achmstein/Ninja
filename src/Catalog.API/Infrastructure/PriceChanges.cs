using Microsoft.EntityFrameworkCore.Infrastructure;

namespace Ninja.Catalog.API.Infrastructure;

/// <summary>
/// Writes a <see cref="PriceChange"/> for every price a save is about to
/// move: an item's price, its offer, an option's extra. Read off the change
/// tracker inside the save, so no screen, import or tool can change a price
/// without leaving what it was.
/// </summary>
public static class PriceChanges
{
    public static void Capture(CatalogContext context)
    {
        var entries = context.ChangeTracker.Entries()
            .Where(e => e.State == EntityState.Modified && e.Entity is CatalogItem or CustomizationOption)
            .ToList();
        if (entries.Count == 0)
            return;

        var now = DateTime.UtcNow;
        string? by = null;
        try
        {
            var user = context.GetService<IHttpContextAccessor>()?.HttpContext?.User;
            by = user?.GetUserName() ?? user?.GetUserId();
        }
        catch (InvalidOperationException)
        {
            // Outside a request (a seed, a background job): nobody to name
        }

        foreach (var entry in entries)
        {
            if (entry.Entity is CatalogItem item)
            {
                var price = entry.Property(nameof(CatalogItem.Price));
                if (price.IsModified && (decimal)price.OriginalValue! != item.Price)
                    Add(context, item.Id, null, PriceChangeKind.Price, (decimal)price.OriginalValue!, item.Price, now, by);

                var wasOffer = (bool)entry.Property(nameof(CatalogItem.IsOnOffer)).OriginalValue!
                    ? (decimal?)entry.Property(nameof(CatalogItem.OfferPrice)).OriginalValue
                    : null;
                var nowOffer = item.IsOnOffer ? item.OfferPrice : null;
                if (wasOffer != nowOffer)
                    Add(context, item.Id, null, PriceChangeKind.Offer, wasOffer, nowOffer, now, by);
            }
            else if (entry.Entity is CustomizationOption option)
            {
                var extra = entry.Property(nameof(CustomizationOption.PriceAdjustment));
                if (!extra.IsModified || (decimal)extra.OriginalValue! == option.PriceAdjustment)
                    continue;
                var itemId = option.ItemCustomization?.CatalogItemId
                    ?? context.ItemCustomizations.IgnoreQueryFilters()
                        .Where(c => c.Id == option.ItemCustomizationId)
                        .Select(c => (int?)c.CatalogItemId)
                        .FirstOrDefault();
                if (itemId is { } id)
                    Add(context, id, option.Id, PriceChangeKind.Option, (decimal)extra.OriginalValue!, option.PriceAdjustment, now, by);
            }
        }
    }

    private static void Add(CatalogContext context, int itemId, int? optionId, PriceChangeKind kind, decimal? was, decimal? now, DateTime at, string? by)
        => context.PriceChanges.Add(new PriceChange
        {
            CatalogItemId = itemId,
            OptionId = optionId,
            Kind = kind,
            Was = was,
            Now = now,
            At = at,
            By = by,
        });
}
