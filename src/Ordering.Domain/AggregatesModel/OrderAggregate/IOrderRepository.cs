namespace Ninja.Ordering.Domain.AggregatesModel.OrderAggregate;

//This is just the RepositoryContracts or Interface defined at the Domain Layer
//as requisite for the Order Aggregate

public interface IOrderRepository : IRepository<Order>
{
    Order Add(Order order);

    void Update(Order order);

    void Delete(Order order);

    /// <summary>An order by id whether or not it sits in the Deleted list.</summary>
    Task<Order> GetIncludingDeletedAsync(int orderId);

    Task<Order> GetAsync(int orderId);

    /// <summary>
    /// The orders a guest device placed that no account has claimed yet -
    /// what a guest who signs in takes with them. Cancelled ones stay behind.
    /// </summary>
    Task<List<int>> GetUnclaimedGuestOrderIdsAsync(string guestId);

    void AddRating(OrderRating rating);

    /// <summary>The order a delivery platform dispatched under this token, loaded whole; null when none was.</summary>
    Task<Order> FindByPlatformTokenAsync(string token);

    /// <summary>The id of the order placed under this request id; null when none was.</summary>
    Task<int?> FindIdByRequestIdAsync(Guid requestId);
}
