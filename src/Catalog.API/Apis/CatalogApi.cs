using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Ninja.Catalog.API.Dtos;
using Ninja.Catalog.API.Application;
using Ninja.Catalog.API.Model;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Ninja.Catalog.API;

public static class CatalogApi
{
    public static IEndpointRouteBuilder MapCatalogApi(this IEndpointRouteBuilder app)
    {
        var vApi = app.NewVersionedApi("Catalog");
        var api = vApi.MapGroup("api/catalog").HasApiVersion(1, 0);

        api.MapCatalogAssistApi();
        api.MapPromoApi();
        api.MapPromotionApi();
        api.MapMenuImportApi();
        api.MapPriceHistoryApi();
        api.MapComposeItemApi();
        api.MapPriceCheckApi();

        // Menu Items endpoints
        api.MapGet("/items", GetAllItems)
            .WithName("ListItems")
            .WithSummary("List menu items")
            .WithDescription("Get a paginated list of menu items")
            .WithTags("Items");

        api.MapGet("/items/by", GetItemsByIds)
            .WithName("BatchGetItems")
            .WithSummary("Batch get menu items")
            .WithDescription("Get multiple items by IDs")
            .WithTags("Items");

        api.MapGet("/items/{id:int}", GetItemById)
            .WithName("GetItem")
            .WithSummary("Get menu item")
            .WithDescription("Get a menu item by ID")
            .WithTags("Items");

        api.MapGet("/items/by/{name:minlength(1)}", GetItemsByName)
            .WithName("GetItemsByName")
            .WithSummary("Search menu items by name")
            .WithDescription("Get a paginated list of menu items matching the name")
            .WithTags("Items");

        api.MapGet("/items/{id:int}/pic", GetItemPictureById)
            .WithName("GetItemPicture")
            .WithSummary("Get menu item picture")
            .WithDescription("Get the picture for a menu item; with w (160, 320, 640 or 1280) a copy that wide, for lists and cards")
            .WithTags("Items");

        api.MapGet("/items/type/{typeId}", GetItemsByType)
            .WithName("GetItemsByType")
            .WithSummary("Get menu items by category")
            .WithDescription("Get menu items of the specified category")
            .WithTags("Categories");

        api.MapGet("/items/available", GetAvailableItems)
            .WithName("GetAvailableItems")
            .WithSummary("Get available menu items")
            .WithDescription("Get only available menu items")
            .WithTags("Items");

        // Categories endpoints
        api.MapGet("/categories", GetCategories)
            .WithName("ListCategories")
            .WithSummary("List menu categories")
            .WithDescription("Get a list of menu categories (Drinks, Food, Snacks, Desserts)")
            .WithTags("Categories");

        api.MapPut("/categories/reorder", ReorderCategories)
            .WithName("ReorderCategories")
            .WithSummary("Reorder categories")
            .WithDescription("Batch update category display order (Admin only)")
            .WithTags("Categories")
            .RequireAuthorization("Admin");

        api.MapGet("/categories/{id:int}", GetCategoryById)
            .WithName("GetCategory")
            .WithSummary("Get menu category")
            .WithDescription("Get a menu category by ID")
            .WithTags("Categories");

        api.MapPost("/categories", CreateCategory)
            .WithName("CreateCategory")
            .WithSummary("Create a menu category")
            .WithDescription("Create a new menu category (Admin only)")
            .WithTags("Categories")
            .RequireAuthorization("Admin");

        api.MapPut("/categories/{id:int}", UpdateCategory)
            .WithName("UpdateCategory")
            .WithSummary("Update a menu category")
            .WithDescription("Update an existing menu category (Admin only)")
            .WithTags("Categories")
            .RequireAuthorization("Admin");

        api.MapDelete("/categories/{id:int}", DeleteCategory)
            .WithName("DeleteCategory")
            .WithSummary("Delete menu category")
            .WithDescription("Delete the specified menu category (Admin only)")
            .WithTags("Categories")
            .RequireAuthorization("Admin");

        api.MapPut("/items/reorder", ReorderItems)
            .WithName("ReorderItems")
            .WithSummary("Reorder menu items")
            .WithDescription("Batch update menu item display order (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        // CRUD endpoints
        api.MapPost("/items", CreateItem)
            .WithName("CreateItem")
            .WithSummary("Create a menu item")
            .WithDescription("Create a new menu item (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapPut("/items/{id:int}", UpdateItem)
            .WithName("UpdateItem")
            .WithSummary("Update a menu item")
            .WithDescription("Update an existing menu item (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapDelete("/items/{id:int}", DeleteItemById)
            .WithName("DeleteItem")
            .WithSummary("Delete menu item")
            .WithDescription("Moves the menu item to the Deleted list (Admin only): it leaves the menu and every list, and keeps its options, pairings and history until it is restored or removed for good")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapGet("/items/deleted", GetDeletedItems)
            .WithName("GetDeletedItems")
            .WithSummary("The Deleted list: menu items deleted and not yet removed for good (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapPost("/items/{id:int}/restore", RestoreItem)
            .WithName("RestoreItem")
            .WithSummary("Put a deleted menu item back on the menu, as it was (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapDelete("/items/{id:int}/permanent", PurgeItem)
            .WithName("PurgeItem")
            .WithSummary("Remove a menu item from the Deleted list for good (Admin only)")
            .WithDescription("Only an item already in the Deleted list. Its options, pairings and favourites go with it; this cannot be undone.")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapPatch("/items/{id:int}/availability", ToggleItemAvailability)
            .WithName("ToggleItemAvailability")
            .WithSummary("Toggle item availability")
            .WithDescription("Toggle the availability of a menu item for the branch in X-Branch-Id (Pos). Without the header, Admins toggle the global flag")
            .WithTags("Items")
            .RequireAuthorization("Pos");

        api.MapPatch("/items/{id:int}/offer", SetItemOffer)
            .WithName("SetItemOffer")
            .WithSummary("Set or clear item offer")
            .WithDescription("Set or clear the offer price for a menu item (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        // Customization endpoints
        api.MapGet("/items/{id:int}/customizations", GetItemCustomizations)
            .WithName("GetItemCustomizations")
            .WithSummary("Get item customizations")
            .WithDescription("Get all customization options for a menu item")
            .WithTags("Customizations");

        // Pairings ("goes well with")
        api.MapGet("/items/{id:int}/pairings", GetItemPairings)
            .WithName("GetItemPairings")
            .WithSummary("Get item pairings")
            .WithDescription("The items suggested alongside a menu item, in order (Admin only)")
            .WithTags("Pairings")
            .RequireAuthorization("Admin");

        api.MapPut("/items/{id:int}/pairings", SetItemPairings)
            .WithName("SetItemPairings")
            .WithSummary("Set item pairings")
            .WithDescription($"Replace the items suggested alongside a menu item with these, in this order: at most {CatalogItemPairing.MaxPerItem}, other items of the menu, each once (Admin only)")
            .WithTags("Pairings")
            .RequireAuthorization("Admin");

        // Upload item picture
        api.MapPost("/items/{id:int}/pic", UploadItemPicture)
            .WithName("UploadItemPicture")
            .WithSummary("Upload item picture")
            .WithDescription("Upload a picture for a menu item (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin")
            .DisableAntiforgery();

        api.MapDelete("/items/{id:int}/pic", DeleteItemPicture)
            .WithName("DeleteItemPicture")
            .WithSummary("Delete item picture")
            .WithDescription("Delete the picture for a menu item (Admin only)")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        api.MapPost("/items/{id:int}/pic/previous", RestorePreviousItemPicture)
            .WithName("RestorePreviousItemPicture")
            .WithSummary("Bring back the photo the current one replaced (Admin only)")
            .WithDescription("Replacing or removing a menu photo keeps the one before it. This puts it back; the two change places, so calling it again undoes it.")
            .WithTags("Items")
            .RequireAuthorization("Admin");

        // Customization CRUD
        api.MapPost("/items/{id:int}/customizations", CreateCustomization)
            .WithName("CreateCustomization")
            .WithSummary("Create customization group")
            .WithDescription("Create a new customization group for a menu item (Admin only)")
            .WithTags("Customizations")
            .RequireAuthorization("Admin");

        api.MapPut("/items/{id:int}/customizations/{customizationId:int}", UpdateCustomization)
            .WithName("UpdateCustomization")
            .WithSummary("Update customization group")
            .WithDescription("Update a customization group (Admin only)")
            .WithTags("Customizations")
            .RequireAuthorization("Admin");

        api.MapDelete("/items/{id:int}/customizations/{customizationId:int}", DeleteCustomization)
            .WithName("DeleteCustomization")
            .WithSummary("Delete customization group")
            .WithDescription("Delete a customization group (Admin only)")
            .WithTags("Customizations")
            .RequireAuthorization("Admin");

        api.MapGet("/items/{id:int}/customizations/deleted", GetDeletedCustomizations)
            .WithName("GetDeletedCustomizations")
            .WithSummary("The choices removed from an item, newest first, with the options they had (Admin only)")
            .WithTags("Customizations")
            .RequireAuthorization("Admin");

        api.MapPost("/items/{id:int}/customizations/{customizationId:int}/restore", RestoreCustomization)
            .WithName("RestoreCustomization")
            .WithSummary("Put a removed choice back on its item, with its options (Admin only)")
            .WithTags("Customizations")
            .RequireAuthorization("Admin");

        // User preferences endpoints
        api.MapGet("/preferences/{catalogItemId:int}", GetUserPreference)
            .WithName("GetUserPreference")
            .WithSummary("Get user's saved preferences for a menu item")
            .WithDescription("Get the user's saved customization preferences for a specific menu item")
            .WithTags("Preferences")
            .RequireAuthorization();

        api.MapGet("/preferences/{catalogItemId:int}/for/{userId}", GetUserPreferenceForCustomer)
            .WithName("GetUserPreferenceForCustomer")
            .WithSummary("Get a specific customer's saved preferences for a menu item")
            .WithDescription("Staff-only: read a given customer's saved customization preferences for a menu item, so the till can pre-fill the customize dialog when that customer is attached to the sale.")
            .WithTags("Preferences")
            .RequireAuthorization("Pos");

        api.MapGet("/preferences", GetUserPreferences)
            .WithName("GetUserPreferences")
            .WithSummary("Get all user preferences")
            .WithDescription("Get all saved customization preferences for the current user")
            .WithTags("Preferences")
            .RequireAuthorization();

        api.MapPost("/preferences/batch", GetUserPreferencesForItems)
            .WithName("GetUserPreferencesForItems")
            .WithSummary("Get preferences for multiple items")
            .WithDescription("Get the user's saved preferences for a list of catalog item IDs")
            .WithTags("Preferences")
            .RequireAuthorization();

        api.MapPost("/preferences", SaveUserPreferences)
            .WithName("SaveUserPreferences")
            .WithSummary("Save user preferences")
            .WithDescription("Save the user's customization preferences for multiple items (called after successful order)")
            .WithTags("Preferences")
            .RequireAuthorization();

        api.MapPost("/customers/{userId}/preferences", SaveUserPreferencesForCustomer)
            .WithName("SaveUserPreferencesForCustomer")
            .WithSummary("Save a specific customer's preferences")
            .WithDescription("Staff-only: record a given customer's customization choices after a POS order, so they pre-fill next time.")
            .WithTags("Preferences")
            .RequireAuthorization("Pos");

        // Favorites endpoints
        api.MapGet("/favorites", GetUserFavorites)
            .WithName("GetUserFavorites")
            .WithSummary("Get user's favorite items")
            .WithDescription("Get the list of catalog item IDs that the user has favorited")
            .WithTags("Favorites")
            .RequireAuthorization();

        api.MapPost("/favorites/{catalogItemId:int}", AddFavorite)
            .WithName("AddFavorite")
            .WithSummary("Add item to favorites")
            .WithDescription("Add a catalog item to the user's favorites")
            .WithTags("Favorites")
            .RequireAuthorization();

        api.MapDelete("/favorites/{catalogItemId:int}", RemoveFavorite)
            .WithName("RemoveFavorite")
            .WithSummary("Remove item from favorites")
            .WithDescription("Remove a catalog item from the user's favorites")
            .WithTags("Favorites")
            .RequireAuthorization();

        // "Usuals" — a customer's most-frequently-ordered items
        api.MapGet("/top-items", GetMyTopItems)
            .WithName("GetMyTopItems")
            .WithSummary("Get my most-ordered items")
            .WithDescription("The current user's most-frequently-ordered catalog item IDs, ranked, for the customer menu's 'your usuals' section.")
            .WithTags("Preferences")
            .RequireAuthorization();

        api.MapGet("/customers/{userId}/top-items", GetCustomerTopItems)
            .WithName("GetCustomerTopItems")
            .WithSummary("Get a customer's most-ordered items")
            .WithDescription("Staff-only: a given customer's most-frequently-ordered catalog item IDs, ranked, for the till's usuals quick-pick.")
            .WithTags("Preferences")
            .RequireAuthorization("Pos");

        // Branch override endpoints (Admin)
        api.MapPut("/branches/{branchId:int}/items/{itemId:int}/override", SetBranchItemOverride)
            .WithName("SetBranchItemOverride")
            .WithSummary("Set per-branch item override")
            .WithDescription("Set availability/price override for an item at a specific branch (Admin only)")
            .WithTags("Branch Overrides")
            .RequireAuthorization("Admin");

        api.MapDelete("/branches/{branchId:int}/items/{itemId:int}/override", RemoveBranchItemOverride)
            .WithName("RemoveBranchItemOverride")
            .WithSummary("Remove per-branch item override")
            .WithDescription("Remove override so item uses global values at this branch (Admin only)")
            .WithTags("Branch Overrides")
            .RequireAuthorization("Admin");

        api.MapGet("/branches/{branchId:int}/overrides", GetBranchOverridesForBranch)
            .WithName("GetBranchOverrides")
            .WithSummary("Get all overrides for a branch")
            .WithDescription("Get all item overrides for a specific branch (Admin only)")
            .WithTags("Branch Overrides")
            .RequireAuthorization("Admin");

        return app;
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Ok<List<CatalogItemDto>>> GetAllItems(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("Filter by category")] int? categoryId = null)
    {
        var baseUrl = GetBaseUrl(httpContext);
        var branchId = httpContext.GetRequiredBranchId();

        var query = services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .Include(c => c.Pairings)
            .AsSplitQuery()
            .AsQueryable();

        if (categoryId.HasValue)
        {
            query = query.Where(c => c.CatalogTypeId == categoryId.Value);
        }

        var items = await query
            .OrderBy(c => c.CatalogType!.DisplayOrder)
            .ThenBy(c => c.DisplayOrder)
            .ToListAsync();

        var overrides = await GetBranchOverrides(services.Context, branchId, items.Select(i => i.Id));
        var optionStockOuts = await GetBranchOptionStockOuts(services.Context, branchId);
        return TypedResults.Ok(items.ToDtoList(overrides, optionStockOuts, baseUrl));
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Ok<List<CatalogItemDto>>> GetAvailableItems(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("Filter by category")] int? categoryId = null)
    {
        var baseUrl = GetBaseUrl(httpContext);
        var branchId = httpContext.GetRequiredBranchId();

        var query = services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .Include(c => c.Pairings)
            .AsSplitQuery()
            .Where(c => c.IsAvailable);

        if (categoryId.HasValue)
        {
            query = query.Where(c => c.CatalogTypeId == categoryId.Value);
        }

        var items = await query
            .OrderBy(c => c.CatalogType!.DisplayOrder)
            .ThenBy(c => c.DisplayOrder)
            .ToListAsync();

        var overrides = await GetBranchOverrides(services.Context, branchId, items.Select(i => i.Id));
        var optionStockOuts = await GetBranchOptionStockOuts(services.Context, branchId);
        var dtos = items.ToDtoList(overrides, optionStockOuts, baseUrl);
        // Filter by branch-level availability
        return TypedResults.Ok(dtos.Where(d => d.IsAvailable).ToList());
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Ok<List<CatalogItemDto>>> GetItemsByIds(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("List of ids for menu items to return")] int[] ids)
    {
        var baseUrl = GetBaseUrl(httpContext);
        var items = await services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .Where(item => ids.Contains(item.Id))
            .ToListAsync();
        return TypedResults.Ok(items.ToDtoList(baseUrl));
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Results<Ok<CatalogItemDto>, NotFound, BadRequest<ProblemDetails>>> GetItemById(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("The menu item id")] int id)
    {
        if (id <= 0)
        {
            return TypedResults.BadRequest<ProblemDetails>(new()
            {
                Detail = "Id is not valid"
            });
        }

        var baseUrl = GetBaseUrl(httpContext);
        var item = await services.Context.CatalogItems
            .Include(ci => ci.CatalogType)
            .Include(ci => ci.Customizations)
                .ThenInclude(c => c.Options)
            .SingleOrDefaultAsync(ci => ci.Id == id);

        if (item == null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(item.ToDto(baseUrl));
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Ok<PaginatedItemsDto<CatalogItemDto>>> GetItemsByName(
        [AsParameters] PaginationRequest paginationRequest,
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("The name to search for")] string name)
    {
        var pageSize = paginationRequest.PageSize;
        var pageIndex = paginationRequest.PageIndex;
        var baseUrl = GetBaseUrl(httpContext);

        var query = services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .Where(c => (c.Name.En != null && c.Name.En.ToLower().Contains(name.ToLower())) || (c.Name.Ar != null && c.Name.Ar.Contains(name)));

        var totalItems = await query.LongCountAsync();

        var itemsOnPage = await query
            .OrderBy(c => c.DisplayOrder)
            .Skip(pageSize * pageIndex)
            .Take(pageSize)
            .ToListAsync();

        var dtos = itemsOnPage.ToDtoList(baseUrl);
        return TypedResults.Ok(new PaginatedItemsDto<CatalogItemDto>(pageIndex, pageSize, totalItems, dtos));
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Ok<PaginatedItemsDto<CatalogItemDto>>> GetItemsByType(
        [AsParameters] PaginationRequest paginationRequest,
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("The category id")] int typeId)
    {
        var pageSize = paginationRequest.PageSize;
        var pageIndex = paginationRequest.PageIndex;
        var baseUrl = GetBaseUrl(httpContext);

        var query = services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .Where(c => c.CatalogTypeId == typeId);

        var totalItems = await query.LongCountAsync();

        var itemsOnPage = await query
            .OrderBy(c => c.DisplayOrder)
            .Skip(pageSize * pageIndex)
            .Take(pageSize)
            .ToListAsync();

        var dtos = itemsOnPage.ToDtoList(baseUrl);
        return TypedResults.Ok(new PaginatedItemsDto<CatalogItemDto>(pageIndex, pageSize, totalItems, dtos));
    }

    [ProducesResponseType<byte[]>(StatusCodes.Status200OK, "application/octet-stream",
        ["image/png", "image/gif", "image/jpeg", "image/bmp", "image/tiff",
          "image/wmf", "image/jp2", "image/svg+xml", "image/webp"])]
    public static async Task<Results<PhysicalFileHttpResult, NotFound>> GetItemPictureById(
        CatalogContext context,
        IWebHostEnvironment environment,
        HttpContext http,
        [Description("The menu item id")] int id,
        [Description("A narrower copy: 160, 320, 640 or 1280 px wide")] int? w = null,
        [Description("The picture's version, as its pictureUri carries it; the current one makes the answer immutable")] string? v = null)
    {
        var item = await context.CatalogItems.FindAsync(id);

        if (item is null || item.PictureFileName is null)
        {
            return TypedResults.NotFound();
        }

        var path = GetFullPath(environment.ContentRootPath, item.PictureFileName);
        // The row can outlive its file (a container replaced without its volume): no picture, not a 500
        if (!File.Exists(path))
        {
            return TypedResults.NotFound();
        }

        if (w is { } width && ItemPictures.Widths.Contains(width))
            path = ItemPictures.SizedPath(PicsRoot(environment.ContentRootPath), path, width);

        string imageFileExtension = Path.GetExtension(path) ?? string.Empty;
        string mimetype = GetImageMimeTypeFromImageFileExtension(imageFileExtension);
        DateTime lastModified = File.GetLastWriteTimeUtc(path);

        // A new picture is a new file name and so a new v: an address with the
        // current v never changes, and a phone keeps it for good. Without it,
        // ask again each time (a 304 when nothing changed)
        http.Response.Headers.CacheControl = v == item.PictureFileName
            ? "public, max-age=31536000, immutable"
            : "public, no-cache";
        var etag = new Microsoft.Net.Http.Headers.EntityTagHeaderValue($"\"{Path.GetFileNameWithoutExtension(item.PictureFileName)}-{w ?? 0}\"");

        return TypedResults.PhysicalFile(path, mimetype, lastModified: lastModified, entityTag: etag);
    }

    public static async Task<Ok<List<CatalogTypeDto>>> GetCategories(CatalogContext context)
    {
        var categories = await context.CatalogTypes.OrderBy(x => x.DisplayOrder).ToListAsync();
        return TypedResults.Ok(categories.ToDtoList());
    }

    public static async Task<Results<Ok<CatalogTypeDto>, NotFound>> GetCategoryById(
        CatalogContext context,
        [Description("The category id")] int id)
    {
        var category = await context.CatalogTypes.FindAsync(id);

        if (category is null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(category.ToDto());
    }

    /// <summary>Every name on the menu is written in at least one of the business's languages.</summary>
    private static bool Unnamed(LocalizedText? name) => name is null || name.IsEmpty;

    private static BadRequest<ProblemDetails> NameRequired(string what) =>
        TypedResults.BadRequest<ProblemDetails>(new() { Detail = $"{what} needs a name." });

    public static async Task<Results<Created<CatalogTypeDto>, BadRequest<ProblemDetails>>> CreateCategory(
        CatalogContext context,
        CatalogType category)
    {
        if (Unnamed(category.Name))
            return NameRequired("A category");

        var newCategory = new CatalogType(category.Name) { DisplayOrder = category.DisplayOrder };
        context.CatalogTypes.Add(newCategory);
        await context.SaveChangesAsync();

        return TypedResults.Created($"/api/catalog/categories/{newCategory.Id}", newCategory.ToDto());
    }

    public static async Task<Results<Ok<CatalogTypeDto>, NotFound, BadRequest<ProblemDetails>>> UpdateCategory(
        CatalogContext context,
        [Description("The category id")] int id,
        CatalogType categoryToUpdate)
    {
        if (Unnamed(categoryToUpdate.Name))
            return NameRequired("A category");

        var category = await context.CatalogTypes.FindAsync(id);

        if (category is null)
        {
            return TypedResults.NotFound();
        }

        category.Name = categoryToUpdate.Name;
        category.DisplayOrder = categoryToUpdate.DisplayOrder;
        await context.SaveChangesAsync();

        return TypedResults.Ok(category.ToDto());
    }

    public static async Task<Results<NoContent, NotFound, Conflict<ProblemDetails>>> DeleteCategory(
        CatalogContext context,
        [Description("The category id")] int id)
    {
        var category = await context.CatalogTypes.FindAsync(id);

        if (category is null)
        {
            return TypedResults.NotFound();
        }

        // Check if any items use this category
        var hasItems = await context.CatalogItems.AnyAsync(i => i.CatalogTypeId == id);
        if (hasItems)
        {
            return TypedResults.Conflict<ProblemDetails>(new()
            {
                Detail = "Cannot delete category that has menu items. Move or delete the items first."
            });
        }

        // Items in the Deleted list still belong to it, and would have nowhere to come back to
        var hasDeletedItems = await context.CatalogItems.IgnoreQueryFilters().AnyAsync(i => i.CatalogTypeId == id);
        if (hasDeletedItems)
        {
            return TypedResults.Conflict<ProblemDetails>(new()
            {
                Detail = "This category still has items in the Deleted list. Restore them or remove them for good first."
            });
        }

        context.CatalogTypes.Remove(category);
        await context.SaveChangesAsync();

        return TypedResults.NoContent();
    }

    public static async Task<Ok> ReorderCategories(
        CatalogContext context,
        [FromBody] ReorderRequest request)
    {
        var ids = request.Items.Select(i => i.Id).ToList();
        var categories = await context.CatalogTypes
            .Where(c => ids.Contains(c.Id))
            .ToListAsync();

        foreach (var item in request.Items)
        {
            var category = categories.FirstOrDefault(c => c.Id == item.Id);
            if (category != null)
            {
                category.DisplayOrder = item.DisplayOrder;
            }
        }

        await context.SaveChangesAsync();
        return TypedResults.Ok();
    }

    public static async Task<Ok> ReorderItems(
        CatalogContext context,
        [FromBody] ReorderRequest request)
    {
        var ids = request.Items.Select(i => i.Id).ToList();
        var items = await context.CatalogItems
            .Where(c => ids.Contains(c.Id))
            .ToListAsync();

        foreach (var item in request.Items)
        {
            var catalogItem = items.FirstOrDefault(c => c.Id == item.Id);
            if (catalogItem != null)
            {
                catalogItem.DisplayOrder = item.DisplayOrder;
            }
        }

        await context.SaveChangesAsync();
        return TypedResults.Ok();
    }

    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    public static async Task<Results<Created<CatalogItemDto>, BadRequest<ProblemDetails>>> CreateItem(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        CatalogItem product)
    {
        if (Unnamed(product.Name))
            return NameRequired("A menu item");

        var item = new CatalogItem(product.Name, product.Description)
        {
            CatalogTypeId = product.CatalogTypeId,
            PictureFileName = product.PictureFileName,
            Price = product.Price,
            IsAvailable = product.IsAvailable,
            IsOnOffer = product.IsOnOffer,
            OfferPrice = product.OfferPrice,
            IsPopular = product.IsPopular,
            PreparationTimeMinutes = product.PreparationTimeMinutes,
            DisplayOrder = product.DisplayOrder
        };

        services.Context.CatalogItems.Add(item);
        await services.Context.SaveChangesAsync();

        // Return the created item, as the category, customization and bundle
        // endpoints do. Callers need its id to follow up - uploading the
        // item's picture, for one - and a bodyless 201 left them nothing.
        return TypedResults.Created(
            $"/api/catalog/items/{item.Id}",
            item.ToDto(GetBaseUrl(httpContext)));
    }

    public static async Task<Results<Ok, NotFound<ProblemDetails>, BadRequest<ProblemDetails>>> UpdateItem(
        [Description("The id of the menu item to update")] int id,
        [AsParameters] CatalogServices services,
        UpdateCatalogItemRequest productToUpdate)
    {
        if (Unnamed(productToUpdate.Name))
            return NameRequired("A menu item");

        var catalogItem = await services.Context.CatalogItems.SingleOrDefaultAsync(i => i.Id == id);

        if (catalogItem == null)
        {
            return TypedResults.NotFound<ProblemDetails>(new()
            {
                Detail = $"Item with id {id} not found."
            });
        }

        // Update properties (PictureFileName is managed separately via the upload endpoint)
        catalogItem.Name = productToUpdate.Name;
        catalogItem.Description = productToUpdate.Description ?? new LocalizedText();
        catalogItem.Price = productToUpdate.Price;
        catalogItem.CatalogTypeId = productToUpdate.CatalogTypeId;
        catalogItem.IsAvailable = productToUpdate.IsAvailable;
        catalogItem.IsOnOffer = productToUpdate.IsOnOffer;
        catalogItem.OfferPrice = productToUpdate.OfferPrice;
        // The offer's window: every day and all day unless both hours parse
        catalogItem.OfferWeekdays = productToUpdate.OfferWeekdays is > 0 ? productToUpdate.OfferWeekdays : null;
        TryParseWindow(productToUpdate.OfferFrom, productToUpdate.OfferTo, out var offerFrom, out var offerTo);
        catalogItem.OfferFrom = offerFrom;
        catalogItem.OfferTo = offerTo;
        catalogItem.IsPopular = productToUpdate.IsPopular;
        catalogItem.PreparationTimeMinutes = productToUpdate.PreparationTimeMinutes;
        // DisplayOrder is owned by /items/reorder: an edit must never reshuffle the menu

        var priceChanged = services.Context.Entry(catalogItem).Property(i => i.Price).IsModified;

        if (priceChanged)
        {
            var originalPrice = services.Context.Entry(catalogItem).Property(i => i.Price).OriginalValue;
            var priceChangedEvent = new ProductPriceChangedIntegrationEvent(catalogItem.Id, productToUpdate.Price, originalPrice);
            await services.EventService.SaveEventAndCatalogContextChangesAsync(priceChangedEvent);
            await services.EventService.PublishThroughEventBusAsync(priceChangedEvent);
        }
        else
        {
            await services.Context.SaveChangesAsync();
        }

        return TypedResults.Ok();
    }

    public static async Task<Results<NoContent, NotFound>> DeleteItemById(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user,
        [Description("The id of the menu item to delete")] int id)
    {
        var item = await services.Context.CatalogItems.SingleOrDefaultAsync(x => x.Id == id);

        if (item is null)
        {
            return TypedResults.NotFound();
        }

        item.DeletedAt = DateTime.UtcNow;
        item.DeletedBy = user.GetUserName() ?? user.GetUserId();
        await services.Context.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    public static async Task<Ok<List<DeletedItemDto>>> GetDeletedItems(
        [AsParameters] CatalogServices services,
        HttpContext httpContext)
    {
        var baseUrl = GetBaseUrl(httpContext);
        var items = await services.Context.CatalogItems
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(i => i.CatalogType)
            .Where(i => i.DeletedAt != null)
            .OrderByDescending(i => i.DeletedAt)
            .ToListAsync();

        return TypedResults.Ok(items.Select(i => new DeletedItemDto(
            i.Id,
            i.Name,
            i.Price,
            string.IsNullOrEmpty(i.PictureFileName)
                ? null
                : $"{baseUrl}/api/catalog/items/{i.Id}/pic?v={Uri.EscapeDataString(i.PictureFileName)}",
            i.CatalogType?.Name ?? new LocalizedText(),
            i.DeletedAt!.Value,
            i.DeletedBy)).ToList());
    }

    public static async Task<Results<NoContent, NotFound>> RestoreItem(
        [AsParameters] CatalogServices services,
        int id)
    {
        var item = await services.Context.CatalogItems.IgnoreQueryFilters()
            .SingleOrDefaultAsync(x => x.Id == id && x.DeletedAt != null);
        if (item is null)
        {
            return TypedResults.NotFound();
        }

        item.DeletedAt = null;
        item.DeletedBy = null;
        // Its category went with an undone scan: it comes back with the item
        var category = await services.Context.CatalogTypes.IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.Id == item.CatalogTypeId && c.DeletedAt != null);
        if (category is not null)
            category.DeletedAt = null;
        await services.Context.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    public static async Task<Results<NoContent, NotFound>> PurgeItem(
        [AsParameters] CatalogServices services,
        int id)
    {
        var item = await services.Context.CatalogItems.IgnoreQueryFilters()
            .SingleOrDefaultAsync(x => x.Id == id && x.DeletedAt != null);
        if (item is null)
        {
            return TypedResults.NotFound();
        }

        services.Context.CatalogItems.Remove(item);
        await services.Context.SaveChangesAsync();

        // A category hidden by an undone scan has no reason to stay once its last item is gone
        var category = await services.Context.CatalogTypes.IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.Id == item.CatalogTypeId && c.DeletedAt != null);
        if (category is not null
            && !await services.Context.CatalogItems.IgnoreQueryFilters().AnyAsync(i => i.CatalogTypeId == category.Id))
        {
            services.Context.CatalogTypes.Remove(category);
            await services.Context.SaveChangesAsync();
        }
        return TypedResults.NoContent();
    }

    public static async Task<Results<Ok<CatalogItemDto>, NotFound, BadRequest<ProblemDetails>>> ToggleItemAvailability(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        IHttpClientFactory httpClientFactory,
        [Description("The id of the menu item")] int id,
        [FromBody] SetAvailabilityRequest? request = null)
    {
        var branchId = httpContext.GetBranchId();
        var isAdmin = httpContext.User.GetRoles().Contains("Admin", StringComparer.OrdinalIgnoreCase);

        // The till only ever marks an item sold out at its own branch; the
        // global flag stays a back-office decision.
        if (!branchId.HasValue && !isAdmin)
        {
            return TypedResults.BadRequest<ProblemDetails>(new()
            {
                Detail = $"{BranchHeaderExtensions.HeaderName} required"
            });
        }

        var item = await services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .SingleOrDefaultAsync(x => x.Id == id);

        if (item is null)
        {
            return TypedResults.NotFound();
        }

        var baseUrl = GetBaseUrl(httpContext);

        if (branchId.HasValue)
        {
            // Branch-scoped: create/update a BranchItemOverride
            var existing = await services.Context.BranchItemOverrides
                .FirstOrDefaultAsync(o => o.BranchId == branchId.Value && o.CatalogItemId == id);

            var newAvailability = request?.IsAvailable ?? !(existing?.IsAvailable ?? item.IsAvailable);

            // Off for the whole menu, the item stays off here whatever the
            // branch says, so turning it on here would save and then show off.
            // An admin lifts the whole-menu switch instead, and every other
            // branch gets its own "off" so nothing comes on there with it.
            if (newAvailability && !item.IsAvailable)
            {
                if (!isAdmin)
                {
                    return TypedResults.BadRequest<ProblemDetails>(new()
                    {
                        Detail = "This item is turned off for the whole menu; an admin can turn it back on"
                    });
                }

                var others = await BranchDirectory.KnownBranchIdsAsync(
                    services.Context, httpClientFactory, services.Logger, httpContext.RequestAborted);
                var otherOverrides = await services.Context.BranchItemOverrides
                    .Where(o => o.CatalogItemId == id && o.BranchId != branchId.Value)
                    .ToListAsync();
                foreach (var o in otherOverrides)
                {
                    o.IsAvailable = false;
                }
                foreach (var other in others.Where(b => b != branchId.Value && otherOverrides.All(o => o.BranchId != b)))
                {
                    services.Context.BranchItemOverrides.Add(new BranchItemOverride
                    {
                        BranchId = other,
                        CatalogItemId = id,
                        IsAvailable = false,
                    });
                }
                item.IsAvailable = true;
            }

            if (existing != null)
            {
                existing.IsAvailable = newAvailability;
                // Marking it available by hand overrides Inventory's stock-out
                // ("we found a box in the back"); it comes back on the next stock event
                if (newAvailability)
                {
                    existing.IsOutOfStock = false;
                }
            }
            else
            {
                existing = new BranchItemOverride
                {
                    BranchId = branchId.Value,
                    CatalogItemId = id,
                    IsAvailable = newAvailability,
                };
                services.Context.BranchItemOverrides.Add(existing);
            }

            // A branch can only restrict (by hand or by an Inventory stock-out),
            // so the event carries the effective state the branch's menus now show
            var branchChangedEvent = new CatalogItemAvailabilityChangedIntegrationEvent(
                id, branchId.Value, item.IsAvailable && newAvailability && !existing.IsOutOfStock);
            await services.EventService.SaveEventAndCatalogContextChangesAsync(branchChangedEvent);
            await services.EventService.PublishThroughEventBusAsync(branchChangedEvent);
            var optionStockOuts = await GetBranchOptionStockOuts(services.Context, branchId.Value);
            return TypedResults.Ok(item.ToDto(existing, optionStockOuts, baseUrl));
        }

        // No branch header: modify global availability
        item.IsAvailable = request?.IsAvailable ?? !item.IsAvailable;

        var globalChangedEvent = new CatalogItemAvailabilityChangedIntegrationEvent(id, null, item.IsAvailable);
        await services.EventService.SaveEventAndCatalogContextChangesAsync(globalChangedEvent);
        await services.EventService.PublishThroughEventBusAsync(globalChangedEvent);

        return TypedResults.Ok(item.ToDto(baseUrl));
    }

    public static async Task<Results<Ok<CatalogItemDto>, NotFound, BadRequest<ProblemDetails>>> SetItemOffer(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("The id of the menu item")] int id,
        [FromBody] SetItemOfferRequest request)
    {
        var item = await services.Context.CatalogItems
            .Include(c => c.CatalogType)
            .Include(c => c.Customizations)
                .ThenInclude(c => c.Options)
            .SingleOrDefaultAsync(x => x.Id == id);

        if (item is null)
        {
            return TypedResults.NotFound();
        }

        if (request.IsOnOffer)
        {
            if (!request.OfferPrice.HasValue || request.OfferPrice.Value <= 0)
            {
                return TypedResults.BadRequest<ProblemDetails>(new()
                {
                    Detail = "Offer price must be greater than 0"
                });
            }
            if (request.OfferPrice.Value >= item.Price)
            {
                return TypedResults.BadRequest<ProblemDetails>(new()
                {
                    Detail = "Offer price must be less than the regular price"
                });
            }
        }

        if (!TryParseWindow(request.OfferFrom, request.OfferTo, out var offerFrom, out var offerTo))
        {
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = "The offer hours are a pair of HH:mm times, or neither" });
        }

        // The window is the item's, chain-wide; a branch overrides only the switch and the price
        item.OfferWeekdays = request.OfferWeekdays is > 0 ? request.OfferWeekdays : null;
        item.OfferFrom = offerFrom;
        item.OfferTo = offerTo;

        var baseUrl = GetBaseUrl(httpContext);
        var branchId = httpContext.GetBranchId();

        if (branchId.HasValue)
        {
            // Branch-scoped: create/update a BranchItemOverride
            var existing = await services.Context.BranchItemOverrides
                .FirstOrDefaultAsync(o => o.BranchId == branchId.Value && o.CatalogItemId == id);

            if (existing != null)
            {
                existing.IsOnOfferOverride = request.IsOnOffer;
                existing.OfferPriceOverride = request.IsOnOffer ? request.OfferPrice : null;
            }
            else
            {
                existing = new BranchItemOverride
                {
                    BranchId = branchId.Value,
                    CatalogItemId = id,
                    IsAvailable = item.IsAvailable,
                    IsOnOfferOverride = request.IsOnOffer,
                    OfferPriceOverride = request.IsOnOffer ? request.OfferPrice : null,
                };
                services.Context.BranchItemOverrides.Add(existing);
            }

            await services.Context.SaveChangesAsync();
            var optionStockOuts = await GetBranchOptionStockOuts(services.Context, branchId.Value);
            return TypedResults.Ok(item.ToDto(existing, optionStockOuts, baseUrl));
        }

        // No branch header: modify global offer
        item.IsOnOffer = request.IsOnOffer;
        item.OfferPrice = request.IsOnOffer ? request.OfferPrice : null;
        await services.Context.SaveChangesAsync();

        return TypedResults.Ok(item.ToDto(baseUrl));
    }

    public static async Task<Results<Ok<List<ItemCustomizationDto>>, NotFound>> GetItemCustomizations(
        [AsParameters] CatalogServices services,
        HttpContext httpContext,
        [Description("The id of the menu item")] int id)
    {
        var item = await services.Context.CatalogItems.SingleOrDefaultAsync(x => x.Id == id);

        if (item is null)
        {
            return TypedResults.NotFound();
        }

        var customizations = await services.Context.ItemCustomizations
            .Include(c => c.Options.OrderBy(o => o.DisplayOrder))
            .Where(c => c.CatalogItemId == id)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync();

        // Branch-optional: with the header the options carry that branch's
        // stock-outs (what admin's customizations sheet shows); without it
        // the flag stays false
        var branchId = httpContext.GetBranchId();
        if (branchId is null)
        {
            return TypedResults.Ok(customizations.ToDtoList());
        }

        var optionStockOuts = await GetBranchOptionStockOuts(services.Context, branchId.Value);
        return TypedResults.Ok(customizations.ToDtoList(optionStockOuts));
    }

    public static async Task<Results<Ok<List<int>>, NotFound>> GetItemPairings(
        [AsParameters] CatalogServices services,
        [Description("The id of the menu item")] int id)
    {
        if (!await services.Context.CatalogItems.AnyAsync(i => i.Id == id))
        {
            return TypedResults.NotFound();
        }

        var paired = await services.Context.CatalogItemPairings
            .Where(p => p.CatalogItemId == id)
            .OrderBy(p => p.DisplayOrder)
            .Select(p => p.PairedItemId)
            .ToListAsync();
        return TypedResults.Ok(paired);
    }

    public static async Task<Results<Ok<List<int>>, NotFound, BadRequest<ProblemDetails>>> SetItemPairings(
        [AsParameters] CatalogServices services,
        [Description("The id of the menu item")] int id,
        [FromBody, Description("The items to suggest with it, in order")] int[] pairedItemIds)
    {
        if (!await services.Context.CatalogItems.AnyAsync(i => i.Id == id))
        {
            return TypedResults.NotFound();
        }

        if (pairedItemIds.Length > CatalogItemPairing.MaxPerItem)
            return PairingRefused($"An item suggests at most {CatalogItemPairing.MaxPerItem} others.");
        if (pairedItemIds.Contains(id))
            return PairingRefused("An item cannot be suggested with itself.");
        if (pairedItemIds.Distinct().Count() != pairedItemIds.Length)
            return PairingRefused("Each item is suggested once.");

        var known = await services.Context.CatalogItems.CountAsync(i => pairedItemIds.Contains(i.Id));
        if (known != pairedItemIds.Length)
            return PairingRefused("Only items on the menu can be suggested.");

        // Replaced whole: nothing points at a pairing row, so its id means nothing
        var existing = await services.Context.CatalogItemPairings.Where(p => p.CatalogItemId == id).ToListAsync();
        services.Context.CatalogItemPairings.RemoveRange(existing);
        services.Context.CatalogItemPairings.AddRange(pairedItemIds.Select((paired, i) => new CatalogItemPairing
        {
            CatalogItemId = id,
            PairedItemId = paired,
            DisplayOrder = i + 1
        }));
        await services.Context.SaveChangesAsync();

        return TypedResults.Ok(pairedItemIds.ToList());
    }

    private static BadRequest<ProblemDetails> PairingRefused(string detail)
        => TypedResults.BadRequest<ProblemDetails>(new() { Detail = detail });

    // Upload picture handler
    public static async Task<Results<Ok<string>, NotFound, BadRequest<ProblemDetails>>> UploadItemPicture(
        [AsParameters] CatalogServices services,
        IWebHostEnvironment environment,
        [Description("The menu item id")] int id,
        IFormFile file)
    {
        var item = await services.Context.CatalogItems.FindAsync(id);
        if (item is null) return TypedResults.NotFound();

        if (file.Length == 0 || file.Length > ItemPictures.MaxUploadBytes)
        {
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = $"The picture must be a jpeg, png or webp image of at most {ItemPictures.MaxUploadBytes / (1024 * 1024)} MB." });
        }

        // Upright, within 1600 px and WebP, whatever the phone sent: the menu loads it on every card
        byte[] bytes;
        using (var buffer = new MemoryStream((int)file.Length))
        {
            await file.CopyToAsync(buffer);
            bytes = buffer.ToArray();
        }
        var (webp, error) = ItemPictures.Normalize(bytes);
        if (webp is null)
        {
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = error });
        }

        // The photo being replaced is kept, one back; the one before it goes
        DeletePicture(environment.ContentRootPath, item.PreviousPictureFileName);
        item.PreviousPictureFileName = item.PictureFileName;

        // Save file with timestamp to bust client caches
        var fileName = $"{id}_{DateTimeOffset.UtcNow.Ticks}.webp";
        var saved = GetFullPath(environment.ContentRootPath, fileName);
        await File.WriteAllBytesAsync(saved, webp);
        // The sizes the menu shows (thumbnails, tiles, full cards) cut now, so
        // no guest waits for the first one
        foreach (var width in ItemPictures.Precut)
            ItemPictures.SizedPath(PicsRoot(environment.ContentRootPath), saved, width);

        // Update item
        item.PictureFileName = fileName;
        await services.Context.SaveChangesAsync();

        return TypedResults.Ok(fileName);
    }

    // Delete picture handler
    public static async Task<Results<NoContent, NotFound>> DeleteItemPicture(
        [AsParameters] CatalogServices services,
        IWebHostEnvironment environment,
        [Description("The menu item id")] int id)
    {
        var item = await services.Context.CatalogItems.FindAsync(id);
        if (item is null) return TypedResults.NotFound();

        if (!string.IsNullOrEmpty(item.PictureFileName))
        {
            // Kept, one back, so a removal by mistake can be taken back
            DeletePicture(environment.ContentRootPath, item.PreviousPictureFileName);
            item.PreviousPictureFileName = item.PictureFileName;
            item.PictureFileName = null;
            await services.Context.SaveChangesAsync();
        }

        return TypedResults.NoContent();
    }

    public static async Task<Results<NoContent, NotFound, Conflict<ProblemDetails>>> RestorePreviousItemPicture(
        [AsParameters] CatalogServices services,
        [Description("The menu item id")] int id)
    {
        var item = await services.Context.CatalogItems.FindAsync(id);
        if (item is null) return TypedResults.NotFound();
        if (string.IsNullOrEmpty(item.PreviousPictureFileName))
            return TypedResults.Conflict<ProblemDetails>(new() { Detail = "There is no earlier photo to bring back." });

        // The two change places, so bringing back is itself taken back the same way
        (item.PictureFileName, item.PreviousPictureFileName) = (item.PreviousPictureFileName, item.PictureFileName);
        await services.Context.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    // Create customization handler
    public static async Task<Results<Created<ItemCustomizationDto>, NotFound, BadRequest<ProblemDetails>>> CreateCustomization(
        [AsParameters] CatalogServices services,
        [Description("The menu item id")] int id,
        ItemCustomization customization)
    {
        if (Unnamed(customization.Name))
            return NameRequired("A choice");
        if (customization.Options.Any(o => Unnamed(o.Name)))
            return NameRequired("Every option");

        var item = await services.Context.CatalogItems.FindAsync(id);
        if (item is null) return TypedResults.NotFound();

        // A choice removed from this item and added again under the same name
        // is the same choice: it comes back with its id, and so do its options
        var removed = (await services.Context.ItemCustomizations.IgnoreQueryFilters()
                .Where(c => c.CatalogItemId == id && c.DeletedAt != null)
                .ToListAsync())
            .FirstOrDefault(c => SameName(c.Name, customization.Name));
        if (removed is not null)
        {
            removed.DeletedAt = null;
            removed.IsRequired = customization.IsRequired;
            removed.AllowMultiple = customization.AllowMultiple;
            removed.DisplayOrder = customization.DisplayOrder;
            await services.Context.Entry(removed).Collection(c => c.Options).LoadAsync();
            foreach (var stale in removed.Options)
                stale.DeletedAt = DateTime.UtcNow;
            await ApplyOptionsAsync(services.Context, removed, customization.Options);
            await services.Context.SaveChangesAsync();
            return TypedResults.Created($"/api/catalog/items/{id}/customizations/{removed.Id}", removed.ToDto());
        }

        var newCustomization = new ItemCustomization(customization.Name)
        {
            CatalogItemId = id,
            IsRequired = customization.IsRequired,
            AllowMultiple = customization.AllowMultiple,
            DisplayOrder = customization.DisplayOrder
        };

        foreach (var option in customization.Options)
        {
            newCustomization.Options.Add(new CustomizationOption(option.Name)
            {
                PriceAdjustment = option.PriceAdjustment,
                IsDefault = option.IsDefault,
                DisplayOrder = option.DisplayOrder
            });
        }

        services.Context.ItemCustomizations.Add(newCustomization);
        await services.Context.SaveChangesAsync();

        return TypedResults.Created($"/api/catalog/items/{id}/customizations/{newCustomization.Id}", newCustomization.ToDto());
    }

    // Update customization handler
    public static async Task<Results<Ok<ItemCustomizationDto>, NotFound, BadRequest<ProblemDetails>>> UpdateCustomization(
        [AsParameters] CatalogServices services,
        [Description("The menu item id")] int id,
        [Description("The customization id")] int customizationId,
        ItemCustomization customizationToUpdate)
    {
        if (Unnamed(customizationToUpdate.Name))
            return NameRequired("A choice");
        if (customizationToUpdate.Options.Any(o => Unnamed(o.Name)))
            return NameRequired("Every option");

        var customization = await services.Context.ItemCustomizations
            .Include(c => c.Options)
            .FirstOrDefaultAsync(c => c.Id == customizationId && c.CatalogItemId == id);

        if (customization is null) return TypedResults.NotFound();

        customization.Name = customizationToUpdate.Name;
        customization.IsRequired = customizationToUpdate.IsRequired;
        customization.AllowMultiple = customizationToUpdate.AllowMultiple;
        customization.DisplayOrder = customizationToUpdate.DisplayOrder;

        // An option's id is what a recipe's rules name, so an option that
        // survives an edit must keep it: replacing the lot would leave every
        // recipe on this item pointing at ids that no longer exist.
        var kept = customizationToUpdate.Options
            .Where(o => o.Id != 0)
            .Select(o => o.Id)
            .ToHashSet();

        // A removed option is kept, hidden: the recipes and past orders that
        // name it still find it, and adding it again brings this one back
        foreach (var gone in customization.Options.Where(o => !kept.Contains(o.Id)))
        {
            gone.DeletedAt = DateTime.UtcNow;
        }

        await ApplyOptionsAsync(services.Context, customization, customizationToUpdate.Options);

        await services.Context.SaveChangesAsync();
        return TypedResults.Ok(customization.ToDto());
    }

    private static bool SameName(LocalizedText a, LocalizedText b)
    {
        static string Key(string? text) => (text ?? string.Empty).Trim();
        return (Key(a.En).Length > 0 && string.Equals(Key(a.En), Key(b.En), StringComparison.OrdinalIgnoreCase))
            || (Key(a.Ar).Length > 0 && string.Equals(Key(a.Ar), Key(b.Ar), StringComparison.Ordinal));
    }

    /// <summary>
    /// Writes the options sent onto the choice. One with an id updates that
    /// option; one without an id that carries the name of a removed option
    /// brings that option back under its old id; anything else is new.
    /// </summary>
    private static async Task ApplyOptionsAsync(CatalogContext context, ItemCustomization customization, IEnumerable<CustomizationOption> sent)
    {
        var everything = customization.Id == 0
            ? []
            : await context.CustomizationOptions.IgnoreQueryFilters()
                .Where(o => o.ItemCustomizationId == customization.Id)
                .ToListAsync();
        var revived = new HashSet<int>();

        foreach (var option in sent)
        {
            var existing = option.Id != 0
                ? everything.FirstOrDefault(o => o.Id == option.Id && o.DeletedAt == null)
                : everything.FirstOrDefault(o => o.DeletedAt != null && !revived.Contains(o.Id) && SameName(o.Name, option.Name));

            if (existing is null)
            {
                customization.Options.Add(new CustomizationOption(option.Name)
                {
                    PriceAdjustment = option.PriceAdjustment,
                    IsDefault = option.IsDefault,
                    DisplayOrder = option.DisplayOrder
                });
                continue;
            }

            if (existing.DeletedAt != null)
            {
                revived.Add(existing.Id);
                existing.DeletedAt = null;
                if (!customization.Options.Contains(existing))
                    customization.Options.Add(existing);
            }

            existing.Name = option.Name;
            existing.PriceAdjustment = option.PriceAdjustment;
            existing.IsDefault = option.IsDefault;
            existing.DisplayOrder = option.DisplayOrder;
        }
    }

    public static async Task<Ok<List<ItemCustomizationDto>>> GetDeletedCustomizations(
        [AsParameters] CatalogServices services,
        [Description("The menu item id")] int id)
    {
        // Each with the options it had when it went: those removed before stay out
        var removed = await services.Context.ItemCustomizations.IgnoreQueryFilters()
            .Include(c => c.Options.Where(o => o.DeletedAt == null).OrderBy(o => o.DisplayOrder))
            .Where(c => c.CatalogItemId == id && c.DeletedAt != null)
            .OrderByDescending(c => c.DeletedAt)
            .ToListAsync();
        return TypedResults.Ok(removed.ToDtoList());
    }

    public static async Task<Results<Ok<ItemCustomizationDto>, NotFound>> RestoreCustomization(
        [AsParameters] CatalogServices services,
        [Description("The menu item id")] int id,
        [Description("The customization id")] int customizationId)
    {
        var customization = await services.Context.ItemCustomizations.IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.Id == customizationId && c.CatalogItemId == id && c.DeletedAt != null);

        if (customization is null) return TypedResults.NotFound();

        customization.DeletedAt = null;
        // Its options as they were when it was removed; ones removed before that stay removed
        await services.Context.Entry(customization).Collection(c => c.Options).LoadAsync();
        await services.Context.SaveChangesAsync();
        return TypedResults.Ok(customization.ToDto());
    }

    // Delete customization handler
    public static async Task<Results<NoContent, NotFound>> DeleteCustomization(
        [AsParameters] CatalogServices services,
        [Description("The menu item id")] int id,
        [Description("The customization id")] int customizationId)
    {
        var customization = await services.Context.ItemCustomizations
            .FirstOrDefaultAsync(c => c.Id == customizationId && c.CatalogItemId == id);

        if (customization is null) return TypedResults.NotFound();

        // Kept, hidden, with its options: the recipes that name them still
        // find them, and the choice can be put back
        customization.DeletedAt = DateTime.UtcNow;
        await services.Context.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    private static string GetImageMimeTypeFromImageFileExtension(string extension) => extension switch
    {
        ".png" => "image/png",
        ".gif" => "image/gif",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".bmp" => "image/bmp",
        ".tiff" => "image/tiff",
        ".wmf" => "image/wmf",
        ".jp2" => "image/jp2",
        ".svg" => "image/svg+xml",
        ".webp" => "image/webp",
        _ => "application/octet-stream",
    };

    public static string GetFullPath(string contentRootPath, string pictureFileName) =>
        Path.Combine(PicsRoot(contentRootPath), pictureFileName);

    internal static string PicsRoot(string contentRootPath) => Path.Combine(contentRootPath, "Pics");

    /// <summary>A picture and its smaller copies, when it is being replaced or removed.</summary>
    private static void DeletePicture(string contentRootPath, string? pictureFileName)
    {
        if (string.IsNullOrEmpty(pictureFileName))
            return;
        var path = GetFullPath(contentRootPath, pictureFileName);
        if (File.Exists(path))
            File.Delete(path);
        ItemPictures.DeleteSizes(PicsRoot(contentRootPath), pictureFileName);
    }

    /// <summary>"HH:mm" and "HH:mm", or neither; anything else is a bad request.</summary>
    private static bool TryParseWindow(string? fromText, string? toText, out TimeOnly? from, out TimeOnly? to)
    {
        from = null;
        to = null;

        if (string.IsNullOrWhiteSpace(fromText) && string.IsNullOrWhiteSpace(toText))
            return true;

        if (!TimeOnly.TryParseExact(fromText, "HH:mm", out var f) || !TimeOnly.TryParseExact(toText, "HH:mm", out var t))
            return false;

        from = f;
        to = t;
        return true;
    }

    /// <summary>The public address picture links are built on (<see cref="GetBaseUrl"/>), for the other APIs here</summary>
    internal static string PublicBaseUrl(HttpContext httpContext) => GetBaseUrl(httpContext);

    private static string GetBaseUrl(HttpContext httpContext)
    {
        // The public address, when one is configured: behind Caddy and the
        // YARP BFF the forwarded scheme arrives as the BFF's own (http), and
        // picture links built from it are refused by iOS and by browsers on
        // an https page. Production pins it; development derives it below.
        var configured = httpContext.RequestServices.GetRequiredService<IOptions<CatalogOptions>>().Value.PicBaseUrl;
        if (!string.IsNullOrWhiteSpace(configured))
        {
            return configured.TrimEnd('/');
        }

        var request = httpContext.Request;

        // Check for forwarded headers (when behind a reverse proxy like YARP)
        var forwardedHost = request.Headers["X-Forwarded-Host"].FirstOrDefault();
        var forwardedProto = request.Headers["X-Forwarded-Proto"].FirstOrDefault();

        if (!string.IsNullOrEmpty(forwardedHost))
        {
            var scheme = forwardedProto ?? request.Scheme;
            return $"{scheme}://{forwardedHost}";
        }

        return $"{request.Scheme}://{request.Host}";
    }

    // User preferences handlers
    public static async Task<Results<Ok<UserItemPreferenceDto>, NotFound>> GetUserPreference(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user,
        [Description("The catalog item id")] int catalogItemId)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.NotFound();
        }

        var preference = await services.Context.UserItemPreferences
            .Include(p => p.SelectedOptions)
            .FirstOrDefaultAsync(p => p.UserId == userId && p.CatalogItemId == catalogItemId);

        if (preference == null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(preference.ToDto());
    }

    // Staff read a specific customer's saved preferences (the cashier is
    // signed in, not the customer, so we take the customer id from the route
    // rather than the token). Guarded by the "Pos" policy.
    public static async Task<Results<Ok<UserItemPreferenceDto>, NotFound>> GetUserPreferenceForCustomer(
        [AsParameters] CatalogServices services,
        [Description("The catalog item id")] int catalogItemId,
        [Description("The customer's identity id")] string userId)
    {
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.NotFound();
        }

        var preference = await services.Context.UserItemPreferences
            .Include(p => p.SelectedOptions)
            .FirstOrDefaultAsync(p => p.UserId == userId && p.CatalogItemId == catalogItemId);

        if (preference == null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(preference.ToDto());
    }

    public static async Task<Ok<List<UserItemPreferenceDto>>> GetUserPreferences(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Ok(new List<UserItemPreferenceDto>());
        }

        var preferences = await services.Context.UserItemPreferences
            .Include(p => p.SelectedOptions)
            .Where(p => p.UserId == userId)
            .ToListAsync();

        return TypedResults.Ok(preferences.ToDtoList());
    }

