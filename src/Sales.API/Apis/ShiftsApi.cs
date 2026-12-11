#nullable enable
using Ninja.Sales.API.Application.Commands;
using Ninja.Sales.API.Application.Queries;
using Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Ninja.Sales.API.Apis;

public static class ShiftsApi
{
    public static RouteGroupBuilder MapShiftsApi(this IEndpointRouteBuilder app)
    {
        // "Pos" = Admin, Owner or Cashier — opening and counting the drawer
        // is exactly the cashier's job
        var api = app.NewVersionedApi("Shifts")
            .MapGroup("api/shifts")
            .HasApiVersion(1.0)
            .RequireAuthorization("Pos");

        api.MapPost("/open", OpenShift)
            .WithName("OpenShift")
            .WithSummary("Open the branch's drawer shift with a counted float");

        api.MapGet("/current", GetCurrentShift)
            .WithName("GetCurrentShift")
            .WithSummary("The branch's open shift as a live X report (404 when none)");

        api.MapGet("/{id:int}", GetShift)
            .WithName("GetShift")
            .WithSummary("One shift as an X (open) or Z (closed) report");

        api.MapGet("/", GetClosedShifts)
            .WithName("GetClosedShifts")
            .WithSummary("Closed shifts, newest first — the Z-report history");

        api.MapPost("/{id:int}/movements", AddMovement)
            .WithName("AddCashMovement")
            .WithSummary("Record cash paid into or out of the drawer");

        api.MapPost("/{id:int}/close", CloseShift)
            .WithName("CloseShift")
            .WithSummary("Count the drawer and close the shift")
            .WithDescription("Freezes expected cash and over/short; returns the Z report.");

        // Putting a shift right is the manager's: Admin or Owner, always with a reason
        var corrections = app.NewVersionedApi("Shifts")
            .MapGroup("api/shifts")
            .HasApiVersion(1.0)
            .RequireAuthorization("Admin");

        corrections.MapPost("/{id:int}/movements/{movementId:int}/void", VoidMovement)
            .WithName("VoidCashMovement")
            .WithSummary("Take back a pay-in or pay-out keyed wrong, with a reason (admin)")
            .WithDescription("On an open or a closed shift. The line stays, marked; a closed shift's expected cash and over/short move by it. Money it had put on an employee's, a supplier's or a partner's account, or in the expenses, is voided there too.");

        corrections.MapPost("/{id:int}/correct", CorrectShift)
            .WithName("CorrectShift")
            .WithSummary("Put right an opening float or a closing count keyed wrong, with a reason (admin)")
            .WithDescription("The first figures are kept beside the corrected ones; expected cash and over/short follow. The count only on a closed shift.");

        corrections.MapPost("/{id:int}/reopen", ReopenShift)
            .WithName("ReopenShift")
            .WithSummary("Open again a shift closed by mistake, with a reason (admin)")
            .WithDescription("Refused once a later shift has opened at the branch. The shift is counted afresh when it closes.");

        return api;
    }

    public static Task<Results<Ok<ShiftView>, BadRequest<string>>> VoidMovement(int id, int movementId, ShiftCorrectionReason request, HttpContext httpContext, [FromServices] IMediator mediator)
        => Corrected(mediator, new VoidCashMovementCommand(id, httpContext.GetRequiredBranchId(), movementId, request.Reason, httpContext.GetActor()));

    public static Task<Results<Ok<ShiftView>, BadRequest<string>>> CorrectShift(int id, ShiftCorrectionRequest request, HttpContext httpContext, [FromServices] IMediator mediator)
        => Corrected(mediator, new CorrectShiftCommand(id, httpContext.GetRequiredBranchId(), request.OpeningFloat, request.ClosingCount, request.Reason, httpContext.GetActor()));

    public static Task<Results<Ok<ShiftView>, BadRequest<string>>> ReopenShift(int id, ShiftCorrectionReason request, HttpContext httpContext, [FromServices] IMediator mediator)
        => Corrected(mediator, new ReopenShiftCommand(id, httpContext.GetRequiredBranchId(), request.Reason, httpContext.GetActor()));

    private static async Task<Results<Ok<ShiftView>, BadRequest<string>>> Corrected(IMediator mediator, IRequest<ShiftView> command)
    {
        try
        {
            return TypedResults.Ok(await mediator.Send(command));
        }
        catch (SalesDomainException ex)
        {
            return TypedResults.BadRequest(ex.Message);
        }
    }

