using Ninja.EventBus.Abstractions;
using Ninja.Notification.API.Hubs;
using Ninja.Notification.API.IntegrationEvents.Events;
using Ninja.Notification.API.Localization;
using Ninja.Notification.API.Model;
using Ninja.Notification.API.Services;
using Microsoft.AspNetCore.SignalR;

namespace Ninja.Notification.API.IntegrationEvents.EventHandling;

/// <summary>
/// Nudges the kitchen screens (and any till that cares) when an order is
/// marked ready or brought back: a kitchen display is a screen that is
/// already on. The customer's page follows it too. A delivery's rider,
/// still waiting at the branch, is told too: their list moves either way,
/// and their phone rings when it becomes ready to collect.
/// </summary>
public class OrderReadyChangedIntegrationEventHandler(
    NotificationContext context,
    IFcmService fcmService,
    IHubContext<NotificationHub> hubContext,
    TenantArabic arabic,
    ILogger<OrderReadyChangedIntegrationEventHandler> logger) : IIntegrationEventHandler<OrderReadyChangedIntegrationEvent>
{
    public async Task Handle(OrderReadyChangedIntegrationEvent @event)
    {
        logger.LogInformation("Order {OrderId} ready -> {IsReady} - notifying admin group",
            @event.OrderId, @event.IsReady);

        await hubContext.Clients.Group("admin").SendAsync("OrderStatusChanged", new
        {
            type = "order_ready",
            orderId = @event.OrderId,
            branchId = @event.BranchId,
            isReady = @event.IsReady
        });

        await TellCollectorAsync(@event);

        if (string.IsNullOrEmpty(@event.RiderUserId))
        {
            return;
        }

        // The rider's list shows it ready (or being made again) at once
        await hubContext.Clients.Group($"user:{@event.RiderUserId}").SendAsync("DeliveryChanged", new
        {
            type = "delivery_ready",
            orderId = @event.OrderId,
            branchId = @event.BranchId,
            isReady = @event.IsReady
        });

        // Brought back to the board is nothing to ring a phone for
        if (!@event.IsReady)
        {
            return;
        }

        var subscriptions = await context.Subscriptions
            .Where(s => s.UserId == @event.RiderUserId && s.Type == SubscriptionType.RiderDeliveries)
            .ToListAsync();

        foreach (var subscription in subscriptions)
        {
            var lang = subscription.PreferredLanguage;
            var sent = await fcmService.SendNotificationAsync(
                subscription.FcmToken,
                NotificationMessages.DeliveryReadyTitle.Get(lang),
                NotificationMessages.DeliveryReadyBody(@event.OrderId).Get(lang),
                new Dictionary<string, string>
                {
                    { "type", "delivery_ready" },
                    { "orderId", @event.OrderId.ToString() },
                });
            logger.LogInformation("Rider push delivery_ready to {Rider} ({Lang}): {Result}", @event.RiderUserId, lang, sent ? "sent" : "failed");
        }
    }

    /// <summary>
    /// The customer's app moves the order on (ready, or being made again) wherever it is going: a delivery
    /// waits for its rider, a table's is on its way over. One collected from the counter also rings their
    /// phone once it is ready, to come for it, unless they turned order updates off.
    /// </summary>
    private async Task TellCollectorAsync(OrderReadyChangedIntegrationEvent @event)
    {
        // Whose order it is; an event from before the customer was named apart names only a collector
        var user = !string.IsNullOrEmpty(@event.CustomerIdentityGuid) ? @event.CustomerIdentityGuid : @event.CollectorIdentityGuid;
        var guest = !string.IsNullOrEmpty(@event.CustomerGuestId) ? @event.CustomerGuestId : @event.CollectorGuestId;
        var group = !string.IsNullOrEmpty(user)
            ? $"user:{user}"
            : !string.IsNullOrEmpty(guest)
                ? $"guest:{guest}"
                : null;
        if (group is null)
        {
            return;
        }

        await hubContext.Clients.Group(group).SendAsync("OrderStatusChanged", new
        {
            type = "order_ready",
            orderId = @event.OrderId,
            isReady = @event.IsReady
        });

        if (!@event.IsReady || string.IsNullOrEmpty(@event.CollectorIdentityGuid))
        {
            return;
        }

        var preferences = await context.Preferences.FirstOrDefaultAsync(p => p.UserId == @event.CollectorIdentityGuid);
        if (preferences is { OrderStatusUpdates: false })
        {
            return;
        }

        var subscriptions = await context.Subscriptions
            .Where(s => s.UserId == @event.CollectorIdentityGuid && s.Type == SubscriptionType.UserOrderNotification)
            .ToListAsync();
        foreach (var subscription in subscriptions)
        {
            var lang = subscription.PreferredLanguage;
            var sent = await fcmService.SendNotificationAsync(
                subscription.FcmToken,
                NotificationMessages.OrderReadyTitle.For(arabic.Standard).Get(lang),
                NotificationMessages.OrderReadyBody(@event.OrderId).For(arabic.Standard).Get(lang),
                new Dictionary<string, string>
                {
                    { "type", "order_ready" },
                    { "orderId", @event.OrderId.ToString() },
                });
            logger.LogInformation("Customer push order_ready for {OrderId}: {Result}", @event.OrderId, sent ? "sent" : "failed");
        }
    }
}
