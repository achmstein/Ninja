#nullable enable
namespace Ninja.Ordering.API.Application.Commands;

public class DeleteOrderCommandHandler(IOrderRepository orders, ILogger<DeleteOrderCommandHandler> logger)
    : IRequestHandler<DeleteOrderCommand, bool>
{
    public async Task<bool> Handle(DeleteOrderCommand command, CancellationToken cancellationToken)
    {
        var order = await orders.GetIncludingDeletedAsync(command.OrderNumber);
        if (order == null)
        {
            return false;
        }

        if (order.OrderStatus != OrderStatus.Cancelled)
        {
            logger.LogWarning(
                "Refusing to delete order {OrderNumber} with status {Status}: only cancelled orders can be deleted",
                command.OrderNumber, order.OrderStatus);
            return false;
        }

        order.MoveToDeleted(command.By);
        return await orders.UnitOfWork.SaveEntitiesAsync(cancellationToken);
    }
}

public class RestoreOrderCommandHandler(IOrderRepository orders) : IRequestHandler<RestoreOrderCommand, bool>
{
    public async Task<bool> Handle(RestoreOrderCommand command, CancellationToken cancellationToken)
    {
        var order = await orders.GetIncludingDeletedAsync(command.OrderNumber);
        if (order == null)
        {
            return false;
        }

        order.RestoreDeleted();
        return await orders.UnitOfWork.SaveEntitiesAsync(cancellationToken);
    }
}

public class PurgeOrderCommandHandler(IOrderRepository orders) : IRequestHandler<PurgeOrderCommand, bool>
{
    public async Task<bool> Handle(PurgeOrderCommand command, CancellationToken cancellationToken)
    {
        var order = await orders.GetIncludingDeletedAsync(command.OrderNumber);
        // Only what already sits in the Deleted list is removed for good
        if (order is not { DeletedAt: not null })
        {
            return false;
        }

        orders.Delete(order);
        return await orders.UnitOfWork.SaveEntitiesAsync(cancellationToken);
    }
}

public class BringBackOrderCommandHandler(IOrderRepository orders) : IRequestHandler<BringBackOrderCommand, string?>
{
    public async Task<string?> Handle(BringBackOrderCommand command, CancellationToken cancellationToken)
    {
        var order = await orders.GetIncludingDeletedAsync(command.OrderNumber);
        if (order == null)
        {
            return "Order not found.";
        }

        try
        {
            order.BringBackCancelled();
        }
        catch (OrderingDomainException ex)
        {
            return ex.Message;
        }

        await orders.UnitOfWork.SaveEntitiesAsync(cancellationToken);
        return null;
    }
}
