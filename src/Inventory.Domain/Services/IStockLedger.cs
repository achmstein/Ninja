#nullable enable
using Ninja.Inventory.Domain.AggregatesModel.LedgerAggregate;

namespace Ninja.Inventory.Domain.Services;

/// <summary>
/// A movement about to be posted. <paramref name="UnitCost"/> is what a base
/// unit cost, for a receipt or an opening-stock adjustment; null keeps the
/// branch's average. <paramref name="OccurredAt"/> is when it happened, when
/// that is not now (a late sale, a sale given back on its own day).
/// <paramref name="Voids"/> marks the movement that takes an earlier one
/// back: going out, it may carry the cost the stock came in at, and the
/// average is worked back to what it was without that stock.
/// </summary>
public record MovementDraft(
    int StockItemId,
    MovementType Type,
    decimal Quantity,
    string? Reference = null,
    string? Reason = null,
    decimal? UnitCost = null,
    DateTime? OccurredAt = null,
    bool Voids = false);

/// <summary>
/// What posting did to one level: the figures before and after. A draft
/// that was dropped before posting (a replayed sale already absorbed by a
/// later count) reports no change and is not in the list.
/// </summary>
public record LevelChange(int StockItemId, decimal Pre, decimal Post, decimal? ReorderLevel, decimal AvgUnitCost);

/// <summary>
/// The only way stock moves. Posts the drafts as movements, moves the levels
/// under a row lock, and reports each change so the caller can tell the
/// menu and the back office. Runs inside the caller's transaction.
/// </summary>
public interface IStockLedger
{
    Task<IReadOnlyList<LevelChange>> PostAsync(int branchId, IReadOnlyList<MovementDraft> drafts, string actor);

    /// <summary>Whether any movement carries this reference: the redelivery guard.</summary>
    Task<bool> HasReferenceAsync(string reference);

    /// <summary>Marks every movement under the reference as taken back.</summary>
    Task MarkVoidAsync(string reference);

    /// <summary>Marks one movement as taken back.</summary>
    Task MarkVoidAsync(int movementId);

    Task<StockMovement?> GetAsync(int movementId);

    /// <summary>Drops the empty shelf rows of an item that never moved, before it is deleted.</summary>
    Task ForgetAsync(int stockItemId);

    /// <summary>
    /// After a void: an item nothing prices any more (no receipt, no opening
    /// price, no correction left standing) goes back to having no cost, so
    /// the next count or receipt can give it one.
    /// </summary>
    Task ClearCostWhereUnpricedAsync(int branchId, IEnumerable<int> stockItemIds);

    /// <summary>
    /// Puts what a base unit of the item is worth at the branch right by hand,
    /// and writes it down: a movement of no stock, with the reason. Answers
    /// the average it replaced.
    /// </summary>
    Task<decimal> SetCostAsync(int branchId, int stockItemId, decimal unitCost, string reason, string actor);

    /// <summary>The movements a document posted (an order's sale, one per ingredient).</summary>
    Task<IReadOnlyList<StockMovement>> GetByReferenceAsync(string reference);

    /// <summary>Every movement filed under a reference that starts so: an order's partial releases, all of them.</summary>
    Task<IReadOnlyList<StockMovement>> GetByReferencePrefixAsync(string prefix);

    /// <summary>The branch's current on-hand figures for these items (0 when never moved).</summary>
    Task<Dictionary<int, decimal>> GetOnHandAsync(int branchId, IEnumerable<int> stockItemIds);

    /// <summary>Which of these items the branch has ever had a movement of: received, counted, sold.</summary>
    /// <summary>Whether the item has ever moved at any branch: its history is in the unit it had then.</summary>
    Task<bool> HasEverMovedAsync(int stockItemId);

    Task<HashSet<int>> GetEverMovedAsync(int branchId, IEnumerable<int> stockItemIds);

    /// <summary>
    /// Gives each of these items its cost at the branch where it has none
    /// (never received, or counted before anybody said what it cost), and
    /// returns the ones it did with the cost they now carry. An item that has
    /// a cost keeps it: a count is not a delivery.
    /// </summary>
    Task<Dictionary<int, decimal>> SetCostWhereNoneAsync(int branchId, IReadOnlyDictionary<int, decimal> unitCosts);

    Task SetReorderLevelAsync(int branchId, int stockItemId, decimal? reorderLevel);

    /// <summary>When each of these items was last counted at the branch; absent when never.</summary>
    Task<Dictionary<int, DateTime>> GetLastCountedAtAsync(int branchId, IEnumerable<int> stockItemIds);

    /// <summary>
    /// Recompute every level of the branch from its movements. The ledger is
    /// the truth; this is the repair when a level and its history disagree.
    /// Returns how many levels changed.
    /// </summary>
    Task<int> RebuildAsync(int branchId);
}
