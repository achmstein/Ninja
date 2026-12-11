using Ninja.IntegrationEventLogEF;
using Microsoft.Extensions.DependencyInjection.Extensions;
using System.Text.Json.Serialization;
using Ninja.Sales.API.Application.IntegrationEvents.EventHandling;
using Ninja.Sales.API.Application.IntegrationEvents.Events;
using Ninja.Sales.API.Application.Queries;
using Ninja.Sales.Infrastructure;
using Ninja.Sales.Infrastructure.Idempotency;
using Ninja.Sales.Infrastructure.Repositories;
using Ninja.EventBus.Extensions;

namespace Ninja.Sales.API.Extensions;

public static class Extensions
{
    public static void AddApplicationServices(this IHostApplicationBuilder builder)
    {
        var services = builder.Services;

        // The business's zone: the reports read their hours and business days in it
        TenantClock.Configure(builder.Configuration["Tenant:TimeZone"]);
        builder.AddDefaultAuthentication();

        // Online payments: the business's own provider account, its secrets sealed with the stack's payments key
        services.Configure<Ninja.Sales.API.Payments.PaymentsOptions>(builder.Configuration.GetSection("Payments"));
        services.AddSingleton<Ninja.Sales.API.Payments.SecretSealer>();
        // No retries underneath: a money move resent blindly after a lost answer could be made twice. Whether one
        // happened is asked of Paymob before it is tried again (PaymentMoves), and a checkout is simply started anew
#pragma warning disable EXTEXP0001 // RemoveAllResilienceHandlers is marked experimental; the alternative is to hand-roll the pipeline
        services.AddHttpClient<Ninja.Sales.API.Payments.PaymobProvider>(http => http.Timeout = TimeSpan.FromSeconds(20)).RemoveAllResilienceHandlers();
#pragma warning restore EXTEXP0001
        services.AddSingleton<Ninja.Sales.API.Payments.SimulatedPaymentProvider>();
        services.AddScoped<Ninja.Sales.API.Payments.PaymentProviders>();
        // Money moves at the provider (charge a hold, let it go, refund), made after the save that decides them
        // and retried until made; late checkouts and the daily check against the provider
        services.AddSingleton<Ninja.Sales.API.Payments.PaymentMoves>();
        services.AddSingleton<Ninja.Sales.API.Payments.PaymentChecks>();
        services.AddHostedService<Ninja.Sales.API.Payments.PaymentsWorker>();
        services.AddScoped<Ninja.Sales.API.Payments.PayReader>();
        services.TryAddSingleton(TimeProvider.System);

        // Avoid loading full database config and migrations if startup
        // is being invoked from build-time OpenAPI generation
        if (builder.Environment.IsBuild())
        {
            services.AddDbContext<SalesContext>();
            return;
        }

        // Not pooled: Aspire's AddNpgsqlDbContext registers a pooled context, and a pooled
        // context gets its IMediator from the root provider. The domain-event handlers
        // need the scoped SalesContext (outbox), so dispatching from a root mediator
        // throws. Same registration as Ordering.
        services.AddDbContext<SalesContext>(options =>
            options.UseNpgsql(builder.Configuration.GetConnectionString("salesdb")));
        builder.EnrichNpgsqlDbContext<SalesContext>();

        // REVIEW: This is done for development ease but shouldn't be here in production
        // And the numbers copied from orders the old local way (010…) put in the one form (+2010…)
        services.AddSingleton<TenantCountry>();
        services.AddMigration<SalesContext>(async (context, sp) =>
        {
            var customer = PhoneColumns.Customer(sp.GetRequiredService<TenantCountry>().Code);
            await context.KeepPhonesInOneFormAsync<Ticket>(nameof(Ticket.GuestPhone), customer);
            await context.KeepPhonesInOneFormAsync<Ninja.Sales.Infrastructure.Projections.OrderPaymentDue>(nameof(Ninja.Sales.Infrastructure.Projections.OrderPaymentDue.Phone), customer);
        });

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssemblyContaining(typeof(Program));
            cfg.LicenseKey = builder.Configuration["MediatR:LicenseKey"];
            // Every command is one transaction; what it queues for the bus
            // goes out only after the commit
            cfg.AddOpenBehavior(typeof(TransactionBehavior<,>));
        });

        // The outbox: events are written with the rows that produced them and
        // published after the commit — a crash in between loses nothing. The
        // bus handlers that assemble tickets run through the same
        // SalesTransaction the command behavior uses.
        services.AddTransient<IIntegrationEventLogService, IntegrationEventLogService<SalesContext>>();
        // An event saved but never sent (the broker was out) is sent again, not left for nobody
        services.AddOutboxRelay();
        services.AddTransient<ISalesIntegrationEventService, SalesIntegrationEventService>();
        services.AddScoped<SalesTransaction>();
        // A rider's cash for a delivery, met with its bill whichever comes first
        services.AddScoped<Ninja.Sales.API.Application.Deliveries.DeliveryCashier>();
        services.AddScoped<Ninja.Sales.API.Application.Deliveries.CourierCashier>();

        // The bills already open say which place they are the bill of, once at every start
        services.AddHostedService<Ninja.Sales.API.Application.OpenTicketsAnnouncer>();

        services.AddScoped<ITicketRepository, TicketRepository>();
        services.AddScoped<Ninja.Sales.Domain.AggregatesModel.ShiftAggregate.IShiftRepository, ShiftRepository>();
        services.AddScoped<Ninja.Sales.Domain.AggregatesModel.TabPaymentAggregate.ITabPaymentRepository, TabPaymentRepository>();
        services.AddScoped<Ninja.Sales.Domain.AggregatesModel.OnlinePaymentAggregate.IOnlinePaymentRepository, OnlinePaymentRepository>();
        services.AddScoped<Ninja.Sales.Domain.AggregatesModel.PartPaymentAggregate.IPartPaymentRepository, PartPaymentRepository>();
        services.AddScoped<IRequestManager, RequestManager>();
        services.AddScoped<ITicketQueries, TicketQueries>();
        services.AddScoped<IShiftQueries, ShiftQueries>();
        services.AddScoped<ITenantFeaturesQueries, TenantFeaturesQueries>();
        services.AddScoped<IPlaceNames, PlaceNames>();

        // Tickets are assembled from the bus and announce themselves back on it
        builder.AddRabbitMqEventBus("eventbus")
            // What each place is called, kept from Spaces: a till names a table by its id alone
            .AddSubscription<PlaceUpdatedIntegrationEvent, PlaceUpdatedIntegrationEventHandler>()
            .AddSubscription<SessionStartedIntegrationEvent, SessionStartedIntegrationEventHandler>()
            // Who sat in the room: they may read the receipt later
            .AddSubscription<SessionMemberJoinedIntegrationEvent, SessionMemberJoinedIntegrationEventHandler>()
            .AddSubscription<SessionCustomerAssignedIntegrationEvent, SessionCustomerAssignedIntegrationEventHandler>()
            .AddSubscription<SessionCompletedIntegrationEvent, SessionCompletedIntegrationEventHandler>()
            // A session ended by mistake runs again: its time comes back off the bill
            .AddSubscription<SessionReopenedIntegrationEvent, SessionReopenedIntegrationEventHandler>()
            .AddSubscription<ReservationCancelledIntegrationEvent, ReservationCancelledIntegrationEventHandler>()
            .AddSubscription<OrderStatusChangedToConfirmedIntegrationEvent, OrderStatusChangedToConfirmedIntegrationEventHandler>()
            .AddSubscription<OrderCustomerAssignedIntegrationEvent, OrderCustomerAssignedIntegrationEventHandler>()
            // A rider's cash handed in at the till settles the delivery's bill
            .AddSubscription<OrderDeliveryChangedIntegrationEvent, OrderDeliveryChangedIntegrationEventHandler>()
            // A delivery cancelled after it could not be handed over: its own bill is voided
            .AddSubscription<OrderStatusChangedToCancelledIntegrationEvent, OrderStatusChangedToCancelledIntegrationEventHandler>()
            // Orders paid ahead online: what each waits for, and a payment an order could not take
            .AddSubscription<OrderAwaitingPaymentIntegrationEvent, OrderAwaitingPaymentIntegrationEventHandler>()
            .AddSubscription<OrderOnlinePaymentRefusedIntegrationEvent, OrderOnlinePaymentRefusedIntegrationEventHandler>()
            // Whether guests may pay online: Sales keeps its own copy of the switch
            .AddSubscription<TenantFeaturesChangedIntegrationEvent, TenantFeaturesChangedIntegrationEventHandler>()
            // A customer renamed: their lines on the bills still open say the new name
            .AddSubscription<UserProfileUpdatedIntegrationEvent, UserProfileUpdatedIntegrationEventHandler>()
            // Two accounts that were one person: the merged-away one's lines and payments are the kept one's
            .AddSubscription<CustomersMergedIntegrationEvent, CustomersMergedIntegrationEventHandler>()
            .ConfigureJsonOptions(options =>
                options.TypeInfoResolverChain.Add(SalesIntegrationEventContext.Default));
    }
}

