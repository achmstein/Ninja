using System.ComponentModel;
using System.Security.Claims;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Ninja.Catalog.API;

/// <summary>
/// A menu saved in one go: the categories it adds, the items under them,
/// and each item's printed choices (sizes) as a required option group. What
/// the menu scan's review sheet sends, or a template; all or nothing, so a
/// failure never leaves half a menu behind and a retry never doubles it.
/// </summary>
public static class MenuImportApi
{
    public const int MaxCategories = 40;
    public const int MaxItems = 400;
    public const int MaxChoices = 8;
    public const int MaxNameLength = 120;
    public const int MaxDescriptionLength = 600;

    public static RouteGroupBuilder MapMenuImportApi(this RouteGroupBuilder api)
    {
        api.MapPost("/menu/import", ImportMenu)
            .WithName("ImportMenu")
            .WithSummary("Save a menu in one go")
            .WithDescription("Adds categories (or fills existing ones) with items, each with its choices (sizes and their prices) as a required option group, in one transaction: all of it is saved or none of it (Admin only).")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapGet("/menu/imports/last", GetLastImport)
            .WithName("GetLastMenuImport")
            .WithSummary("The most recent saved scan that can still be undone (Admin only)")
            .WithDescription("204 when there is none: nothing was scanned, it was undone, or none of its items are left on the menu.")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapPost("/menu/imports/{importId:guid}/undo", UndoImport)
            .WithName("UndoMenuImport")
            .WithSummary("Take back what a saved scan added (Admin only)")
            .WithDescription("Every item the scan added that is still on the menu moves to the Deleted list, where each can be restored; the categories it made are hidden once empty. Items already on the menu before the scan are untouched.")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        return api;
    }

    public static async Task<Results<Ok<MenuImportInfo>, NoContent>> GetLastImport(CatalogContext context, CancellationToken ct)
    {
        var recent = await context.MenuImports.AsNoTracking()
            .Where(i => i.UndoneAt == null)
            .OrderByDescending(i => i.At)
            .Take(5)
            .ToListAsync(ct);
        foreach (var import in recent)
        {
            var left = await context.CatalogItems.CountAsync(i => i.ImportId == import.Id, ct);
            if (left > 0)
                return TypedResults.Ok(new MenuImportInfo(import.Id, import.At, import.By, left));
        }
        return TypedResults.NoContent();
    }

    public static async Task<Results<Ok<MenuImportUndone>, NotFound>> UndoImport(
        Guid importId,
        CatalogContext context,
        ClaimsPrincipal user,
        CancellationToken ct)
    {
        var import = await context.MenuImports.FirstOrDefaultAsync(i => i.Id == importId, ct);
        if (import is null)
            return TypedResults.NotFound();

        var now = DateTime.UtcNow;
        var by = user.GetUserName() ?? user.GetUserId();
        var items = await context.CatalogItems.Where(i => i.ImportId == importId).ToListAsync(ct);
        foreach (var item in items)
        {
            item.DeletedAt = now;
            item.DeletedBy = by;
        }

        // A category the scan made goes with its items, unless something else was put in it since
        var taken = items.Select(i => i.Id).ToHashSet();
        var categories = await context.CatalogTypes.Where(c => c.ImportId == importId).ToListAsync(ct);
        var hidden = 0;
        foreach (var category in categories)
        {
            var others = await context.CatalogItems.AnyAsync(i => i.CatalogTypeId == category.Id && !taken.Contains(i.Id), ct);
            if (others) continue;
            category.DeletedAt = now;
            hidden++;
        }

        import.UndoneAt = now;
        await context.SaveChangesAsync(ct);
        return TypedResults.Ok(new MenuImportUndone(items.Count, hidden));
    }

