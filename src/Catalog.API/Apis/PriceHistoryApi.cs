using System.ComponentModel;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Ninja.Catalog.API;

/// <summary>
/// What an item's prices were: every change to its price, its offer and its
/// options' extras, newest first, and putting one back.
/// </summary>
public static class PriceHistoryApi
{
    public static RouteGroupBuilder MapPriceHistoryApi(this RouteGroupBuilder api)
    {
        api.MapGet("/items/{id:int}/price-changes", GetPriceChanges)
            .WithName("GetPriceChanges")
            .WithSummary("An item's recent price changes, newest first (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapPost("/items/{id:int}/price-changes/{changeId:int}/revert", RevertPriceChange)
            .WithName("RevertPriceChange")
            .WithSummary("Put a price back to what it was before a change (Admin only)")
            .WithDescription("Sets the item's price, its offer, or the option's extra back to the change's 'was'. Itself recorded as a change, so it can be taken back the same way.")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        return api;
    }

    public static async Task<Ok<List<PriceChangeDto>>> GetPriceChanges(
        CatalogContext context,
        [Description("The menu item id")] int id,
        [Description("How many, newest first; 100 at most")] int take = 10)
    {
        var changes = await context.PriceChanges.AsNoTracking()
            .Where(c => c.CatalogItemId == id)
            .OrderByDescending(c => c.At).ThenByDescending(c => c.Id)
            .Take(Math.Clamp(take, 1, 100))
            .ToListAsync();

        var optionIds = changes.Where(c => c.OptionId != null).Select(c => c.OptionId!.Value).Distinct().ToList();
        var options = optionIds.Count == 0
            ? []
            : await context.CustomizationOptions.IgnoreQueryFilters().AsNoTracking()
                .Where(o => optionIds.Contains(o.Id))
                .ToDictionaryAsync(o => o.Id, o => o.Name);

        return TypedResults.Ok(changes.Select(c => new PriceChangeDto(
            c.Id,
            c.Kind.ToString(),
            c.OptionId,
            c.OptionId is { } optionId && options.TryGetValue(optionId, out var name) ? name : null,
            c.Was,
            c.Now,
            c.At,
            c.By)).ToList());
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict, "application/problem+json")]
    public static async Task<Results<NoContent, NotFound, Conflict<ProblemDetails>>> RevertPriceChange(
        CatalogContext context,
        [Description("The menu item id")] int id,
        [Description("The change to take back")] int changeId)
    {
        var change = await context.PriceChanges.AsNoTracking().FirstOrDefaultAsync(c => c.Id == changeId && c.CatalogItemId == id);
        var item = await context.CatalogItems.FirstOrDefaultAsync(i => i.Id == id);
        if (change is null || item is null)
            return TypedResults.NotFound();

        switch (change.Kind)
        {
            case PriceChangeKind.Price:
                item.Price = change.Was ?? item.Price;
                // An offer must stay below the price it is an offer on
                if (item.IsOnOffer && item.OfferPrice >= item.Price)
                    return TypedResults.Conflict<ProblemDetails>(new() { Detail = "The offer price would no longer be below the price. Change or end the offer first." });
                break;
            case PriceChangeKind.Offer:
                if (change.Was is { } offer && offer >= item.Price)
                    return TypedResults.Conflict<ProblemDetails>(new() { Detail = "That offer price is not below today's price." });
                item.IsOnOffer = change.Was is not null;
                item.OfferPrice = change.Was;
                break;
            case PriceChangeKind.Option:
                var option = await context.CustomizationOptions.FirstOrDefaultAsync(o => o.Id == change.OptionId);
                if (option is null)
                    return TypedResults.Conflict<ProblemDetails>(new() { Detail = "That option is no longer on the item." });
                option.PriceAdjustment = change.Was ?? 0;
                break;
        }

        await context.SaveChangesAsync();
        return TypedResults.NoContent();
    }
}

/// <param name="Kind">"Price", "Offer" or "Option".</param>
/// <param name="Was">Before the change; null is "no offer".</param>
/// <param name="Now">After it; null is "no offer".</param>
public sealed record PriceChangeDto(int Id, string Kind, int? OptionId, LocalizedText? OptionName, decimal? Was, decimal? Now, DateTime At, string? By);
