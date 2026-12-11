#nullable enable
using Ninja.Sales.API.Application.Queries;
using Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;

namespace Ninja.Sales.API.Application.Commands;

/// <summary>Take back a pay-in or pay-out keyed wrong, on an open shift or a closed one.</summary>
public record VoidCashMovementCommand(int ShiftId, int BranchId, int MovementId, string Reason, string By) : IRequest<ShiftView>;

/// <summary>Put right an opening float or a closing count keyed wrong.</summary>
public record CorrectShiftCommand(int ShiftId, int BranchId, decimal? OpeningFloat, decimal? ClosingCount, string Reason, string By) : IRequest<ShiftView>;

/// <summary>Open again a shift closed by mistake, while no later shift has opened at the branch.</summary>
public record ReopenShiftCommand(int ShiftId, int BranchId, string Reason, string By) : IRequest<ShiftView>;

public class CorrectShiftCommandHandlers(
    IShiftRepository shifts,
    IShiftQueries queries,
    ILogger<CorrectShiftCommandHandlers> logger)
    : IRequestHandler<VoidCashMovementCommand, ShiftView>,
      IRequestHandler<CorrectShiftCommand, ShiftView>,
      IRequestHandler<ReopenShiftCommand, ShiftView>
{
    public async Task<ShiftView> Handle(VoidCashMovementCommand command, CancellationToken cancellationToken)
    {
        var shift = await HeldAsync(command.ShiftId, command.BranchId);
        var movement = shift.VoidMovement(command.MovementId, command.Reason, command.By);
        await shifts.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        logger.LogInformation("{Type} of {Amount} on shift {ShiftId} voided by {By}: {Reason}",
            movement.Type, movement.Amount, shift.Id, command.By, command.Reason);
        return (await queries.GetShiftAsync(shift.Id))!;
    }

    public async Task<ShiftView> Handle(CorrectShiftCommand command, CancellationToken cancellationToken)
    {
        var shift = await HeldAsync(command.ShiftId, command.BranchId);
        shift.Correct(command.OpeningFloat, command.ClosingCount, command.Reason, command.By);
        await shifts.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        logger.LogInformation("Shift {ShiftId} corrected by {By}: float {Float}, count {Count}, over/short {OverShort} ({Reason})",
            shift.Id, command.By, shift.OpeningFloat, shift.ClosingCount, shift.OverShort, command.Reason);
        return (await queries.GetShiftAsync(shift.Id))!;
    }

    public async Task<ShiftView> Handle(ReopenShiftCommand command, CancellationToken cancellationToken)
    {
        var shift = await HeldAsync(command.ShiftId, command.BranchId);

        if (shift.Status == ShiftStatus.Closed && await shifts.AnyOpenedAfterAsync(shift.BranchId, shift.OpenedAt))
            throw new SalesDomainException("Another shift has opened at this branch since, so this one stays closed. Correct its count instead.");

        shift.Reopen(command.Reason, command.By);
        await shifts.UnitOfWork.SaveEntitiesAsync(cancellationToken);

        logger.LogInformation("Shift {ShiftId} reopened by {By}: {Reason}", shift.Id, command.By, command.Reason);
        return (await queries.GetShiftAsync(shift.Id))!;
    }

    /// <summary>The shift, held the way a close holds it, so a correction and a sale cannot cross.</summary>
    private async Task<Shift> HeldAsync(int shiftId, int branchId)
    {
        await shifts.HoldForCloseAsync(shiftId);
        var shift = await shifts.GetAsync(shiftId);
        if (shift is null || shift.BranchId != branchId)
            throw new SalesDomainException($"Shift {shiftId} does not exist.");
        return shift;
    }
}