    public static async Task<Results<Ok<OpenShiftResponse>, BadRequest<string>>> OpenShift(
        OpenShiftRequest request,
        HttpContext httpContext,
        [FromHeader(Name = "x-requestid")] Guid? requestId,
        [FromServices] IMediator mediator)
    {
        var branchId = httpContext.GetRequiredBranchId();

        try
        {
            var shiftId = await mediator.SendIdentified<OpenShiftCommand, int>(requestId, new OpenShiftCommand(
                branchId, request.OpeningFloat, httpContext.GetActor(), httpContext.User.GetUserId()));

            return TypedResults.Ok(new OpenShiftResponse(shiftId));
        }
        catch (SalesDomainException ex)
        {
            return TypedResults.BadRequest(ex.Message);
        }
    }

    public static async Task<Results<Ok<ShiftView>, NotFound>> GetCurrentShift(
        HttpContext httpContext,
        [FromServices] IShiftQueries queries)
    {
        var branchId = httpContext.GetRequiredBranchId();
        var shift = await queries.GetCurrentShiftAsync(branchId);
        return shift is null ? TypedResults.NotFound() : TypedResults.Ok(shift);
    }

    public static async Task<Results<Ok<ShiftView>, NotFound>> GetShift(
        int id,
        [FromServices] IShiftQueries queries)
    {
        var shift = await queries.GetShiftAsync(id);
        return shift is null ? TypedResults.NotFound() : TypedResults.Ok(shift);
    }

    public static async Task<Ok<IEnumerable<ShiftView>>> GetClosedShifts(
        HttpContext httpContext,
        [FromServices] IShiftQueries queries,
        int pageIndex = 0,
        int pageSize = 20,
        DateTime? from = null,
        DateTime? to = null)
    {
        var branchId = httpContext.GetRequiredBranchId();
        pageSize = Math.Clamp(pageSize, 1, 50);
        return TypedResults.Ok(await queries.GetClosedShiftsAsync(branchId, Math.Max(0, pageIndex), pageSize, from, to));
    }

    public static async Task<Results<Ok, BadRequest<string>>> AddMovement(
        int id,
        CashMovementRequest request,
        HttpContext httpContext,
        [FromHeader(Name = "x-requestid")] Guid? requestId,
        [FromServices] IMediator mediator)
    {
        try
        {
            await mediator.SendIdentified<AddCashMovementCommand, bool>(requestId, new AddCashMovementCommand(
                id, request.Type, request.Amount, request.Reason, httpContext.GetActor(),
                request.Kind, request.EmployeeId, request.EmployeeName,
                request.SupplierId, request.SupplierName, request.PartnerId, request.PartnerName, request.CategoryId));

            return TypedResults.Ok();
        }
        catch (SalesDomainException ex)
        {
            return TypedResults.BadRequest(ex.Message);
        }
    }

    public static async Task<Results<Ok<ShiftView>, BadRequest<string>>> CloseShift(
        int id,
        CloseShiftRequest request,
        HttpContext httpContext,
        [FromHeader(Name = "x-requestid")] Guid? requestId,
        [FromServices] IMediator mediator)
    {
        try
        {
            var zReport = await mediator.SendIdentified<CloseShiftCommand, ShiftView>(requestId, new CloseShiftCommand(
                id, request.ClosingCount, httpContext.GetActor()));

            return TypedResults.Ok(zReport);
        }
        catch (SalesDomainException ex)
        {
            return TypedResults.BadRequest(ex.Message);
        }
    }
}

public record OpenShiftRequest(decimal OpeningFloat);

public record OpenShiftResponse(int ShiftId);

/// <summary>
/// <paramref name="Kind"/> says what a pay-out was for; wage and advance
/// name the employee (Payroll's id) so the money lands on their account.
/// </summary>
public record CashMovementRequest(CashMovementType Type, decimal Amount, string Reason,
    CashMovementKind Kind = CashMovementKind.Other, int? EmployeeId = null, string? EmployeeName = null,
    int? SupplierId = null, string? SupplierName = null, int? PartnerId = null, string? PartnerName = null, int? CategoryId = null);

public record CloseShiftRequest(decimal ClosingCount);

public record ShiftCorrectionReason(string Reason);

/// <summary>Either figure, or both; the one left out stays as it is.</summary>
public record ShiftCorrectionRequest(string Reason, decimal? OpeningFloat = null, decimal? ClosingCount = null);
