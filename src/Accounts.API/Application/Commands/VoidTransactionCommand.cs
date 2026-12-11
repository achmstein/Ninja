using MediatR;
using Microsoft.Extensions.Logging;
using Ninja.Accounts.Domain.AggregatesModel.CustomerAccountAggregate;
using Ninja.Accounts.Domain.Exceptions;

namespace Ninja.Accounts.API.Application.Commands;

/// <summary>Take back a charge or payment keyed by hand on a customer's tab, with the reason.</summary>
public record VoidTransactionCommand(string CustomerId, int TransactionId, string Reason, string VoidedBy) : IRequest<bool>;

public class VoidTransactionCommandHandler(
    ICustomerAccountRepository accounts,
    ILogger<VoidTransactionCommandHandler> logger) : IRequestHandler<VoidTransactionCommand, bool>
{
    public Task<bool> Handle(VoidTransactionCommand request, CancellationToken cancellationToken)
        => AccountWriteRetry.RunAsync(accounts, logger, request.CustomerId, async () =>
        {
            var account = await accounts.GetWithTransactionsByCustomerIdAsync(request.CustomerId)
                ?? throw new AccountsDomainException("Account not found.");

            account.VoidTransaction(request.TransactionId, request.Reason, request.VoidedBy);
            await accounts.UnitOfWork.SaveEntitiesAsync(cancellationToken);

            logger.LogInformation("Line {TransactionId} on customer {CustomerId}'s tab voided by {VoidedBy}", request.TransactionId, request.CustomerId, request.VoidedBy);
            return true;
        });
}
