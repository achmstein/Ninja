using System.Net;
using Ninja.Testing;

namespace Ninja.Sales.FunctionalTests;

/// <summary>What the apps read off the wire; named here so a change in the API's shape fails a test.</summary>
public record ShiftView(int Id, int BranchId, string Status, decimal OpeningFloat, decimal? ClosingCount, decimal? ExpectedCash, decimal? OverShort, string OpenedBy, DateTime OpenedAt, DateTime? ClosedAt, List<MovementView> Movements,
    decimal? OpeningFloatWas = null, decimal? ClosingCountWas = null, string? CorrectionReason = null);
public record MovementView(string Kind, decimal Amount, string? Reason, int Id = 0, string? VoidReason = null);
public record OpenedShiftView(int ShiftId);

/// <summary>
/// The drawer's day: opened with a float, cash in and out during service,
/// counted and closed — and one shift at a time per counter.
/// </summary>
[TestClass]
public sealed class ShiftScenarios
{
    private const string Shifts = "/api/shifts";
    private const string Version = "api-version=1.0";

    // Each scenario runs its own counter, so one shift's day is not another's
    private static int _nextBranch = 100;
    private static int NewBranch() => Interlocked.Increment(ref _nextBranch);

    private static Caller TillAt(int branch) => Suite.Sales.As(Persona.Cashier(branch), branch);

    private static string Url(string tail = "") => $"{Shifts}{tail}?{Version}";

