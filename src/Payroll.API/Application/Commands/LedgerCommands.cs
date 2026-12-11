#nullable enable
using Ninja.Payroll.API.Application.Services;
using Ninja.Payroll.Infrastructure.Idempotency;

namespace Ninja.Payroll.API.Application.Commands;

/// <summary>
/// A line keyed in by hand: a bonus, a deduction, an advance handed over,
/// or a payment made outside the drawer. Earned lines come only from
/// payslips.
/// </summary>
public record PostLedgerEntryCommand(
    int EmployeeId,
    LedgerEntryType Type,
    decimal Amount,
    DateOnly Date,
    string? Note,
    string RecordedBy) : IRequest<int>;

public class PostLedgerEntryCommandHandler(
    IEmployeeRepository employees,
    ILedgerRepository ledger,
    IPayslipGenerator generator) : IRequestHandler<PostLedgerEntryCommand, int>
{
    public async Task<int> Handle(PostLedgerEntryCommand command, CancellationToken cancellationToken)
    {
        if (command.Type == LedgerEntryType.Earned)
            throw new PayrollDomainException("Earnings come from a payslip, not a manual line.");

        var employee = await employees.GetAsync(command.EmployeeId)
            ?? throw new PayrollDomainException("Employee not found.");

        var entry = ledger.Add(new LedgerEntry(command.EmployeeId, command.Type, command.Amount, command.Date, command.Note, command.RecordedBy));
        await ledger.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        // The month's statement lists its advances, bonuses and deductions
        await generator.RefreshCurrentAsync([employee], command.Date, command.RecordedBy);
        return entry.Id;
    }
}

/// <summary>A retried post answers 0: the first attempt made the line, the ledger shows it.</summary>
public class PostLedgerEntryIdentifiedCommandHandler(
    IMediator mediator,
    IRequestManager requestManager,
    ILogger<IdentifiedCommandHandler<PostLedgerEntryCommand, int>> logger)
    : IdentifiedCommandHandler<PostLedgerEntryCommand, int>(mediator, requestManager, logger)
{
    protected override Task<int> CreateResultForDuplicateRequestAsync(PostLedgerEntryCommand command, CancellationToken cancellationToken)
        => Task.FromResult(0);
}

/// <summary>
/// Take back a line keyed by hand: an advance against the wrong person, a
/// bonus with a slipped figure. It stays on the account, struck through
/// with the reason, and counts for nothing. A line the till or a payslip
/// made is taken back where it was made.
/// </summary>
public record VoidLedgerEntryCommand(int EmployeeId, int EntryId, string Reason, string VoidedBy) : IRequest<bool>;

public class VoidLedgerEntryCommandHandler(
    IEmployeeRepository employees,
    ILedgerRepository ledger,
    IPayslipRepository payslips,
    IPayslipGenerator generator) : IRequestHandler<VoidLedgerEntryCommand, bool>
{
    public async Task<bool> Handle(VoidLedgerEntryCommand command, CancellationToken cancellationToken)
    {
        var employee = await employees.GetAsync(command.EmployeeId)
            ?? throw new PayrollDomainException("Employee not found.");

        var entry = await ledger.GetAsync(command.EntryId);
        if (entry is null || entry.EmployeeId != employee.Id)
            throw new PayrollDomainException("Line not found.");

        if (entry.Source == LedgerSource.TillPayOut)
            throw new PayrollDomainException("This was paid from the till's drawer. Void the cash movement on its shift, and it leaves this account with it.");

        if (entry.Source == LedgerSource.Payslip)
            throw new PayrollDomainException("This line comes from a payslip. Undo the payslip's payment, or delete the draft, instead.");

        if (await payslips.FindPaidCoveringAsync(employee.Id, entry.Date) is { } paid)
            throw new PayrollDomainException($"This line is in the payslip for {paid.PeriodStart:yyyy-MM-dd} to {paid.PeriodEnd:yyyy-MM-dd}, which is already paid. Undo that payment first, then void the line.");

        entry.Void(command.Reason, command.VoidedBy);
        await ledger.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        await generator.RefreshCurrentAsync([employee], entry.Date, command.VoidedBy);
        return true;
    }
}
