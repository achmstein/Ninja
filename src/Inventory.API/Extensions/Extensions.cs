using Ninja.IntegrationEventLogEF;
using System.Text.Json.Serialization;
using Ninja.AI;
using Ninja.Inventory.API.Application.Assist;
using Ninja.Inventory.API.Application.IntegrationEvents.EventHandling;
using Ninja.Inventory.API.Application.IntegrationEvents.Events;
using Ninja.Inventory.API.Application.Queries;
using Ninja.Inventory.API.Application.Services;
using Ninja.Inventory.Infrastructure;
using Ninja.Inventory.Infrastructure.Idempotency;
using Ninja.Inventory.Infrastructure.Repositories;
using Ninja.EventBus.Extensions;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Ninja.Inventory.API.Extensions;

public static class Extensions
{
    public static void AddApplicationServices(this IHostApplicationBuilder builder)
    {
        var services = builder.Services;

        TenantClock.Configure(builder.Configuration["Tenant:TimeZone"]);
        builder.AddDefaultAuthentication();

        // The assistant: on when the AppHost handed out a chat model, scripted
        // under test, off otherwise. Before the build-time guard because the
        // rate limiter middleware needs its services even when only the
        // OpenAPI document is being generated.
        builder.AddAIServices();
        services.TryAddSingleton(TimeProvider.System);
        services.AddSingleton<ReceiptScanner>();
        services.AddFakeAgentScript(ReceiptScanner.AgentKey, ReceiptScannerFake.Respond);
        services.AddSingleton<RecipeProposer>();
        services.AddFakeAgentScript(RecipeProposer.AgentKey, RecipeProposerFake.Respond);
        services.AddSingleton<MenuAdvisor>();
        services.AddFakeAgentScript(MenuAdvisor.AgentKey, MenuAdvisorFake.Respond);

        // Avoid loading full database config and migrations if startup
        // is being invoked from build-time OpenAPI generation
        if (builder.Environment.IsBuild())
        {
            services.AddDbContext<InventoryContext>();
            return;
        }

        // Not pooled, for the same reason as Sales: the domain-event dispatch
        // needs the scoped context, and a pooled one gets a root mediator
        services.AddDbContext<InventoryContext>(options =>
            options.UseNpgsql(builder.Configuration.GetConnectionString("inventorydb")));
        builder.EnrichNpgsqlDbContext<InventoryContext>();

        // REVIEW: This is done for development ease but shouldn't be here in production
        services.AddMigration<InventoryContext>();

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssemblyContaining(typeof(Program));
            cfg.LicenseKey = builder.Configuration["MediatR:LicenseKey"];
            // Every command is one transaction; what it queues for the bus
            // goes out only after the commit
            cfg.AddOpenBehavior(typeof(TransactionBehavior<,>));
        });

        // The outbox: sold-out and low-stock events are written with the
        // movements that caused them and published after the commit
        services.AddTransient<IIntegrationEventLogService, IntegrationEventLogService<InventoryContext>>();
        // An event saved but never sent (the broker was out) is sent again, not left for nobody
        services.AddOutboxRelay();
        services.AddTransient<IInventoryIntegrationEventService, InventoryIntegrationEventService>();
        services.AddScoped<InventoryTransaction>();

        services.AddScoped<IStockItemRepository, StockItemRepository>();
        services.AddScoped<IRecipeRepository, RecipeRepository>();
        services.AddScoped<IPurchaseRepository, PurchaseRepository>();
        services.AddScoped<IStockCountRepository, StockCountRepository>();
        services.AddScoped<Ninja.Inventory.Domain.AggregatesModel.TransferAggregate.ITransferRepository, TransferRepository>();
        services.AddScoped<IStockLedger, StockLedger>();
        services.AddScoped<IMenuStockStatusService, MenuStockStatusService>();
        services.AddScoped<IStockPostingService, StockPostingService>();
        services.AddScoped<IStockVoid, StockVoid>();
        services.AddScoped<IRecipeHistory, RecipeHistory>();
        services.AddScoped<IRequestManager, RequestManager>();
        services.AddScoped<IInventoryQueries, InventoryQueries>();

        // Stock leaves when an order is confirmed, and its sale is given back
        // (as waste or to the shelf) when Ordering says the order will never be sold
        builder.AddRabbitMqEventBus("eventbus")
            .AddSubscription<OrderStatusChangedToConfirmedIntegrationEvent, OrderStatusChangedToConfirmedIntegrationEventHandler>()
            .AddSubscription<OrderStockReleasedIntegrationEvent, OrderStockReleasedIntegrationEventHandler>()
            .AddSubscription<OrderItemsStockReleasedIntegrationEvent, OrderItemsStockReleasedIntegrationEventHandler>()
            .ConfigureJsonOptions(options =>
                options.TypeInfoResolverChain.Add(InventoryIntegrationEventContext.Default));
    }
}

[JsonSerializable(typeof(OrderStatusChangedToConfirmedIntegrationEvent))]
[JsonSerializable(typeof(OrderStockReleasedIntegrationEvent))]
[JsonSerializable(typeof(OrderItemsStockReleasedIntegrationEvent))]
[JsonSerializable(typeof(CatalogItemStockChangedIntegrationEvent))]
[JsonSerializable(typeof(CatalogOptionStockChangedIntegrationEvent))]
[JsonSerializable(typeof(StockLowIntegrationEvent))]
[JsonSerializable(typeof(PurchaseReceivedIntegrationEvent))]
[JsonSerializable(typeof(PurchaseVoidedIntegrationEvent))]
[JsonSerializable(typeof(StockConsumedIntegrationEvent))]
public partial class InventoryIntegrationEventContext : JsonSerializerContext
{
}
