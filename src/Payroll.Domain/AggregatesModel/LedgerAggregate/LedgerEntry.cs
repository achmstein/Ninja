#nullable enable
namespace Ninja.Payroll.Domain.AggregatesModel.LedgerAggregate;

/// <summary>
/// One line of what the business owes an employee or has given them. Append
/// only; the balance is the sum. An advance is money already handed over,
/// so it lowers what is due without anyone doing arithmetic.
/// </summary>
public class LedgerEntry : Entity, IAggregateRoot
{
    public int EmployeeId { get; private set; }

    public LedgerEntryType Type { get; private set; }

    /// <summary>Always positive; the type says which way it goes.</summary>
    public decimal Amount { get; private set; }

    /// <summary>The day the line belongs to: the advance was handed over, the period ended.</summary>
    public DateOnly Date { get; private set; }

    public string? Note { get; private set; }

    /// <summary>What produced it (payslip:{id}, shift:{id}:movement:{id}); unique, so nothing posts twice.</summary>
    public string? Reference { get; private set; }

    public LedgerSource Source { get; private set; }

    public string RecordedBy { get; private set; } = string.Empty;

    public DateTime RecordedAt { get; private set; }

    public DateTime? VoidedAt { get; private set; }

    public string? VoidedBy { get; private set; }

    public string? VoidReason { get; private set; }

    public bool IsVoided => VoidedAt is not null;

    protected LedgerEntry() { }

    public LedgerEntry(int employeeId, LedgerEntryType type, decimal amount, DateOnly date, string? note, string recordedBy,
        LedgerSource source = LedgerSource.Manual, string? reference = null)
    {
        if (employeeId <= 0)
            throw new PayrollDomainException("A ledger line needs the employee it is for.");

        if (amount <= 0)
            throw new PayrollDomainException("A ledger line needs a positive amount.");

        EmployeeId = employeeId;
        Type = type;
        Amount = amount;
        Date = date;
        Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        Reference = reference;
        Source = source;
        RecordedBy = recordedBy;
        RecordedAt = DateTime.UtcNow;
    }

    public static bool Credits(LedgerEntryType type) => type is LedgerEntryType.Earned or LedgerEntryType.Bonus;

    /// <summary>The line's effect on the balance: what the business owes goes up or down.</summary>
    public decimal Signed => IsVoided ? 0 : Credits(Type) ? Amount : -Amount;

    /// <summary>
    /// Keyed wrong: taken back with the reason. The line stays on the
    /// account, struck through, and counts for nothing. A line that holds a
    /// reference gives it up (<paramref name="freedReference"/>), so what
    /// produced it can post again.
    /// </summary>
    public void Void(string reason, string by, string? freedReference = null)
    {
        if (IsVoided)
            throw new PayrollDomainException("This line is already voided.");

        if (string.IsNullOrWhiteSpace(reason))
            throw new PayrollDomainException("Voiding a line needs a reason.");

        VoidedAt = DateTime.UtcNow;
        VoidedBy = by;
        VoidReason = reason.Trim();
        if (freedReference is not null)
            Reference = freedReference;
    }
}
