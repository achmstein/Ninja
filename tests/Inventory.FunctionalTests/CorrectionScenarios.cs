using System.Net;
using Ninja.Testing;

namespace Ninja.Inventory.FunctionalTests;

public record VoidedPaperView(int Id, DateTime? VoidedAt, string? VoidedBy, string? VoidReason);

/// <summary>
/// Everybody keys something wrong sooner or later. What the storeroom wrote
/// down by mistake is taken back, with a reason: the shelf, its cost and
/// the ledger are as they were, and the mistake stays on the page, marked.
/// </summary>
[TestClass]
public sealed class CorrectionScenarios
{
    private const string Version = "api-version=1.0";
    private const int Other = 2;

    private static Caller At(int branch) => Suite.Inventory.As(Persona.Admin(branch), branch);
    private static Caller BackOffice => At(Suite.Branch);

    private static string Url(string tail) => $"/api/inventory{tail}?{Version}";

    private static async Task<int> AnItemAsync(string name, string unit = "kg")
        => (await BackOffice.PostAsync<CreatedView>(Url("/items"), new
        {
            name = new { en = $"{name} {Guid.NewGuid():N}"[..(name.Length + 6)], ar = name },
            unit,
            autoSoldOut = false,
        })).Id;

    private static Task ReceiveAsync(Caller books, int id, decimal quantity, decimal unitCost)
        => books.PostAsync<CreatedView>(Url("/purchases"), new { supplier = "The grocer", lines = new[] { new { stockItemId = id, quantity, unitCost } } });

    private static async Task<LevelView> LevelAsync(Caller books, int id)
        => (await books.GetAsync<List<LevelView>>(Url("/levels"))).Single(l => l.StockItemId == id);

    private static async Task<List<MovementView>> LedgerAsync(int id)
        => (await BackOffice.GetAsync<PageView<MovementView>>($"/api/inventory/movements?stockItemId={id}&{Version}")).Items;

    private static async Task OkAsync(Caller books, HttpMethod method, string url, object body)
    {
        var (status, detail) = await books.RefusedAsync(method, url, body);
        Assert.AreEqual(HttpStatusCode.OK, status, detail);
    }

    [TestMethod]
    public async Task A_count_keyed_wrong_is_taken_back_unless_the_shelf_was_counted_again()
    {
        var id = await AnItemAsync("Rice");
        await ReceiveAsync(BackOffice, id, 10m, 20m);

        var slipped = await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Monday", lines = new[] { new { stockItemId = id, counted = 1m } } });
        Assert.AreEqual(1m, (await LevelAsync(BackOffice, id)).OnHand, "ten keyed as one");

        await OkAsync(BackOffice, HttpMethod.Post, Url($"/counts/{slipped.Id}/void"), new { reason = "Keyed 1 for 10" });

        Assert.AreEqual(10m, (await LevelAsync(BackOffice, id)).OnHand, "the shelf is as it was before the count");
        var paper = await BackOffice.GetAsync<VoidedPaperView>(Url($"/counts/{slipped.Id}"));
        Assert.IsNotNull(paper.VoidedAt, "and the count stays on the list, marked");
        Assert.AreEqual("Keyed 1 for 10", paper.VoidReason);

        // Two counts: the first is no longer the last word on the shelf
        var first = await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Tuesday", lines = new[] { new { stockItemId = id, counted = 7m } } });
        await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Wednesday", lines = new[] { new { stockItemId = id, counted = 8m } } });

        var (late, why) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/counts/{first.Id}/void"), new { reason = "Too late" });
        Assert.AreEqual(HttpStatusCode.BadRequest, late);
        Assert.Contains("counted again", why);
        Assert.AreEqual(8m, (await LevelAsync(BackOffice, id)).OnHand, "the later count stands");
    }

    [TestMethod]
    public async Task Waste_keyed_wrong_is_taken_back()
    {
        var id = await AnItemAsync("Milk", "l");
        await ReceiveAsync(BackOffice, id, 20m, 30m);
        await OkAsync(BackOffice, HttpMethod.Post, Url("/movements"), new { stockItemId = id, type = 2, quantity = 5m, reason = "Wrong item" });

        var waste = (await LedgerAsync(id)).Single(m => m.Type == "Waste");
        var (noReason, _) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/movements/{waste.Id}/void"), new { reason = "" });
        Assert.AreEqual(HttpStatusCode.BadRequest, noReason);

        await OkAsync(BackOffice, HttpMethod.Post, Url($"/movements/{waste.Id}/void"), new { reason = "It was the cream" });

        var level = await LevelAsync(BackOffice, id);
        Assert.AreEqual(20m, level.OnHand, "the five litres are back");
        Assert.AreEqual(30m, level.AvgUnitCost, "at the cost they left at");

        var both = (await LedgerAsync(id)).Where(m => m.Type == "Waste").ToList();
        Assert.HasCount(2, both, "both lines stay");
        Assert.IsTrue(both.All(m => m.IsVoid));
        Assert.AreEqual(0m, both.Sum(m => m.Quantity));

        var (twice, _) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/movements/{waste.Id}/void"), new { reason = "Again" });
        Assert.AreEqual(HttpStatusCode.BadRequest, twice);

        // A receipt's own movement is not taken back on its own
        var receipt = (await LedgerAsync(id)).Single(m => m.Type == "Purchase");
        var (notByHand, where) = await BackOffice.RefusedAsync(HttpMethod.Post, Url($"/movements/{receipt.Id}/void"), new { reason = "Wrong door" });
        Assert.AreEqual(HttpStatusCode.BadRequest, notByHand);
        Assert.Contains("from its own page", where);
    }

