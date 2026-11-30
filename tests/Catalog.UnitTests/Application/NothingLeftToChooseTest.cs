using Ninja.Catalog.API.Dtos;
using Ninja.Catalog.API.Model;

namespace Ninja.Catalog.UnitTests.Application;

/// <summary>
/// An item whose customer must pick a flavour, with every flavour out of
/// stock at the branch, cannot be ordered: the menu shows it as out, and
/// brings it back with the first flavour that returns.
/// </summary>
[TestClass]
public sealed class NothingLeftToChooseTest
{
    private static CustomizationOption Option(int id, string name) => new(new LocalizedText(name, null)) { Id = id };

    private static CatalogItem AMilkshake(bool flavourRequired = true)
    {
        var milkshake = new CatalogItem(new LocalizedText("Milkshake", null)) { Id = 62, Price = 90, CatalogTypeId = 1 };
        milkshake.Customizations.Add(new ItemCustomization(new LocalizedText("Flavor", null))
        {
            Id = 1,
            IsRequired = flavourRequired,
            Options = { Option(20, "Vanilla"), Option(21, "Chocolate") },
        });
        milkshake.Customizations.Add(new ItemCustomization(new LocalizedText("Extras", null))
        {
            Id = 2,
            AllowMultiple = true,
            Options = { Option(30, "Whipped cream") },
        });
        return milkshake;
    }

    [TestMethod]
    public void Every_flavour_out_takes_the_item_off_the_menu()
    {
        var dto = AMilkshake().ToDto(null, new HashSet<int> { 20, 21 });

        Assert.IsTrue(dto.IsOutOfStock);
        Assert.IsFalse(dto.IsAvailable);
    }

    [TestMethod]
    public void One_flavour_left_keeps_it_on()
    {
        var dto = AMilkshake().ToDto(null, new HashSet<int> { 20 });

        Assert.IsFalse(dto.IsOutOfStock);
        Assert.IsTrue(dto.IsAvailable);
    }

    [TestMethod]
    public void Extras_running_out_never_take_the_item_off()
    {
        var dto = AMilkshake().ToDto(null, new HashSet<int> { 30 });

        Assert.IsFalse(dto.IsOutOfStock);
        Assert.IsTrue(dto.IsAvailable);
    }

    [TestMethod]
    public void A_group_the_customer_may_skip_never_takes_the_item_off()
    {
        var dto = AMilkshake(flavourRequired: false).ToDto(null, new HashSet<int> { 20, 21 });

        Assert.IsFalse(dto.IsOutOfStock);
    }

    [TestMethod]
    public void It_holds_at_a_branch_with_its_own_switch_too()
    {
        var atBranch = new BranchItemOverride { BranchId = 1, CatalogItemId = 62, IsAvailable = true };

        var dto = AMilkshake().ToDto(atBranch, new HashSet<int> { 20, 21 });

        Assert.IsTrue(dto.IsOutOfStock);
        Assert.IsFalse(dto.IsAvailable);
    }
}
