using System.Net;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Ninja.Inventory.Infrastructure;
using Ninja.Testing;

namespace Ninja.Inventory.FunctionalTests;

/// <summary>
/// What the storeroom tells the menu: an item, or one of its choices, is off
/// when something it needs ran out, and the answer follows the recipe and the
/// ingredient's switch as they change, not only the next time the shelf
/// empties or fills.
/// </summary>
[TestClass]
public sealed class MenuStockScenarios
{
    private const string Inventory = "/api/inventory";
    private const string Version = "api-version=1.0";

    private static Caller BackOffice => Suite.Inventory.As(Persona.Admin(Suite.Branch), Suite.Branch);

    private static string Url(string tail = "") => $"{Inventory}{tail}?{Version}";

    private static int AMenuItem() => Random.Shared.Next(100_000, 900_000);

    private static async Task<int> AnItemAsync(string name)
    {
        var created = await BackOffice.PostAsync<CreatedView>(Url("/items"), new
        {
            name = new { en = $"{name} {Guid.NewGuid():N}"[..(name.Length + 6)], ar = name },
            unit = "pcs",
            autoSoldOut = true,
        });
        return created.Id;
    }

    private static Task ReceiveAsync(int stockItemId, decimal quantity) =>
        BackOffice.PostAsync<CreatedView>(Url("/purchases"), new
        {
            supplier = "The supplier",
            lines = new[] { new { stockItemId, quantity, unitCost = 5m } },
        });

    private static async Task WasteAsync(int stockItemId, decimal quantity)
    {
        var (status, detail) = await BackOffice.RefusedAsync(HttpMethod.Post, Url("/movements"), new
        {
            stockItemId,
            type = 2,
            quantity,
            reason = "Dropped",
        });
        Assert.AreEqual(HttpStatusCode.OK, status, detail);
    }

    private static async Task SetRecipeAsync(int menuItem, params object[] lines)
    {
        var (status, detail) = await BackOffice.RefusedAsync(HttpMethod.Put, Url($"/recipes/{menuItem}"), new { lines });
        Assert.AreEqual(HttpStatusCode.OK, status, detail);
    }

    private static async Task SellsOutAsync(int stockItemId, bool autoSoldOut)
    {
        var item = (await BackOffice.GetAsync<List<ItemView>>(Url("/items"))).Single(i => i.Id == stockItemId);
        var (status, detail) = await BackOffice.RefusedAsync(HttpMethod.Put, Url($"/items/{stockItemId}"), new
        {
            name = new { en = item.Name.En, ar = item.Name.Ar },
            unit = item.Unit,
            packSize = item.PackSize,
            packName = (object?)null,
            autoSoldOut,
            isActive = true,
        });
        Assert.IsTrue(status is HttpStatusCode.OK or HttpStatusCode.NoContent, detail);
    }

    /// <summary>What the menu was last told about the item at the branch; never told is in stock.</summary>
    private static async Task<bool> ItemInStockAsync(int menuItem)
    {
        using var scope = Suite.Inventory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<InventoryContext>();
        var status = await context.MenuItemStockStatuses.AsNoTracking()
            .SingleOrDefaultAsync(s => s.BranchId == Suite.Branch && s.CatalogItemId == menuItem);
        return status?.InStock ?? true;
    }

    private static async Task<bool> OptionInStockAsync(int optionId)
    {
        using var scope = Suite.Inventory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<InventoryContext>();
        var status = await context.MenuOptionStockStatuses.AsNoTracking()
            .SingleOrDefaultAsync(s => s.BranchId == Suite.Branch && s.OptionId == optionId);
        return status?.InStock ?? true;
    }

    [TestMethod]
    public async Task The_menu_item_follows_the_shelf_the_recipe_and_the_switch()
    {
        var cups = await AnItemAsync("Cups");
        var lids = await AnItemAsync("Lids");
        var menuItem = AMenuItem();

        await ReceiveAsync(cups, 2);
        await SetRecipeAsync(menuItem, new { stockItemId = cups, quantity = 1m }, new { stockItemId = lids, quantity = 1m });
        Assert.IsTrue(await ItemInStockAsync(menuItem), "cups on the shelf; lids the branch never stocked hold nothing back");

        await WasteAsync(cups, 2);
        Assert.IsFalse(await ItemInStockAsync(menuItem), "the last cup is gone");

        await SetRecipeAsync(menuItem, new { stockItemId = lids, quantity = 1m });
        Assert.IsTrue(await ItemInStockAsync(menuItem), "the recipe no longer takes a cup, so the cup cannot keep it off");

        await SetRecipeAsync(menuItem, new { stockItemId = cups, quantity = 1m });
        Assert.IsFalse(await ItemInStockAsync(menuItem), "a recipe that takes a cup again is out again at once");

        await SellsOutAsync(cups, false);
        Assert.IsTrue(await ItemInStockAsync(menuItem), "cups no longer sell anything out");

        await SellsOutAsync(cups, true);
        Assert.IsFalse(await ItemInStockAsync(menuItem), "switched back on with none on the shelf");

        var (removed, detail) = await BackOffice.RefusedAsync(HttpMethod.Delete, Url($"/recipes/{menuItem}"));
        Assert.AreEqual(HttpStatusCode.NoContent, removed, detail);
        Assert.IsTrue(await ItemInStockAsync(menuItem), "not tracked any more: nothing in the storeroom keeps it off");
    }