    [TestMethod]
    public async Task A_mistake_the_shelf_was_counted_after_changes_its_name_not_the_shelf()
    {
        var id = await AnItemAsync("Flour");
        await ReceiveAsync(BackOffice, id, 20m, 10m);
        await OkAsync(BackOffice, HttpMethod.Post, Url("/movements"), new { stockItemId = id, type = 2, quantity = 4m, reason = "Never happened" });

        // The count finds what is really there: the waste was never thrown away
        await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Friday", lines = new[] { new { stockItemId = id, counted = 20m } } });
        Assert.AreEqual(20m, (await LevelAsync(BackOffice, id)).OnHand);

        var waste = (await LedgerAsync(id)).Single(m => m.Type == "Waste");
        await OkAsync(BackOffice, HttpMethod.Post, Url($"/movements/{waste.Id}/void"), new { reason = "Never happened" });

        Assert.AreEqual(20m, (await LevelAsync(BackOffice, id)).OnHand, "the count had already put the shelf right; taking the waste back does not add it twice");
        var ledger = await LedgerAsync(id);
        Assert.AreEqual(0m, ledger.Where(m => m.Type == "Waste").Sum(m => m.Quantity), "the waste is gone from the books");
        Assert.AreEqual(0m, ledger.Where(m => m.Type == "Count").Sum(m => m.Quantity), "and so is the stock the count thought it had found");
    }

    [TestMethod]
    public async Task A_transfer_to_the_wrong_branch_is_taken_back_from_where_it_was_sent()
    {
        // Stock goes between branches on the owner's word (or an admin of both)
        var owner = Suite.Inventory.As(Persona.Owner(Suite.Branch), Suite.Branch);
        var id = await AnItemAsync("Cups", "pcs");
        await ReceiveAsync(owner, id, 10m, 50m);

        var sent = await owner.PostAsync<CreatedView>(Url($"/transfers/to/{Other}"), new { note = "Meant for the other one", lines = new[] { new { stockItemId = id, quantity = 4m } } });
        Assert.AreEqual(6m, (await LevelAsync(owner, id)).OnHand);
        Assert.AreEqual(4m, (await LevelAsync(Suite.Inventory.As(Persona.Owner(Other), Other), id)).OnHand);

        await OkAsync(owner, HttpMethod.Post, Url($"/transfers/{sent.Id}/void"), new { reason = "Wrong branch" });

        var here = await LevelAsync(owner, id);
        Assert.AreEqual(10m, here.OnHand, "back where it came from");
        Assert.AreEqual(50m, here.AvgUnitCost);
        Assert.AreEqual(0m, (await LevelAsync(Suite.Inventory.As(Persona.Owner(Other), Other), id)).OnHand, "and off the other branch's shelf, without anyone there sending it");
        Assert.IsNotNull((await owner.GetAsync<VoidedPaperView>(Url($"/transfers/{sent.Id}"))).VoidedAt);
    }

    [TestMethod]
    public async Task A_cost_left_wrong_is_put_right_by_hand_with_a_reason()
    {
        var id = await AnItemAsync("Tea");
        await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Opening", lines = new[] { new { stockItemId = id, counted = 10m, unitCost = 5000m } } });
        Assert.AreEqual(5000m, (await LevelAsync(BackOffice, id)).AvgUnitCost, "the opening price, keyed with two noughts too many");

        var (noReason, _) = await BackOffice.RefusedAsync(HttpMethod.Put, Url($"/items/{id}/cost"), new { unitCost = 50m, reason = " " });
        Assert.AreEqual(HttpStatusCode.BadRequest, noReason);

        await OkAsync(BackOffice, HttpMethod.Put, Url($"/items/{id}/cost"), new { unitCost = 50m, reason = "Opening price was 50" });

        var level = await LevelAsync(BackOffice, id);
        Assert.AreEqual(50m, level.AvgUnitCost);
        Assert.AreEqual(10m, level.OnHand, "no stock moved");
        Assert.AreEqual("Opening price was 50", (await LedgerAsync(id)).Single(m => m.Type == "CostCorrection").Reason, "and the ledger says who changed it and why");
    }

    [TestMethod]
    public async Task A_price_a_voided_count_gave_goes_with_it()
    {
        var id = await AnItemAsync("Salt");
        var opening = await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Opening", lines = new[] { new { stockItemId = id, counted = 10m, unitCost = 999m } } });

        await OkAsync(BackOffice, HttpMethod.Post, Url($"/counts/{opening.Id}/void"), new { reason = "Wrong price" });
        Assert.AreEqual(0m, (await LevelAsync(BackOffice, id)).AvgUnitCost, "nothing prices it any more");

        await BackOffice.PostAsync<CreatedView>(Url("/counts"), new { note = "Opening again", lines = new[] { new { stockItemId = id, counted = 10m, unitCost = 9m } } });
        Assert.AreEqual(9m, (await LevelAsync(BackOffice, id)).AvgUnitCost, "so the count that follows gives it the right one");
    }
}
