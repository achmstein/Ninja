using System.Text.Json.Serialization;
using Ninja.Loyalty.API.IntegrationEvents.Events;
using Ninja.Loyalty.API.IntegrationEvents.EventHandling;

namespace Ninja.Loyalty.API.Extensions;

public static class Extensions
{
    public static void AddApplicationServices(this IHostApplicationBuilder builder)
    {
        // The stats' today and this month are the business's, in its own zone
        TenantClock.Configure(builder.Configuration["Tenant:TimeZone"]);
        builder.AddDefaultAuthentication();

        // Avoid loading full database config and migrations if startup
        // is being invoked from build-time OpenAPI generation
        if (builder.Environment.IsBuild())
        {
            builder.Services.AddDbContext<LoyaltyContext>();
            return;
        }

        builder.AddNpgsqlDbContext<LoyaltyContext>("loyaltydb");

        // REVIEW: This is done for development ease but shouldn't be here in production
        builder.Services.AddMigration<LoyaltyContext, LoyaltyContextSeed>();

        // Configure event bus for receiving order confirmation events
        builder.AddRabbitMqEventBus("eventbus")
               .ConfigureJsonOptions(options => options.TypeInfoResolverChain.Add(LoyaltyIntegrationEventContext.Default))
               .AddSubscription<OrderStatusChangedToConfirmedIntegrationEvent, OrderStatusChangedToConfirmedIntegrationEventHandler>()
               .AddSubscription<OrderCustomerAssignedIntegrationEvent, OrderCustomerAssignedIntegrationEventHandler>()
               .AddSubscription<UserProfileUpdatedIntegrationEvent, UserProfileUpdatedIntegrationEventHandler>()
               .AddSubscription<CustomersMergedIntegrationEvent, CustomersMergedIntegrationEventHandler>()
               .AddSubscription<TicketRefundedIntegrationEvent, TicketRefundedIntegrationEventHandler>()
               .AddSubscription<TicketRefundVoidedIntegrationEvent, TicketRefundVoidedIntegrationEventHandler>()
               .AddSubscription<TicketVoidedIntegrationEvent, TicketVoidedIntegrationEventHandler>()
               .AddSubscription<TicketLinesCancelledIntegrationEvent, TicketLinesCancelledIntegrationEventHandler>();
    }
}

[JsonSerializable(typeof(UserProfileUpdatedIntegrationEvent))]
[JsonSerializable(typeof(CustomersMergedIntegrationEvent))]
[JsonSerializable(typeof(OrderStatusChangedToConfirmedIntegrationEvent))]
[JsonSerializable(typeof(OrderCustomerAssignedIntegrationEvent))]
[JsonSerializable(typeof(TicketVoidedIntegrationEvent))]
[JsonSerializable(typeof(TicketRefundVoidedIntegrationEvent))]
[JsonSerializable(typeof(TicketLinesCancelledIntegrationEvent))]
partial class LoyaltyIntegrationEventContext : JsonSerializerContext
{
}
