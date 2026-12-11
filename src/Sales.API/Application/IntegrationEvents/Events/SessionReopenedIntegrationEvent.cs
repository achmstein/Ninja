using Ninja.EventBus.Events;

namespace Ninja.Sales.API.Application.IntegrationEvents.Events;

/// <summary>
/// Consumer copy of the event Spaces publishes when a stay ended by mistake
/// runs again (services share no contracts assembly — each declares the
/// fields it reads). ReservationId is the stay's id: the session the ticket
/// follows.
/// </summary>
public record SessionReopenedIntegrationEvent(
    int ReservationId,
    int PlaceId,
    string PlaceKind,
    LocalizedText PlaceName,
    string? CustomerId = null,
    int BranchId = 0) : IntegrationEvent;
