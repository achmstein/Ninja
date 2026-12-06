#nullable enable
namespace Ninja.Ordering.API.Application.DomainEventHandlers;

/// <summary>
/// Turns a kitchen move into the integration event that nudges every kitchen
/// screen on the branch. A pointer only — the screens refetch the queue. An
/// order the customer collects from the counter (not brought, not for a
/// table) names its customer, so they are told it is ready.
/// </summary>
public class OrderReadyChangedDomainEventHandler(
    IOrderingIntegrationEventService orderingIntegrationEventService,
    IOrderRepository orderRepository,
    IBuyerRepository buyerRepository,
    ILogger<OrderReadyChangedDomainEventHandler> logger)
    : INotificationHandler<OrderReadyChangedDomainEvent>
{
    public async Task Handle(OrderReadyChangedDomainEvent domainEvent, CancellationToken cancellationToken)
    {
        logger.LogInformation("Order {OrderId} ready -> {IsReady}", domainEvent.OrderId, domainEvent.IsReady);

        string? collector = null;
        string? collectorGuest = null;
        var order = await orderRepository.GetAsync(domainEvent.OrderId);
        if (order is { IsDelivery: false, HasDestination: false })
        {
            collectorGuest = order.GuestId;
            if (order.BuyerId is { } buyerId)
                collector = (await buyerRepository.FindByIdAsync(buyerId))?.IdentityGuid;
        }

        var integrationEvent = new OrderReadyChangedIntegrationEvent(
            domainEvent.OrderId,
            domainEvent.BranchId,
            domainEvent.IsReady,
            domainEvent.RiderUserId,
            collector,
            collectorGuest);

        await orderingIntegrationEventService.AddAndSaveEventAsync(integrationEvent);
    }
}
