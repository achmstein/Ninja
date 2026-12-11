#nullable enable
using Ninja.EventBus.Abstractions;
using Ninja.Sales.API.Application.IntegrationEvents.Events;

namespace Ninja.Sales.API.Application.IntegrationEvents.EventHandling;

/// <summary>
/// A session ended by mistake runs again. The time its ticket was charged
/// comes off, so it is not billed twice when the session really ends; a
/// ticket that was thrown away empty at the mistaken end is opened again, so
/// the room is busy on the floor and orders have a bill to land on.
/// Idempotent: a ticket already following its session is left as it is.
/// </summary>
public class SessionReopenedIntegrationEventHandler(
    ITicketRepository ticketRepository,
    SalesTransaction transaction,
    ILogger<SessionReopenedIntegrationEventHandler> logger)
    : IIntegrationEventHandler<SessionReopenedIntegrationEvent>
{
    // One transaction per event, its floor nudge published after the commit
    public Task Handle(SessionReopenedIntegrationEvent @event)
        => transaction.RunAsync(nameof(SessionReopenedIntegrationEvent), () => Follow(@event));

    private async Task Follow(SessionReopenedIntegrationEvent @event)
    {
        var ticket = await ticketRepository.FindOpenBySessionAsync(@event.ReservationId);
        if (ticket is not null)
        {
            ticket.ReopenSession();
            await ticketRepository.UnitOfWork.SaveEntitiesAsync();
            logger.LogInformation("Session {SessionId} reopened - its time came off ticket {TicketId}", @event.ReservationId, ticket.Id);
            return;
        }

        if (@event.PlaceId == 0)
            throw new SalesDomainException($"Session {@event.ReservationId} reopened without a place - no ticket to open.");

        ticket = Ticket.OpenForSession(
            @event.ReservationId,
            @event.PlaceId,
            @event.PlaceName,
            @event.BranchId,
            @event.PlaceKind);
        if (@event.CustomerId is not null)
        {
            ticket.AddMember(@event.CustomerId);
        }
        ticketRepository.Add(ticket);
        await ticketRepository.UnitOfWork.SaveEntitiesAsync();

        logger.LogInformation("Session {SessionId} reopened - opened ticket {TicketId} for it again", @event.ReservationId, ticket.Id);
    }
}
