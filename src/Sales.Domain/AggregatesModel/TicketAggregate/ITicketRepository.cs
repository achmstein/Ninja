#nullable enable
namespace Ninja.Sales.Domain.AggregatesModel.TicketAggregate;

public interface ITicketRepository : IRepository<Ticket>
{
    Ticket Add(Ticket ticket);

    /// <summary>Delete a discarded ticket outright — see <see cref="Ticket.Discard"/>.</summary>
    void Remove(Ticket ticket);

    Task<Ticket?> GetAsync(int ticketId);

    /// <summary>The open ticket billing a room session, if one exists.</summary>
    Task<Ticket?> FindOpenBySessionAsync(int sessionId);

    /// <summary>The open ticket accumulating for a place (a table with no clock running), if one exists.</summary>
    Task<Ticket?> FindOpenByPlaceAsync(int placeId, int branchId);

    /// <summary>
    /// The open ticket at a room — the newest, should the last stay's bill
    /// still sit unsettled beside the running one's. For a confirmed order
    /// that names the room but no stay (the customer scanned its sticker and
    /// ordered before the clock started, or after it stopped), so it still
    /// lands on the room's bill, not a counter tab.
    /// </summary>
    Task<Ticket?> FindOpenRoomAsync(int placeId, int branchId);

    /// <summary>
    /// The open counter ticket in a branch that already carries lines for a
    /// customer — by account, or by guest id for a guest — so a second
    /// order-ahead before they pay joins the first instead of opening a new
    /// tab. Null when they have none open (or nobody was identified).
    /// </summary>
    Task<Ticket?> FindOpenCounterForCustomerAsync(int branchId, string? customerId, string? guestId);

    /// <summary>Every open ticket with a line for this customer's account, in any branch.</summary>
    Task<IReadOnlyCollection<Ticket>> FindOpenWithCustomerAsync(string customerId);

    /// <summary>
    /// Whether any ticket already carries a confirmed order's lines — the
    /// dedupe for a redelivered confirmation, across tickets because the
    /// lines may have moved since they first landed.
    /// </summary>
    Task<bool> HasOrderAsync(int orderId);

    /// <summary>
    /// Every ticket carrying a confirmed order's lines — normally one, more
    /// when some of them were moved onto another bill since they landed.
    /// </summary>
    Task<IReadOnlyCollection<Ticket>> FindByOrderAsync(int orderId);

    Receipt AddReceipt(Receipt receipt);

    /// <summary>Detach a receipt that lost the numbering race, before retrying.</summary>
    void RemoveReceipt(Receipt receipt);

    /// <summary>Highest receipt number issued for a branch so far (0 when none).</summary>
    Task<int> GetLastReceiptNumberAsync(int branchId);

    Task<Receipt?> FindReceiptByTicketAsync(int ticketId);

    /// <summary>The branch's rules, or <see cref="PricingRules.None"/> when it never set any.</summary>
    Task<PricingRules> GetPricingRulesAsync(int branchId);

    Task<BranchPricing?> FindPricingAsync(int branchId);

    BranchPricing AddPricing(BranchPricing pricing);

    Refund AddRefund(Refund refund);

    /// <summary>Detach a credit note that lost the numbering race, before retrying.</summary>
    void RemoveRefund(Refund refund);

    /// <summary>Highest credit note number issued for a branch so far (0 when none).</summary>
    Task<int> GetLastRefundNumberAsync(int branchId);

    Task<IReadOnlyCollection<Refund>> GetRefundsForTicketAsync(int ticketId);

    /// <summary>The credit note, voided or not, tracked for a change.</summary>
    Task<Refund?> GetRefundAsync(int refundId);
}
