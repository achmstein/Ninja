#nullable enable
using Ninja.Sales.API.Application.IntegrationEvents.Events;
using Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;
using Ninja.Sales.Domain.AggregatesModel.TabPaymentAggregate;

namespace Ninja.Sales.API.Application.Commands;

/// <summary>
/// Take back a credit note issued by mistake (cash or onto a tab; one that
/// went to the customer's card online has left the bank). The bill is as
/// it was before the refund, and can be refunded again.
/// </summary>
public record VoidRefundCommand(int RefundId, int BranchId, string Reason, string By) : IRequest<bool>;

/// <summary>Take back a tab payment keyed wrong: the customer owes it again.</summary>
public record VoidTabPaymentCommand(int TabPaymentId, int BranchId, string Reason, string By) : IRequest<bool>;

public class VoidMoneyCommandHandlers(
    ITicketRepository tickets,
    ITabPaymentRepository tabPayments,
    IShiftRepository shifts,
    ISalesIntegrationEventService integrationEvents,
    ILogger<VoidMoneyCommandHandlers> logger)
    : IRequestHandler<VoidRefundCommand, bool>,
      IRequestHandler<VoidTabPaymentCommand, bool>
{
    public async Task<bool> Handle(VoidRefundCommand command, CancellationToken cancellationToken)
    {
        var refund = await tickets.GetRefundAsync(command.RefundId);
        if (refund is null || refund.BranchId != command.BranchId)
            throw new SalesDomainException("Credit note not found.");

        var ticket = await tickets.GetAsync(refund.TicketId)
            ?? throw new SalesDomainException($"Ticket {refund.TicketId} does not exist.");

        refund.Void(command.Reason, command.By);

        // Cash that left a drawer already counted never left after all
        if (refund.Tender == PaymentTender.Cash)
            await MoveClosedShiftAsync(refund.ShiftId, refund.Amount, $"Credit note #{refund.Number} voided", command.By);

        await tickets.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        var amountByOrder = ticket.GetOriginalAmountByOrder();
        var reversals = refund.RefundedByOrder()
            .Select(r => new RefundOrderReversal(r.OrderId, r.RefundedAmount, amountByOrder.GetValueOrDefault(r.OrderId)))
            .ToList();

        await integrationEvents.AddAndSaveEventAsync(new TicketRefundVoidedIntegrationEvent(
            refund.Id, refund.Number, refund.TicketId, refund.BranchId, refund.Amount, refund.Tender.ToString(),
            refund.CustomerId, refund.VoidReason!, command.By, reversals));

        logger.LogWarning("Credit note #{Number} of {Amount} on ticket {TicketId} voided by {By}: {Reason}",
            refund.Number, refund.Amount, refund.TicketId, command.By, command.Reason);
        return true;
    }

    public async Task<bool> Handle(VoidTabPaymentCommand command, CancellationToken cancellationToken)
    {
        var payment = await tabPayments.GetAnyAsync(command.TabPaymentId);
        if (payment is null || payment.BranchId != command.BranchId)
            throw new SalesDomainException("Tab payment not found.");

        payment.Void(command.Reason, command.By);

        // Cash a counted drawer was expected to hold was never taken
        if (payment.Tender == PaymentTender.Cash)
            await MoveClosedShiftAsync(payment.ShiftId, -payment.Amount, $"Tab payment #{payment.Number} voided", command.By);

        await tabPayments.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        await integrationEvents.AddAndSaveEventAsync(new TabPaymentVoidedIntegrationEvent(
            payment.Id, payment.Number, payment.BranchId, payment.CustomerId, payment.Amount, payment.VoidReason!, command.By));

        logger.LogWarning("Tab payment #{Number} of {Amount} voided by {By}: {Reason}",
            payment.Number, payment.Amount, command.By, command.Reason);
        return true;
    }

    private async Task MoveClosedShiftAsync(int? shiftId, decimal by, string note, string correctedBy)
    {
        if (shiftId is not int id)
            return;

        await shifts.HoldForCloseAsync(id);
        if (await shifts.GetAsync(id) is { } shift)
            shift.MoveExpectedCash(by, note, correctedBy);
    }
}
