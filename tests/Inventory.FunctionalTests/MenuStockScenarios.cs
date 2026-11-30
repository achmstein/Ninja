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
}
