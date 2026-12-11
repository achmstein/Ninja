namespace Ninja.Catalog.API.Model;

/// <summary>
/// One saved menu scan: what it added can be taken back in one go, while
/// its items are still on the menu.
/// </summary>
public class MenuImport
{
    public Guid Id { get; set; }

    public DateTime At { get; set; }

    public string? By { get; set; }

    public int ItemCount { get; set; }

    public DateTime? UndoneAt { get; set; }
}
