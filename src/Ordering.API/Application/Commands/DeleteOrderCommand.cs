#nullable enable
namespace Ninja.Ordering.API.Application.Commands;

/// <summary>Moves a cancelled order to the Deleted list.</summary>
public record DeleteOrderCommand(int OrderNumber, string By = "admin") : IRequest<bool>;

/// <summary>Puts an order back from the Deleted list, as it was.</summary>
public record RestoreOrderCommand(int OrderNumber) : IRequest<bool>;

/// <summary>Removes an order from the Deleted list for good.</summary>
public record PurgeOrderCommand(int OrderNumber) : IRequest<bool>;

/// <summary>A cancelled order nobody had accepted goes back to waiting. Null when it went back; otherwise why not.</summary>
public record BringBackOrderCommand(int OrderNumber) : IRequest<string?>;