    public static async Task<Results<Ok<MenuImportResult>, BadRequest<ProblemDetails>>> ImportMenu(
        MenuImportRequest request,
        CatalogContext context,
        ClaimsPrincipal user,
        CancellationToken ct)
    {
        if (Validate(request) is { } error)
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = error });

        var existing = await context.CatalogTypes.ToDictionaryAsync(c => c.Id, ct);
        var missing = request.Categories.Where(c => c.CatalogTypeId is { } id && !existing.ContainsKey(id)).Select(c => c.CatalogTypeId).FirstOrDefault();
        if (missing is not null)
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = $"Category {missing} does not exist." });

        // New categories and items go after what is there
        var nextCategoryOrder = existing.Count == 0 ? 0 : existing.Values.Max(c => c.DisplayOrder) + 1;
        var nextItemOrder = await context.CatalogItems
            .GroupBy(i => i.CatalogTypeId)
            .Select(g => new { g.Key, Next = g.Max(i => i.DisplayOrder) + 1 })
            .ToDictionaryAsync(x => x.Key, x => x.Next, ct);

        // What this scan adds carries its id, so the whole of it can be taken back
        var importId = Guid.NewGuid();
        var created = new List<CatalogItem>();
        var newCategories = 0;
        foreach (var section in request.Categories)
        {
            CatalogType category;
            if (section.CatalogTypeId is { } id)
            {
                category = existing[id];
            }
            else
            {
                category = new CatalogType(Clean(section.Name!)) { DisplayOrder = nextCategoryOrder++, ImportId = importId };
                context.CatalogTypes.Add(category);
                newCategories++;
            }

            var order = category.Id != 0 ? nextItemOrder.GetValueOrDefault(category.Id) : 0;
            foreach (var line in section.Items)
            {
                var item = new CatalogItem(Clean(line.Name), line.Description is null ? null : Clean(line.Description, MaxDescriptionLength))
                {
                    CatalogType = category,
                    Price = line.Price,
                    IsAvailable = true,
                    DisplayOrder = order++,
                    ImportId = importId,
                };

                if (line.Choice is { } choice)
                {
                    var options = choice.Options.OrderBy(o => o.Price).ToList();
                    item.Price = options[0].Price;
                    var group = new ItemCustomization(Clean(choice.Name)) { IsRequired = true, AllowMultiple = false, DisplayOrder = 0 };
                    foreach (var (option, n) in options.Select((o, n) => (o, n)))
                    {
                        group.Options.Add(new CustomizationOption(Clean(option.Name))
                        {
                            // The cheapest is the item's price and the default; the others cost the difference
                            PriceAdjustment = option.Price - item.Price,
                            IsDefault = n == 0,
                            DisplayOrder = n,
                        });
                    }
                    item.Customizations.Add(group);
                }

                context.CatalogItems.Add(item);
                created.Add(item);
            }
        }

        context.MenuImports.Add(new MenuImport
        {
            Id = importId,
            At = DateTime.UtcNow,
            By = user.GetUserName() ?? user.GetUserId(),
            ItemCount = created.Count,
        });
        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new MenuImportResult(newCategories, created.Select(i => i.Id).ToList(), importId));
    }

    /// <summary>What is wrong with the request, in plain words; null when it can be saved.</summary>
    internal static string? Validate(MenuImportRequest request)
    {
        var categories = request.Categories ?? [];
        if (categories.Count == 0)
            return "Nothing to save.";
        if (categories.Count > MaxCategories)
            return $"At most {MaxCategories} categories at a time.";
        if (categories.Sum(c => c.Items?.Count ?? 0) > MaxItems)
            return $"At most {MaxItems} items at a time.";

        foreach (var (category, c) in categories.Select((x, i) => (x, i + 1)))
        {
            if (category.CatalogTypeId is null && Unnamed(category.Name))
                return $"Category {c} needs a name, or an existing category.";
            if ((category.Items?.Count ?? 0) == 0)
                return $"Category {c} has no items.";

            foreach (var (item, n) in category.Items!.Select((x, i) => (x, i + 1)))
            {
                var where = $"Category {c}, item {n}";
                if (Unnamed(item.Name))
                    return $"{where}: a name is needed.";
                if (item.Price < 0)
                    return $"{where}: the price cannot be negative.";

                if (item.Choice is { } choice)
                {
                    if (Unnamed(choice.Name))
                        return $"{where}: the choice needs a name.";
                    var options = choice.Options ?? [];
                    if (options.Count is < 2 or > MaxChoices)
                        return $"{where}: a choice has 2 to {MaxChoices} options.";
                    if (options.Any(o => Unnamed(o.Name)))
                        return $"{where}: every option needs a name.";
                    if (options.Any(o => o.Price < 0))
                        return $"{where}: an option's price cannot be negative.";
                }
            }
        }

        return null;
    }

    private static bool Unnamed(LocalizedText? name) => name is null || name.IsEmpty;

    /// <summary>Each language capped; the type already trims and turns a blank side into null.</summary>
    private static LocalizedText Clean(LocalizedText text, int maxLength = MaxNameLength)
    {
        static string? Cap(string? value, int max) => value is { Length: var n } && n > max ? value[..max].TrimEnd() : value;
        return new LocalizedText(Cap(text.En, maxLength), Cap(text.Ar, maxLength));
    }
}

/// <param name="Categories">Where the items go, in the order to show them.</param>
public sealed record MenuImportRequest(IReadOnlyList<MenuImportCategory> Categories);

/// <param name="CatalogTypeId">An existing category the items join; null makes a new one named <paramref name="Name"/>.</param>
/// <param name="Name">The new category's name; ignored for an existing one.</param>
/// <param name="Items">The items, in the order to show them.</param>
public sealed record MenuImportCategory(
    [property: Description("An existing category the items join; null makes a new one")] int? CatalogTypeId,
    LocalizedText? Name,
    IReadOnlyList<MenuImportItem> Items);

/// <param name="Price">The item's price; with a choice, the cheapest option's price wins.</param>
/// <param name="Choice">Its sizes (or single/double…) with their full prices, saved as a required option group.</param>
public sealed record MenuImportItem(LocalizedText Name, LocalizedText? Description, decimal Price, MenuImportChoice? Choice = null);

public sealed record MenuImportChoice(LocalizedText Name, IReadOnlyList<MenuImportChoiceOption> Options);

/// <param name="Price">The full price with this option, not the difference.</param>
public sealed record MenuImportChoiceOption(LocalizedText Name, decimal Price);

/// <param name="CategoriesCreated">How many new categories were made.</param>
/// <param name="ItemIds">The new items' ids, in the order sent.</param>
/// <param name="ImportId">Names this scan: undoing it takes back what it added.</param>
public sealed record MenuImportResult(int CategoriesCreated, IReadOnlyList<int> ItemIds, Guid? ImportId = null);

/// <param name="ItemsLeft">How many of its items are still on the menu.</param>
public sealed record MenuImportInfo(Guid Id, DateTime At, string? By, int ItemsLeft);

public sealed record MenuImportUndone(int ItemsRemoved, int CategoriesRemoved);
