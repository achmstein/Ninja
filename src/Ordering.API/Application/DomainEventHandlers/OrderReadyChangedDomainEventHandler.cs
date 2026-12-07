#nullable enable
namespace Ninja.Ordering.API.Application.DomainEventHandlers;

/// <summary>
/// Turns a kitchen move into the integration event that nudges every kitchen
/// screen on the branch. A pointer only — the screens refetch the queue. An
/// order names its customer, so their page moves with the kitchen; one the
/// customer collects from the counter (not brought, not for a table) names
/// them as its collector too, so they are told to come for it.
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

        // Whose order it is: their page follows the kitchen however the order reaches them
        string? customer = null;
        string? customerGuest = null;
        var order = await orderRepository.GetAsync(domainEvent.OrderId);
        if (order is not null)
        {
            customerGuest = order.GuestId;
            if (order.BuyerId is { } buyerId)
                customer = (await buyerRepository.FindByIdAsync(buyerId))?.IdentityGuid;
        }

        // Only the one who comes to the counter for it is rung
        var collects = order is { IsDelivery: false, HasDestination: false };

        var integrationEvent = new OrderReadyChangedIntegrationEvent(
            domainEvent.OrderId,
            domainEvent.BranchId,
            domainEvent.IsReady,
            domainEvent.RiderUserId,
            collects ? customer : null,
            collects ? customerGuest : null,
            customer,
            customerGuest);

        await orderingIntegrationEventService.AddAndSaveEventAsync(integrationEvent);
    }
}
