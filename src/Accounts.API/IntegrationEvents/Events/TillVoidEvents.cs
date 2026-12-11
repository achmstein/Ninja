using Ninja.EventBus.Events;

namespace Ninja.Accounts.API.IntegrationEvents.Events;

/// <summary>Sales voided a credit note; one that had credited a tab is taken back off it.</summary>
public record TicketRefundVoidedIntegrationEvent(
    int RefundId,
    int Number,
    int TicketId,
    int BranchId,
    decimal Amount,
    string Tender,
    string? CustomerId,
    string Reason,
    string VoidedBy) : IntegrationEvent;

/// <summary>Sales voided a tab payment: the customer owes the money again.</summary>
public record TabPaymentVoidedIntegrationEvent(
    int TabPaymentId,
    int Number,
    int BranchId,
    string CustomerId,
    decimal Amount,
    string Reason,
    string VoidedBy) : IntegrationEvent;