    [TestMethod]
    public async Task A_choice_follows_its_own_ingredient_and_leaves_the_item_on()
    {
        var milk = await AnItemAsync("Milk");
        var caramel = await AnItemAsync("Caramel");
        var menuItem = AMenuItem();
        var caramelOption = AMenuItem();
        var vanillaOption = AMenuItem();

        await ReceiveAsync(milk, 10);
        await ReceiveAsync(caramel, 1);
        await SetRecipeAsync(menuItem,
            new { stockItemId = milk, quantity = 1m, slot = 1 },
            new { stockItemId = caramel, quantity = 1m, optionIds = new[] { caramelOption }, slot = 2 },
            new { stockItemId = milk, quantity = 1m, optionIds = new[] { vanillaOption }, slot = 3 });

        await WasteAsync(caramel, 1);
        Assert.IsFalse(await OptionInStockAsync(caramelOption), "the caramel is gone, so its choice is");
        Assert.IsTrue(await OptionInStockAsync(vanillaOption), "a choice that takes milk is untouched");
        Assert.IsTrue(await ItemInStockAsync(menuItem), "and the item itself still sells");

        await ReceiveAsync(caramel, 3);
        Assert.IsTrue(await OptionInStockAsync(caramelOption), "caramel delivered, the choice is back");

        await WasteAsync(caramel, 3);
        Assert.IsFalse(await OptionInStockAsync(caramelOption));

        await SetRecipeAsync(menuItem, new { stockItemId = milk, quantity = 1m });
        Assert.IsTrue(await OptionInStockAsync(caramelOption), "the recipe no longer names the choice, so nothing keeps it off");
    }

    private sealed record LevelUse(int StockItemId, int UsedInRecipes, bool NeverStocked);
    private sealed record LineUse(int StockItemId, decimal Quantity, IReadOnlyList<int> OptionIds);
    private sealed record RecipeUse(int CatalogItemId, IReadOnlyList<LineUse> Lines);
    private sealed record Replaced(int Recipes, int Lines, IReadOnlyList<int> Skipped, bool Retired);

    [TestMethod]
    public async Task Another_item_takes_an_old_ones_place_in_every_recipe_it_can()
    {
        var beans = await AnItemAsync("Beans");
        var lavazza = await AnItemAsync("Lavazza");
        var latte = AMenuItem();
        var mocha = AMenuItem();
        const int extraShot = 4242;

        await ReceiveAsync(lavazza, 500);
        await SetRecipeAsync(latte, new { stockItemId = beans, quantity = 18m, slot = 1 }, new { stockItemId = beans, quantity = 7.5m, slot = 2, optionIds = new[] { extraShot } });
        // The mocha already takes Lavazza beside the old beans: moving it would take Lavazza twice
        await SetRecipeAsync(mocha, new { stockItemId = beans, quantity = 18m, slot = 1 }, new { stockItemId = lavazza, quantity = 7m, slot = 2 });

        var levels = await BackOffice.GetAsync<List<LevelUse>>(Url("/levels"));
        var old = levels.Single(l => l.StockItemId == beans);
        Assert.AreEqual(2, old.UsedInRecipes);
        Assert.IsTrue(old.NeverStocked, "used by two recipes, never received: the warning the list shows");
        Assert.IsFalse(levels.Single(l => l.StockItemId == lavazza).NeverStocked);

        var replaced = await BackOffice.PostAsync<Replaced>(Url($"/items/{beans}/replace"), new { replacementId = lavazza, retire = true });
        Assert.AreEqual(1, replaced.Recipes);
        Assert.AreEqual(2, replaced.Lines);
        CollectionAssert.AreEqual(new[] { mocha }, replaced.Skipped.ToArray());
        Assert.IsFalse(replaced.Retired, "the mocha still takes the old beans, so they stay");

        var moved = await BackOffice.GetAsync<RecipeUse>(Url($"/recipes/{latte}"));
        Assert.IsTrue(moved.Lines.All(l => l.StockItemId == lavazza));
        Assert.AreEqual(7.5m, moved.Lines.Single(l => l.OptionIds.Count == 1).Quantity, "the extra shot keeps its amount and its choice");
        var untouched = await BackOffice.GetAsync<RecipeUse>(Url($"/recipes/{mocha}"));
        Assert.IsTrue(untouched.Lines.Any(l => l.StockItemId == beans));

        // Counted in another unit: the amounts would not mean the same, so it is refused
        var grams = (await BackOffice.PostAsync<CreatedView>(Url("/items"), new { name = new { en = $"Sugar {Guid.NewGuid():N}"[..12], ar = "سكر" }, unit = "g", autoSoldOut = false })).Id;
        var (status, _) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/items/{beans}/replace"), new { replacementId = grams, retire = true });
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
    }

