#nullable enable
namespace Ninja.Inventory.Domain.AggregatesModel.PurchaseAggregate;

/// <summary>
/// Stock received into a branch: who it came from, what it cost, line by
/// line. Posted in one go and never edited: a receipt keyed wrong is voided
/// (it stays on the list, struck through, with who and why) and received
/// again. Its id is its number.
/// </summary>
public class Purchase : Entity, IAggregateRoot
{
    public int BranchId { get; private set; }

    public string? Supplier { get; private set; }

    /// <summary>Finance's supplier, when one was picked: the receipt then lands on their account.</summary>
    public int? SupplierId { get; private set; }

    public string? InvoiceRef { get; private set; }

    public string ReceivedBy { get; private set; } = string.Empty;

    public DateTime ReceivedAt { get; private set; }

    private readonly List<PurchaseLine> _lines = new();
    public IReadOnlyCollection<PurchaseLine> Lines => _lines.AsReadOnly();

    public decimal Total => _lines.Sum(l => l.Total);

    public DateTime? VoidedAt { get; private set; }

    public string? VoidedBy { get; private set; }

    public string? VoidReason { get; private set; }

    public bool IsVoided => VoidedAt is not null;

    protected Purchase() { }

    public static Purchase Receive(int branchId, string? supplier, string? invoiceRef, IEnumerable<PurchaseLine> lines, string receivedBy, int? supplierId = null)
    {
        var list = lines.ToList();

        if (list.Count == 0)
            throw new InventoryDomainException("A receipt needs at least one line.");

        if (list.GroupBy(l => l.StockItemId).Any(g => g.Count() > 1))
            throw new InventoryDomainException("A receipt lists each stock item once.");

        if (string.IsNullOrWhiteSpace(receivedBy))
            throw new InventoryDomainException("A receipt needs whoever received it.");

        var purchase = new Purchase
        {
            BranchId = branchId,
            Supplier = string.IsNullOrWhiteSpace(supplier) ? null : supplier.Trim(),
            SupplierId = supplierId > 0 ? supplierId : null,
            InvoiceRef = string.IsNullOrWhiteSpace(invoiceRef) ? null : invoiceRef.Trim(),
            ReceivedBy = receivedBy,
            ReceivedAt = DateTime.UtcNow,
        };
        purchase._lines.AddRange(list);
        return purchase;
    }

    /// <summary>Takes the receipt back. The caller posts the stock and tells Finance; this is the mark on the paper.</summary>
    public void Void(string reason, string by)
    {
        if (IsVoided)
            throw new InventoryDomainException("This receipt is already voided.");

        if (string.IsNullOrWhiteSpace(reason))
            throw new InventoryDomainException("Voiding a receipt needs a reason.");

        VoidedAt = DateTime.UtcNow;
        VoidedBy = by;
        VoidReason = reason.Trim();
    }
}
