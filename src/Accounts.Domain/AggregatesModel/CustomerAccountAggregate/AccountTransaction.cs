using Ninja.Accounts.Domain.Exceptions;
using Ninja.Accounts.Domain.SeedWork;

namespace Ninja.Accounts.Domain.AggregatesModel.CustomerAccountAggregate;

public class AccountTransaction : Entity
{
    public int CustomerAccountId { get; private set; }
    public TransactionType Type { get; private set; }
    public decimal Amount { get; private set; }
    public string? Description { get; private set; }
    public string RecordedBy { get; private set; }
    public DateTime CreatedAt { get; private set; }

    /// <summary>
    /// What outside the ledger this transaction settles (e.g. "sales-ticket:42").
    /// Unique when set — it's what makes an event-driven charge idempotent:
    /// a redelivered settle event finds its reference already posted.
    /// Null for charges and payments staff key in by hand.
    /// </summary>
    public string? Reference { get; private set; }

    /// <summary>
    /// Where the line came from, and the till's number for it (receipt or
    /// credit note) when it was not keyed in by hand. The apps render these
    /// in the user's language; Description is only for what staff typed.
    /// </summary>
    public TransactionSource Source { get; private set; }
    public int? SourceNumber { get; private set; }

    public DateTime? VoidedAt { get; private set; }

    public string? VoidedBy { get; private set; }

    public string? VoidReason { get; private set; }

    public bool IsVoided => VoidedAt is not null;

    /// <summary>The mark only: the account that holds the line puts its balance back.</summary>
    internal void Void(string reason, string by)
    {
        if (IsVoided)
            throw new AccountsDomainException("This line is already voided.");

        if (string.IsNullOrWhiteSpace(reason))
            throw new AccountsDomainException("Voiding a line needs a reason.");

        VoidedAt = DateTime.UtcNow;
        VoidedBy = by;
        VoidReason = reason.Trim();
    }

    protected AccountTransaction()
    {
        RecordedBy = string.Empty;
    }

    internal AccountTransaction(
        int customerAccountId,
        TransactionType type,
        decimal amount,
        string? description,
        string recordedBy,
        string? reference = null,
        TransactionSource source = TransactionSource.Manual,
        int? sourceNumber = null,
        DateOnly? on = null) : this()
    {
        if (amount <= 0)
            throw new AccountsDomainException("Transaction amount must be greater than zero");

        if (string.IsNullOrWhiteSpace(recordedBy))
            throw new AccountsDomainException("RecordedBy is required");

        CustomerAccountId = customerAccountId;
        Type = type;
        Amount = amount;
        Description = description;
        RecordedBy = recordedBy;
        Reference = reference;
        Source = source;
        SourceNumber = sourceNumber;
        CreatedAt = At(on, DateTime.UtcNow);
    }

    /// <summary>
    /// When a line keyed by hand happened: now, or midday of the earlier day
    /// it is dated to (a tab kept on paper, keyed in late). Never ahead of
    /// today, and not more than a year back.
    /// </summary>
    internal static DateTime At(DateOnly? on, DateTime now)
    {
        if (on is not { } day)
            return now;
        // A day ahead of UTC is still today somewhere the business is
        var today = DateOnly.FromDateTime(now.AddHours(14));
        if (day > today)
            throw new AccountsDomainException("A tab entry cannot be dated in the future");
        if (day < today.AddYears(-1))
            throw new AccountsDomainException("A tab entry can be dated at most a year back");
        return day >= DateOnly.FromDateTime(now) ? now : day.ToDateTime(new TimeOnly(12, 0), DateTimeKind.Utc);
    }
}