    private sealed record Undone(int Recipes);
    private sealed record Previous(DateTime SavedAt, string SavedBy, int Lines);

    [TestMethod]
    public async Task A_swap_made_by_mistake_is_undone_in_every_recipe_it_changed()
    {
        var beans = await AnItemAsync("Beans");
        var wrong = await AnItemAsync("Decaf");
        var latte = AMenuItem();
        var flat = AMenuItem();

        await SetRecipeAsync(latte, new { stockItemId = beans, quantity = 18m });
        await SetRecipeAsync(flat, new { stockItemId = beans, quantity = 20m });

        var replaced = await BackOffice.PostAsync<Replaced>(Url($"/items/{beans}/replace"), new { replacementId = wrong, retire = true });
        Assert.IsTrue(replaced.Retired);
        Assert.AreEqual(2, (await BackOffice.GetAsync<Undone>(Url($"/items/{beans}/replace"))).Recipes, "the retired item still offers its way back, toast or not");

        var undone = await BackOffice.PostAsync<Undone>(Url($"/items/{beans}/replace/undo"), new { });
        Assert.AreEqual(2, undone.Recipes);
        Assert.AreEqual(beans, (await BackOffice.GetAsync<RecipeUse>(Url($"/recipes/{latte}"))).Lines.Single().StockItemId);
        Assert.AreEqual(20m, (await BackOffice.GetAsync<RecipeUse>(Url($"/recipes/{flat}"))).Lines.Single().Quantity);

        var (again, why) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/items/{beans}/replace/undo"), new { });
        Assert.AreEqual(HttpStatusCode.BadRequest, again, "undone once");
        Assert.Contains("no replacement to undo", why);
        Assert.AreEqual(0, (await BackOffice.GetAsync<Undone>(Url($"/items/{beans}/replace"))).Recipes, "and offers nothing once undone");
    }

    [TestMethod]
    public async Task A_recipe_edited_or_removed_by_mistake_comes_back_as_it_was()
    {
        var milk = await AnItemAsync("Milk");
        var menuItem = AMenuItem();

        await SetRecipeAsync(menuItem, new { stockItemId = milk, quantity = 200m });
        await SetRecipeAsync(menuItem, new { stockItemId = milk, quantity = 2m });

        var previous = await BackOffice.GetAsync<Previous>(Url($"/recipes/{menuItem}/previous"));
        Assert.AreEqual("Admin", previous.SavedBy);

        var (back, detail) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/recipes/{menuItem}/previous/restore"), new { });
        Assert.AreEqual(HttpStatusCode.OK, back, detail);
        Assert.AreEqual(200m, (await BackOffice.GetAsync<RecipeUse>(Url($"/recipes/{menuItem}"))).Lines.Single().Quantity);

        // Tracking stopped by mistake: the recipe is not lost
        await BackOffice.RefusedAsync(HttpMethod.Delete, Url($"/recipes/{menuItem}"));
        (back, detail) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/recipes/{menuItem}/previous/restore"), new { });
        Assert.AreEqual(HttpStatusCode.OK, back, detail);
        Assert.AreEqual(200m, (await BackOffice.GetAsync<RecipeUse>(Url($"/recipes/{menuItem}"))).Lines.Single().Quantity);
    }

    [TestMethod]
    public async Task A_stock_item_made_by_mistake_is_deleted_only_while_nothing_knows_it()
    {
        var typo = await AnItemAsync("Mlik");
        var (deleted, detail) = await BackOffice.RefusedAsync(HttpMethod.Delete, Url($"/items/{typo}"));
        Assert.AreEqual(HttpStatusCode.OK, deleted, detail);
        Assert.IsFalse((await BackOffice.GetAsync<List<LevelUse>>(Url("/levels"))).Any(l => l.StockItemId == typo));

        var used = await AnItemAsync("Milk");
        await ReceiveAsync(used, 10);
        var (refused, why) = await BackOffice.RefusedAsync(HttpMethod.Delete, Url($"/items/{used}"));
        Assert.AreEqual(HttpStatusCode.BadRequest, refused);
        Assert.Contains("Retire it instead", why);
    }
}
