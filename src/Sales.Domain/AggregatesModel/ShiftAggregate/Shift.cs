#nullable enable
using Ninja.Sales.Domain.Events;

namespace Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;

/// <summary>
/// Shift aggregate root — one cashier's custody of the drawer: opened with a
/// counted float, fed by cash sales and pay-ins/outs, closed with a counted
/// total. The over/short against the expectation is the whole point: it is
/// computed once at close, from numbers the caller assembled, and frozen.
///
/// A shift never blocks selling — a settle with no open shift simply goes
/// unattributed rather than stopping service (docs/pos-plan.md Q4).
/// </summary>
public class Shift : Entity, IAggregateRoot
{
    public int BranchId { get; private set; }

    public ShiftStatus Status { get; private set; }

    public DateTime OpenedAt { get; private set; }

    public string OpenedBy { get; private set; } = string.Empty;

    /// <summary>The cashier's subject id, so Payroll can mark their attendance; null on shifts from before it was recorded.</summary>
    public string? OpenedByUserId { get; private set; }

    /// <summary>Cash counted into the drawer at open.</summary>
    public decimal OpeningFloat { get; private set; }

    public DateTime? ClosedAt { get; private set; }

    public string? ClosedBy { get; private set; }

    /// <summary>Cash counted in the drawer at close.</summary>
    public decimal? ClosingCount { get; private set; }

    /// <summary>
    /// What the drawer should have held at close:
    /// float + cash sales − change given − cash refunds + cash tab payments
    /// + cash part payments taken − cash part payments given back
    /// + pay-ins − pay-outs. Frozen at close.
    /// </summary>
    public decimal? ExpectedCash { get; private set; }

    /// <summary>Counted minus expected: positive = over, negative = short.</summary>
    public decimal? OverShort { get; private set; }

    private readonly List<CashMovement> _movements = [];
    public IReadOnlyCollection<CashMovement> Movements => _movements.AsReadOnly();

    public decimal GetPayInsTotal() => _movements.Where(m => m.Type == CashMovementType.PayIn && !m.IsVoided).Sum(m => m.Amount);

    public decimal GetPayOutsTotal() => _movements.Where(m => m.Type == CashMovementType.PayOut && !m.IsVoided).Sum(m => m.Amount);

    /// <summary>
    /// Whether the drawer was this shift's at that moment: opened by then and
    /// not yet closed. What a sale rung up offline checks before it is put
    /// on the shift it was rung up in.
    /// </summary>
    public bool WasOpenAt(DateTime at) => OpenedAt <= at && (ClosedAt is null || at < ClosedAt);

    protected Shift() { }

    public Shift(int branchId, decimal openingFloat, string openedBy, string? openedByUserId = null)
    {
        if (openingFloat < 0)
            throw new SalesDomainException("The opening float cannot be negative");

        if (string.IsNullOrWhiteSpace(openedBy))
            throw new SalesDomainException("A shift needs the cashier opening it");

        BranchId = branchId;
        Status = ShiftStatus.Open;
        OpeningFloat = openingFloat;
        OpenedAt = DateTime.UtcNow;
        OpenedBy = openedBy;
        OpenedByUserId = string.IsNullOrWhiteSpace(openedByUserId) ? null : openedByUserId;

        // The branch opens for business with the drawer: Tenant.API turns
        // the ordering and reservation flags on off this event
        AddDomainEvent(new ShiftOpenedDomainEvent(this));
    }

    public void AddMovement(CashMovementType type, decimal amount, string reason, string recordedBy,
        CashMovementKind kind = CashMovementKind.Other, int? employeeId = null, string? employeeName = null,
        int? supplierId = null, string? supplierName = null, int? partnerId = null, string? partnerName = null, int? categoryId = null)
    {
        EnsureOpen();

        var movement = new CashMovement(type, amount, reason, recordedBy, kind, employeeId, employeeName,
            supplierId, supplierName, partnerId, partnerName, categoryId);
        _movements.Add(movement);

        // Money handed to staff is Payroll's to account for, money for a
        // supplier, an expense or a partner is Finance's: either goes out
        // through the outbox with the movement
        if (movement.IsStaffPayOut)
            AddDomainEvent(new CashPaidOutToStaffDomainEvent(this, movement));
        else if (movement.IsFinanceMovement)
            AddDomainEvent(new CashMovedDomainEvent(this, movement));
    }

    /// <summary>
    /// Count the drawer and freeze the shift. The cash-sales and change
    /// figures come from the tickets stamped with this shift — the caller
    /// aggregates them; the shift owns the arithmetic and the verdict.
    /// </summary>
    public void Close(decimal closingCount, decimal cashPayments, decimal changeGiven, string closedBy, decimal cashRefunds = 0, decimal cashTabPayments = 0,
        decimal cashPartPayments = 0, decimal cashPartPaymentsReturned = 0)
    {
        EnsureOpen();

        if (closingCount < 0)
            throw new SalesDomainException("The closing count cannot be negative");

        if (string.IsNullOrWhiteSpace(closedBy))
            throw new SalesDomainException("A shift needs the cashier closing it");

        // Cash refunds left the drawer the way change did; cash taken
        // against a tab went in the way a sale did. Cash taken for part of
        // a bill still open went in when it was taken (cashPayments leaves
        // it out when that bill settles), and left again if it was given back.
        ExpectedCash = OpeningFloat + cashPayments - changeGiven - cashRefunds + cashTabPayments
            + cashPartPayments - cashPartPaymentsReturned + GetPayInsTotal() - GetPayOutsTotal();
        ClosingCount = closingCount;
        OverShort = closingCount - ExpectedCash;
        ClosedBy = closedBy;
        ClosedAt = DateTime.UtcNow;
        Status = ShiftStatus.Closed;

        // ...and closes with it: both flags go off again
        AddDomainEvent(new ShiftClosedDomainEvent(this));
    }