    [TestMethod]
    public async Task A_drawer_is_opened_with_a_float_and_is_the_counters_current_shift()
    {
        var branch = NewBranch();
        var till = TillAt(branch);

        var opened = await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 500m });

        var current = await till.GetAsync<ShiftView>(Url("/current"));
        Assert.AreEqual(opened.ShiftId, current.Id);
        Assert.AreEqual(branch, current.BranchId);
        Assert.AreEqual("Open", current.Status);
        Assert.AreEqual(500m, current.OpeningFloat);
        Assert.IsNotNull(current.OpenedBy, "the drawer knows who opened it");
    }

    [TestMethod]
    public async Task A_closed_shift_keyed_wrong_is_put_right_by_a_manager()
    {
        var branch = NewBranch();
        var till = TillAt(branch);
        var manager = Suite.Sales.As(Persona.Owner(branch), branch);
        var shift = await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 1000m });

        // A pay-out keyed twice, and a count keyed with two digits swapped
        await till.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements"), new { type = 1, kind = 0, amount = 150m, reason = "Ice" });
        await till.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements"), new { type = 1, kind = 0, amount = 150m, reason = "Ice" });
        var closed = await till.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/close"), new { closingCount = 580m });
        Assert.AreEqual(-120m, closed.OverShort, "seven hundred expected, five hundred and eighty keyed");

        // The cashier cannot put it right alone
        var twice = closed.Movements.Last().Id;
        var (byCashier, _) = await till.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements/{twice}/void"), new { reason = "Keyed twice" });
        Assert.AreEqual(HttpStatusCode.Forbidden, byCashier);

        var (noReason, _) = await manager.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements/{twice}/void"), new { reason = "" });
        Assert.AreEqual(HttpStatusCode.BadRequest, noReason);

        var voided = await manager.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/movements/{twice}/void"), new { reason = "Keyed twice" });
        Assert.AreEqual(850m, voided.ExpectedCash, "the second pay-out never left the drawer");
        Assert.AreEqual(-270m, voided.OverShort);
        Assert.AreEqual("Keyed twice", voided.Movements.Single(m => m.Id == twice).VoidReason, "and it stays on the shift, marked");

        var (again, _) = await manager.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements/{twice}/void"), new { reason = "Again" });
        Assert.AreEqual(HttpStatusCode.BadRequest, again);

        var corrected = await manager.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/correct"), new { reason = "Counted 850, keyed 580", closingCount = 850m });
        Assert.AreEqual(0m, corrected.OverShort);
        Assert.AreEqual(580m, corrected.ClosingCountWas, "what was first keyed is kept beside it");
        Assert.AreEqual("Counted 850, keyed 580", corrected.CorrectionReason);

        // The float was really 900
        var floated = await manager.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/correct"), new { reason = "Float was 900", openingFloat = 900m });
        Assert.AreEqual(750m, floated.ExpectedCash);
        Assert.AreEqual(100m, floated.OverShort);
        Assert.AreEqual(1000m, floated.OpeningFloatWas);
    }

    [TestMethod]
    public async Task A_shift_closed_by_mistake_is_opened_again_until_the_next_one_opens()
    {
        var branch = NewBranch();
        var till = TillAt(branch);
        var manager = Suite.Sales.As(Persona.Owner(branch), branch);
        var shift = await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 300m });
        await till.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/close"), new { closingCount = 300m });

        var reopened = await manager.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/reopen"), new { reason = "Closed at lunch by mistake" });
        Assert.AreEqual("Open", reopened.Status);
        Assert.IsNull(reopened.ClosedAt);
        Assert.AreEqual(shift.ShiftId, (await till.GetAsync<ShiftView>(Url("/current"))).Id, "it is the counter's shift again");

        // Closed properly, and the next one opened: now it stays closed
        await till.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/close"), new { closingCount = 300m });
        await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 300m });
        var (late, why) = await manager.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/reopen"), new { reason = "Too late" });
        Assert.AreEqual(HttpStatusCode.BadRequest, late);
        Assert.Contains("Another shift has opened", why);
    }

    [TestMethod]
    public async Task A_counter_runs_one_shift_at_a_time()
    {
        var branch = NewBranch();
        var till = TillAt(branch);
        await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 200m });

        var (again, detail) = await till.RefusedAsync(HttpMethod.Post, Url("/open"), new { openingFloat = 200m });

        Assert.AreNotEqual(HttpStatusCode.OK, again, "a second drawer at the same counter is a mistake, not a shift");
        Assert.IsTrue(detail.Length > 0, "and the till is told why");
    }

    [TestMethod]
    public async Task Cash_goes_in_and_out_during_a_service_and_the_count_at_the_end_says_how_it_went()
    {
        var branch = NewBranch();
        var till = TillAt(branch);
        var shift = await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 1000m });

        // A supplier paid out of the drawer during the service
        var (paid, detail) = await till.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements"), new { type = 1, kind = 1, amount = 150m, reason = "Milk from the grocer" });
        Assert.AreEqual(HttpStatusCode.OK, paid, detail);

        var closed = await till.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/close"), new { closingCount = 850m });

        Assert.AreEqual("Closed", closed.Status);
        Assert.AreEqual(850m, closed.ClosingCount);
        Assert.IsNotNull(closed.ClosedAt);
        Assert.AreEqual(0m, closed.OverShort, "a thousand in, a hundred and fifty out, eight hundred and fifty counted");

        var history = await till.GetAsync<List<ShiftView>>(Url());
        Assert.IsTrue(history.Any(s => s.Id == shift.ShiftId), "a closed shift is on the day's record");
    }

    [TestMethod]
    public async Task A_short_drawer_says_how_short()
    {
        var branch = NewBranch();
        var till = TillAt(branch);
        var shift = await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 1000m });

        var closed = await till.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/close"), new { closingCount = 980m });

        Assert.AreEqual(-20m, closed.OverShort, "twenty missing is twenty missing");
    }

    [TestMethod]
    public async Task A_closed_drawer_takes_nothing_more()
    {
        var branch = NewBranch();
        var till = TillAt(branch);
        var shift = await till.PostAsync<OpenedShiftView>(Url("/open"), new { openingFloat = 100m });
        await till.PostAsync<ShiftView>(Url($"/{shift.ShiftId}/close"), new { closingCount = 100m });

        var (movement, _) = await till.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/movements"), new { type = 1, kind = 1, amount = 10m, reason = "Too late" });
        Assert.AreNotEqual(HttpStatusCode.OK, movement);

        var (close, _) = await till.RefusedAsync(HttpMethod.Post, Url($"/{shift.ShiftId}/close"), new { closingCount = 100m });
        Assert.AreNotEqual(HttpStatusCode.OK, close, "a drawer is closed once");
    }

    [TestMethod]
    public async Task The_drawer_is_the_tills_and_nobody_elses()
    {
        var customer = Suite.Sales.As(Persona.Customer(), Suite.Branch);

        foreach (var (method, path, body) in new (HttpMethod, string, object?)[]
        {
            (HttpMethod.Get, Url("/current"), null),
            (HttpMethod.Post, Url("/open"), new { openingFloat = 1m }),
            (HttpMethod.Get, Url(), null),
        })
        {
            var (status, _) = await customer.RefusedAsync(method, path, body);
            Assert.AreEqual(HttpStatusCode.Forbidden, status, $"{method} {path}");
        }
    }
}
