using Ninja.EventBus.Events;

namespace Ninja.Sales.API.Application.IntegrationEvents.Events;

/// <summary>A tab payment taken at the till was voided: Accounts takes it back off the customer's tab.</summary>
public record TabPaymentVoidedIntegrationEvent(
    int TabPaymentId,
    int Number,
    int BranchId,
    string CustomerId,
    decimal Amount,
    string Reason,
    string VoidedBy) : IntegrationEvent;