    public static async Task<Ok<List<UserItemPreferenceDto>>> GetUserPreferencesForItems(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user,
        [FromBody] int[] catalogItemIds)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId) || catalogItemIds.Length == 0)
        {
            return TypedResults.Ok(new List<UserItemPreferenceDto>());
        }

        var preferences = await services.Context.UserItemPreferences
            .Include(p => p.SelectedOptions)
            .Where(p => p.UserId == userId && catalogItemIds.Contains(p.CatalogItemId))
            .ToListAsync();

        return TypedResults.Ok(preferences.ToDtoList());
    }

    public static async Task<Ok> SaveUserPreferences(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user,
        [FromBody] SaveUserPreferencesRequest request)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Ok();
        }

        await SavePreferencesForUserAsync(services.Context, userId, request);
        return TypedResults.Ok();
    }

    // Staff save a specific customer's preferences (the till, after a POS order
    // for an attached customer, records how the cashier customized their items —
    // so it prefills next time, the same as the customer app does for its own
    // orders). Guarded by "Pos".
    public static async Task<Ok> SaveUserPreferencesForCustomer(
        [AsParameters] CatalogServices services,
        [Description("The customer's identity id")] string userId,
        [FromBody] SaveUserPreferencesRequest request)
    {
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Ok();
        }

        await SavePreferencesForUserAsync(services.Context, userId, request);
        return TypedResults.Ok();
    }

    // Upsert one user's saved customization options, last-write-wins per item.
    // Shared by the token-scoped and the staff (for-customer) save endpoints.
    private static async Task SavePreferencesForUserAsync(
        CatalogContext context, string userId, SaveUserPreferencesRequest request)
    {
        if (request.Items.Count == 0)
        {
            return;
        }

        foreach (var item in request.Items)
        {
            if (item.SelectedOptions.Count == 0)
            {
                continue;
            }

            var existingPreference = await context.UserItemPreferences
                .Include(p => p.SelectedOptions)
                .FirstOrDefaultAsync(p =>
                    p.UserId == userId &&
                    p.CatalogItemId == item.CatalogItemId);

            if (existingPreference != null)
            {
                context.UserPreferenceOptions.RemoveRange(existingPreference.SelectedOptions);
                existingPreference.SelectedOptions.Clear();
                foreach (var option in item.SelectedOptions)
                {
                    existingPreference.SelectedOptions.Add(new Model.UserPreferenceOption
                    {
                        CustomizationId = option.CustomizationId,
                        OptionId = option.OptionId
                    });
                }
                existingPreference.LastUpdated = DateTime.UtcNow;
            }
            else
            {
                var newPreference = new Model.UserItemPreference
                {
                    UserId = userId,
                    CatalogItemId = item.CatalogItemId,
                    LastUpdated = DateTime.UtcNow
                };
                foreach (var option in item.SelectedOptions)
                {
                    newPreference.SelectedOptions.Add(new Model.UserPreferenceOption
                    {
                        CustomizationId = option.CustomizationId,
                        OptionId = option.OptionId
                    });
                }
                context.UserItemPreferences.Add(newPreference);
            }
        }

        await context.SaveChangesAsync();
    }

    // Favorites handlers
    public static async Task<Ok<List<int>>> GetUserFavorites(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Ok(new List<int>());
        }

        var favoriteIds = await services.Context.UserItemFavorites
            .Where(f => f.UserId == userId)
            .OrderByDescending(f => f.AddedAt)
            .Select(f => f.CatalogItemId)
            .ToListAsync();

        return TypedResults.Ok(favoriteIds);
    }

    // "Usuals" handlers ------------------------------------------------------

    /// <summary>
    /// An item must have been ordered on at least this many separate orders to
    /// count as a "usual" — a one-off or two never shows, only what a frequent
    /// customer actually reorders.
    /// </summary>
    private const int MinOrdersForUsual = 3;

    /// <summary>How many ranked ids to return at most; the front-ends render the ones they carry.</summary>
    private const int TopItemsLimit = 12;

    // A customer's most-frequently-ordered items: grouped by item, kept only
    // when ordered on >= MinOrdersForUsual orders, ranked by order count then
    // recency. Ids only — every front-end already holds the branch-priced item
    // list in memory and maps ids to its own tiles.
    private static Task<List<int>> RankTopItemsAsync(CatalogContext context, string userId, int max)
    {
        return context.CustomerItemPurchases
            .Where(p => p.UserId == userId)
            .GroupBy(p => p.CatalogItemId)
            .Where(g => g.Count() >= MinOrdersForUsual)
            .OrderByDescending(g => g.Count())
            .ThenByDescending(g => g.Max(p => p.OrderedAt))
            .Select(g => g.Key)
            .Take(max)
            .ToListAsync();
    }

    public static async Task<Ok<List<int>>> GetMyTopItems(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Ok(new List<int>());
        }

        var ids = await RankTopItemsAsync(services.Context, userId, TopItemsLimit);
        return TypedResults.Ok(ids);
    }

    public static async Task<Ok<List<int>>> GetCustomerTopItems(
        [AsParameters] CatalogServices services,
        [Description("The customer's identity id")] string userId)
    {
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.Ok(new List<int>());
        }

        var ids = await RankTopItemsAsync(services.Context, userId, TopItemsLimit);
        return TypedResults.Ok(ids);
    }

    public static async Task<Results<Ok, NotFound>> AddFavorite(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user,
        [Description("The catalog item id to add to favorites")] int catalogItemId)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.NotFound();
        }

        // Check if item exists
        var itemExists = await services.Context.CatalogItems.AnyAsync(i => i.Id == catalogItemId);
        if (!itemExists)
        {
            return TypedResults.NotFound();
        }

        // Check if already favorited
        var existingFavorite = await services.Context.UserItemFavorites
            .FirstOrDefaultAsync(f => f.UserId == userId && f.CatalogItemId == catalogItemId);

        if (existingFavorite == null)
        {
            var favorite = new Model.UserItemFavorite
            {
                UserId = userId,
                CatalogItemId = catalogItemId,
                AddedAt = DateTime.UtcNow
            };
            services.Context.UserItemFavorites.Add(favorite);
            await services.Context.SaveChangesAsync();
        }

        return TypedResults.Ok();
    }

    public static async Task<Results<Ok, NotFound>> RemoveFavorite(
        [AsParameters] CatalogServices services,
        ClaimsPrincipal user,
        [Description("The catalog item id to remove from favorites")] int catalogItemId)
    {
        var userId = user.GetUserId();
        if (string.IsNullOrEmpty(userId))
        {
            return TypedResults.NotFound();
        }

        var favorite = await services.Context.UserItemFavorites
            .FirstOrDefaultAsync(f => f.UserId == userId && f.CatalogItemId == catalogItemId);

        if (favorite == null)
        {
            return TypedResults.NotFound();
        }

        services.Context.UserItemFavorites.Remove(favorite);
        await services.Context.SaveChangesAsync();

        return TypedResults.Ok();
    }

    // Branch override handlers
    public static async Task<Results<Ok<BranchItemOverrideDto>, NotFound>> SetBranchItemOverride(
        [AsParameters] CatalogServices services,
        [Description("The branch ID")] int branchId,
        [Description("The catalog item ID")] int itemId,
        BranchItemOverrideRequest request)
    {
        var item = await services.Context.CatalogItems.FindAsync(itemId);
        if (item == null)
            return TypedResults.NotFound();

        var existing = await services.Context.BranchItemOverrides
            .FirstOrDefaultAsync(o => o.BranchId == branchId && o.CatalogItemId == itemId);

        if (existing != null)
        {
            existing.IsAvailable = request.IsAvailable;
            existing.PriceOverride = request.PriceOverride;
            existing.OfferPriceOverride = request.OfferPriceOverride;
            existing.IsOnOfferOverride = request.IsOnOfferOverride;
        }
        else
        {
            existing = new BranchItemOverride
            {
                BranchId = branchId,
                CatalogItemId = itemId,
                IsAvailable = request.IsAvailable,
                PriceOverride = request.PriceOverride,
                OfferPriceOverride = request.OfferPriceOverride,
                IsOnOfferOverride = request.IsOnOfferOverride
            };
            services.Context.BranchItemOverrides.Add(existing);
        }

        await services.Context.SaveChangesAsync();

        return TypedResults.Ok(new BranchItemOverrideDto(
            existing.Id, existing.BranchId, existing.CatalogItemId,
            existing.IsAvailable, existing.IsOutOfStock, existing.PriceOverride,
            existing.OfferPriceOverride, existing.IsOnOfferOverride));
    }

    public static async Task<Results<NoContent, NotFound>> RemoveBranchItemOverride(
        [AsParameters] CatalogServices services,
        [Description("The branch ID")] int branchId,
        [Description("The catalog item ID")] int itemId)
    {
        var existing = await services.Context.BranchItemOverrides
            .FirstOrDefaultAsync(o => o.BranchId == branchId && o.CatalogItemId == itemId);

        if (existing == null)
            return TypedResults.NotFound();

        services.Context.BranchItemOverrides.Remove(existing);
        await services.Context.SaveChangesAsync();

        return TypedResults.NoContent();
    }

    public static async Task<Ok<List<BranchItemOverrideDto>>> GetBranchOverridesForBranch(
        [AsParameters] CatalogServices services,
        [Description("The branch ID")] int branchId)
    {
        var overrides = await services.Context.BranchItemOverrides
            .AsNoTracking()
            .Where(o => o.BranchId == branchId)
            .Select(o => new BranchItemOverrideDto(
                o.Id, o.BranchId, o.CatalogItemId,
                o.IsAvailable, o.IsOutOfStock, o.PriceOverride,
                o.OfferPriceOverride, o.IsOnOfferOverride))
            .ToListAsync();

        return TypedResults.Ok(overrides);
    }

    /// <summary>
    /// Helper to load branch overrides for a set of item IDs.
    /// </summary>
    private static async Task<Dictionary<int, BranchItemOverride>> GetBranchOverrides(
        CatalogContext context, int branchId, IEnumerable<int> itemIds)
    {
        return await context.BranchItemOverrides
            .Where(o => o.BranchId == branchId && itemIds.Contains(o.CatalogItemId))
            .ToDictionaryAsync(o => o.CatalogItemId);
    }

    /// <summary>
    /// Helper to load the ids of every customization option Inventory has
    /// marked sold out at a branch (one small query per request).
    /// </summary>
    internal static async Task<IReadOnlySet<int>> GetBranchOptionStockOuts(CatalogContext context, int branchId)
    {
        var ids = await context.BranchOptionStockOuts
            .Where(s => s.BranchId == branchId)
            .Select(s => s.CustomizationOptionId)
            .ToListAsync();
        return ids.ToHashSet();
    }
}
