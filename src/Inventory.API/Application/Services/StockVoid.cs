#nullable enable
namespace Ninja.Inventory.API.Application.Services;

/// <summary>
/// Takes movements back: each is posted again the other way round, dated
/// when the original happened, so every sum nets to nothing on its own day.
/// Stock that came in at a price of its own leaves at that price and the
/// average returns to what it was without it; stock that went out comes
/// back at the cost it left at. Where the item has been counted since, the
/// count already made the shelf right, mistake and all: the void then
/// changes what the difference is called (a wrong receipt, not stock lost)
/// and leaves the quantity the count found. Runs inside the caller's
/// transaction; the caller marks the originals void.
/// </summary>
public interface IStockVoid
{
    Task PostAsync(int branchId, IReadOnlyList<StockMovement> originals, string reason, string by);
}

public class StockVoid(IStockLedger ledger, IStockPostingService posting) : IStockVoid
{
    public static string ReferenceFor(StockMovement original)
        => original.Reference is null ? $"movement:{original.Id}:void" : $"{original.Reference}:void";

    public async Task PostAsync(int branchId, IReadOnlyList<StockMovement> originals, string reason, string by)
    {
        var lastCountedAt = await ledger.GetLastCountedAtAsync(branchId, originals.Select(m => m.StockItemId));
        var drafts = new List<MovementDraft>();

        foreach (var original in originals.Where(m => !m.IsVoid && m.Quantity != 0))
        {
            var reference = ReferenceFor(original);

            // In at its own price: out at that price. Out: back in at the cost it left at.
            // In at the average (put back by hand): out at the average
            var cameWithCost = original.PricedOnEntry || original.Type is MovementType.Purchase or MovementType.TransferIn;
            decimal? cost = original.Quantity < 0 || cameWithCost ? original.UnitCost : null;

            drafts.Add(new MovementDraft(original.StockItemId, original.Type, -original.Quantity, reference, reason,
                UnitCost: cost, OccurredAt: original.OccurredAt, Voids: true));

            if (original.Type != MovementType.Count
                && lastCountedAt.TryGetValue(original.StockItemId, out var countedAt) && countedAt > original.OccurredAt)
            {
                drafts.Add(new MovementDraft(original.StockItemId, MovementType.Count, original.Quantity, $"{reference}:count",
                    "Counted since: the count had already allowed for it", OccurredAt: countedAt));
            }
        }

        if (drafts.Count > 0)
            await posting.PostAsync(branchId, drafts, by);
    }
}
