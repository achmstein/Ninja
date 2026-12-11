#nullable enable
using Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;
using Ninja.Sales.Infrastructure.Idempotency;
namespace Ninja.Sales.API.Application.Commands;

/// <summary>Put right how a paid bill's payment was taken (Cash pressed, InstaPay sent).</summary>
/// <param name="ByManager">An owner or admin may change it after the shift closed: the shift's expected cash follows.</param>
public record ChangePaymentTenderCommand(int TicketId, int PaymentId, PaymentTender Tender, string ChangedBy, bool ByManager = false) : IRequest<bool>;

/// <summary>
/// Changes one payment's method while the bill's shift is still open: the
/// drawer count is then still to be done and comes out right. Once the shift
/// is closed its count is final and the change is refused, as it is on a bill
/// with a refund (the refund was paid back by the method it had).
/// </summary>
public class ChangePaymentTenderCommandHandler(
    ITicketRepository tickets,
    IShiftRepository shifts,
    ILogger<ChangePaymentTenderCommandHandler> logger) : IRequestHandler<ChangePaymentTenderCommand, bool>
{
    public async Task<bool> Handle(ChangePaymentTenderCommand command, CancellationToken cancellationToken)
    {
        var ticket = await tickets.GetAsync(command.TicketId)
            ?? throw new SalesDomainException($"Bill {command.TicketId} does not exist.");

        // After the close the drawer has been counted against the old method:
        // only a manager moves it, and the closed shift's figures follow
        Shift? closedShift = null;
        if (ticket.ShiftId is int shiftId)
        {
            await shifts.HoldForCloseAsync(shiftId);
            if (await shifts.GetAsync(shiftId) is { Status: not ShiftStatus.Open } shift)
            {
                if (!command.ByManager)
                    throw new SalesDomainException("That bill's shift is closed and its drawer counted. An owner or admin can change its payment method from the admin.");
                closedShift = shift;
            }
        }

        if ((await tickets.GetRefundsForTicketAsync(ticket.Id)).Count > 0)
            throw new SalesDomainException("That bill has a refund, so its payment method can't be changed.");

        var before = ticket.Payments.FirstOrDefault(p => p.Id == command.PaymentId)?.Tender;
        var cashBefore = Queries.TicketQueries.CashTenderedOf([ticket]) - ticket.ChangeGiven;
        ticket.CorrectPaymentTender(command.PaymentId, command.Tender, command.ChangedBy);
        var cashAfter = Queries.TicketQueries.CashTenderedOf([ticket]) - ticket.ChangeGiven;
        closedShift?.MoveExpectedCash(cashAfter - cashBefore,
            $"Bill {ticket.Id}: payment changed from {before} to {command.Tender}", command.ChangedBy);
        await tickets.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        logger.LogWarning(
            "Bill {TicketId} payment {PaymentId} changed from {From} to {To} by {By}",
            ticket.Id, command.PaymentId, before, command.Tender, command.ChangedBy);
        return true;
    }
}

/// <summary>Idempotent wrapper for <see cref="ChangePaymentTenderCommand"/> keyed on the client's request id.</summary>
public class ChangePaymentTenderIdentifiedCommandHandler(
    IMediator mediator,
    IRequestManager requestManager,
    ILogger<IdentifiedCommandHandler<ChangePaymentTenderCommand, bool>> logger)
    : IdentifiedCommandHandler<ChangePaymentTenderCommand, bool>(mediator, requestManager, logger)
{
    protected override Task<bool> CreateResultForDuplicateRequestAsync(ChangePaymentTenderCommand command, CancellationToken cancellationToken)
        => Task.FromResult(true);
}
