using Ninja.Accounts.Domain.Exceptions;
using Ninja.Accounts.Domain.SeedWork;

namespace Ninja.Accounts.Domain.AggregatesModel.CustomerAccountAggregate;

public class CustomerAccount : Entity, IAggregateRoot
{
    public string CustomerId { get; private set; }
    public string? CustomerName { get; private set; }
    public decimal Balance { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    /// <summary>
    /// The row's version (Postgres' xmin): two charges or payments landing on
    /// one tab at once each read the balance before the other wrote it, so
    /// the second to save is refused and tried again, never written over.
    /// </summary>
    public uint Version { get; private set; }

    private readonly List<AccountTransaction> _transactions = new();
    public IReadOnlyCollection<AccountTransaction> Transactions => _transactions.AsReadOnly();

    protected CustomerAccount()
    {
        CustomerId = string.Empty;
    }

    public CustomerAccount(string customerId, string? customerName) : this()
    {
        if (string.IsNullOrWhiteSpace(customerId))
            throw new AccountsDomainException("Customer ID is required");

        CustomerId = customerId;
        CustomerName = customerName;
        Balance = 0;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void AddCharge(decimal amount, string? description, string addedBy, string? reference = null, TransactionSource source = TransactionSource.Manual, int? sourceNumber = null, DateOnly? on = null)
    {
        if (amount <= 0)
            throw new AccountsDomainException("Charge amount must be greater than zero");

        if (string.IsNullOrWhiteSpace(addedBy))
            throw new AccountsDomainException("AddedBy is required");

        var transaction = new AccountTransaction(
            Id,
            TransactionType.Charge,
            amount,
            description,
            addedBy,
            reference,
            source,
            sourceNumber,
            on);

        _transactions.Add(transaction);
        Balance += amount;
        UpdatedAt = DateTime.UtcNow;
    }

    public void RecordPayment(decimal amount, string? description, string recordedBy, string? reference = null, TransactionSource source = TransactionSource.Manual, int? sourceNumber = null, DateOnly? on = null)
    {
        if (amount <= 0)
            throw new AccountsDomainException("Payment amount must be greater than zero");

        if (string.IsNullOrWhiteSpace(recordedBy))
            throw new AccountsDomainException("RecordedBy is required");

        var transaction = new AccountTransaction(
            Id,
            TransactionType.Payment,
            amount,
            description,
            recordedBy,
            reference,
            source,
            sourceNumber,
            on);

        _transactions.Add(transaction);
        Balance -= amount;
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>
    /// Takes back a charge or payment keyed by hand: against the wrong
    /// customer, or with a slipped figure. The line stays on the tab,
    /// marked, and the balance is what it was without it. A line the till
    /// posted is corrected on its bill, which carries the correction here.
    /// </summary>
    public void VoidTransaction(int transactionId, string reason, string by)
    {
        var transaction = _transactions.FirstOrDefault(t => t.Id == transactionId)
            ?? throw new AccountsDomainException("Line not found.");

        if (transaction.Source != TransactionSource.Manual)
            throw new AccountsDomainException("This line came from the till. Void the tab payment or the refund in the till's lists, and the tab follows.");

        transaction.Void(reason, by);

        Balance += transaction.Type == TransactionType.Charge ? -transaction.Amount : transaction.Amount;
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>
    /// The till took back what it had posted here (a tab payment, a refund
    /// onto the tab): the line under that reference is voided and the
    /// balance is as it was. False when there is no such line standing.
    /// </summary>
    public bool VoidFromSource(string reference, string reason, string by)
    {
        var transaction = _transactions.FirstOrDefault(t => t.Reference == reference);
        if (transaction is null || transaction.VoidedAt is not null)
            return false;

        transaction.Void(reason, by);

        Balance += transaction.Type == TransactionType.Charge ? -transaction.Amount : transaction.Amount;
        UpdatedAt = DateTime.UtcNow;
        return true;
    }

    public void UpdateCustomerName(string? customerName)
    {
        CustomerName = customerName;
        UpdatedAt = DateTime.UtcNow;
    }
}