[JsonSerializable(typeof(PlaceUpdatedIntegrationEvent))]
[JsonSerializable(typeof(SessionStartedIntegrationEvent))]
[JsonSerializable(typeof(OrderStatusChangedToCancelledIntegrationEvent))]
[JsonSerializable(typeof(SessionMemberJoinedIntegrationEvent))]
[JsonSerializable(typeof(SessionCustomerAssignedIntegrationEvent))]
[JsonSerializable(typeof(SessionCompletedIntegrationEvent))]
[JsonSerializable(typeof(SessionReopenedIntegrationEvent))]
[JsonSerializable(typeof(OrderStatusChangedToConfirmedIntegrationEvent))]
[JsonSerializable(typeof(OrderCustomerAssignedIntegrationEvent))]
[JsonSerializable(typeof(OrderDeliveryChangedIntegrationEvent))]
[JsonSerializable(typeof(TenantFeaturesChangedIntegrationEvent))]
[JsonSerializable(typeof(OrderAwaitingPaymentIntegrationEvent))]
[JsonSerializable(typeof(OrderOnlinePaymentRefusedIntegrationEvent))]
[JsonSerializable(typeof(OrderPaidOnlineIntegrationEvent))]
[JsonSerializable(typeof(TicketUpdatedIntegrationEvent))]
[JsonSerializable(typeof(TicketOpenedIntegrationEvent))]
[JsonSerializable(typeof(TicketDiscardedIntegrationEvent))]
[JsonSerializable(typeof(TicketCustomersMovedToSessionIntegrationEvent))]
[JsonSerializable(typeof(TicketSettledIntegrationEvent))]
[JsonSerializable(typeof(TicketVoidedIntegrationEvent))]
[JsonSerializable(typeof(TicketLinesCancelledIntegrationEvent))]
[JsonSerializable(typeof(TicketRefundedIntegrationEvent))]
[JsonSerializable(typeof(TabPaymentRecordedIntegrationEvent))]
[JsonSerializable(typeof(UserProfileUpdatedIntegrationEvent))]
[JsonSerializable(typeof(CustomersMergedIntegrationEvent))]
[JsonSerializable(typeof(ShiftOpenedIntegrationEvent))]
[JsonSerializable(typeof(ShiftClosedIntegrationEvent))]
[JsonSerializable(typeof(CashPaidOutIntegrationEvent))]
[JsonSerializable(typeof(CashMovedIntegrationEvent))]
[JsonSerializable(typeof(CashMovementVoidedIntegrationEvent))]
[JsonSerializable(typeof(TicketRefundVoidedIntegrationEvent))]
[JsonSerializable(typeof(TabPaymentVoidedIntegrationEvent))]
[JsonSerializable(typeof(CourierFeeChargedIntegrationEvent))]
public partial class SalesIntegrationEventContext : JsonSerializerContext
{
}