    /// <summary>What the float and the count were before the last correction, and who corrected them and why.</summary>
    public decimal? OpeningFloatWas { get; private set; }

    public decimal? ClosingCountWas { get; private set; }

    public DateTime? CorrectedAt { get; private set; }

    public string? CorrectedBy { get; private set; }

    public string? CorrectionReason { get; private set; }

    /// <summary>
    /// A pay-in or pay-out keyed wrong is taken back, on an open shift or a
    /// closed one. It stays in the list; a closed shift's expected cash and
    /// over/short move by it, since the drawer never held or lost that money.
    /// </summary>
    public CashMovement VoidMovement(int movementId, string reason, string by)
    {
        var movement = _movements.FirstOrDefault(m => m.Id == movementId)
            ?? throw new SalesDomainException("That cash movement is not on this shift.");

        movement.Void(reason, by);

        if (Status == ShiftStatus.Closed && ExpectedCash is { } expected)
        {
            ExpectedCash = expected + (movement.Type == CashMovementType.PayOut ? movement.Amount : -movement.Amount);
            OverShort = ClosingCount - ExpectedCash;
        }

        // Payroll or Finance posted it on someone's account: that goes with it
        if (movement.IsStaffPayOut || movement.IsFinanceMovement)
            AddDomainEvent(new CashMovementVoidedDomainEvent(this, movement));

        return movement;
    }

    /// <summary>
    /// The float or the count was keyed wrong. The first figures are kept
    /// beside the corrected ones; expected cash and over/short follow.
    /// </summary>
    public void Correct(decimal? openingFloat, decimal? closingCount, string reason, string by)
    {
        if (string.IsNullOrWhiteSpace(reason))
            throw new SalesDomainException("Correcting a shift needs a reason.");

        if (openingFloat is null && closingCount is null)
            throw new SalesDomainException("Say what to correct: the opening float or the closing count.");

        if (openingFloat < 0)
            throw new SalesDomainException("The opening float cannot be negative");

        if (closingCount < 0)
            throw new SalesDomainException("The closing count cannot be negative");

        if (closingCount is not null && Status != ShiftStatus.Closed)
            throw new SalesDomainException("This shift is still open: its drawer is counted when it closes.");

        if (openingFloat is { } newFloat && newFloat != OpeningFloat)
        {
            OpeningFloatWas ??= OpeningFloat;
            if (ExpectedCash is { } expected)
                ExpectedCash = expected + (newFloat - OpeningFloat);
            OpeningFloat = newFloat;
        }

        if (closingCount is { } newCount && newCount != ClosingCount)
        {
            ClosingCountWas ??= ClosingCount;
            ClosingCount = newCount;
        }

        if (Status == ShiftStatus.Closed)
            OverShort = ClosingCount - ExpectedCash;

        CorrectedAt = DateTime.UtcNow;
        CorrectedBy = by;
        CorrectionReason = reason.Trim();
    }

    /// <summary>
    /// A bill of this closed shift had its payment method put right after
    /// the count: the cash the drawer should have held moves by the
    /// difference, and the verdict with it. Noted as a correction.
    /// </summary>
    public void MoveExpectedCash(decimal by, string note, string correctedBy)
    {
        if (Status != ShiftStatus.Closed || ExpectedCash is not { } expected || by == 0)
            return;

        ExpectedCash = expected + by;
        OverShort = ClosingCount - ExpectedCash;
        CorrectedAt = DateTime.UtcNow;
        CorrectedBy = correctedBy;
        CorrectionReason = note;
    }

    /// <summary>
    /// Closed by mistake: the shift is open again as it was, and is counted
    /// afresh when it closes. The handler checks no later shift has opened.
    /// </summary>
    public void Reopen(string reason, string by)
    {
        if (Status != ShiftStatus.Closed)
            throw new SalesDomainException("This shift is already open.");

        if (string.IsNullOrWhiteSpace(reason))
            throw new SalesDomainException("Reopening a shift needs a reason.");

        ClosingCountWas ??= ClosingCount;
        Status = ShiftStatus.Open;
        ClosedAt = null;
        ClosedBy = null;
        ClosingCount = null;
        ExpectedCash = null;
        OverShort = null;
        CorrectedAt = DateTime.UtcNow;
        CorrectedBy = by;
        CorrectionReason = reason.Trim();

        // The branch is open for business again
        AddDomainEvent(new ShiftOpenedDomainEvent(this));
    }

    private void EnsureOpen()
    {
        if (Status != ShiftStatus.Open)
            throw new SalesDomainException($"Shift {Id} is closed and cannot change.");
    }
}
