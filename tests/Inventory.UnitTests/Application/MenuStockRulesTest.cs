namespace Ninja.Inventory.UnitTests.Application;

using Ninja.Inventory.API.Application.Services;
using Ninja.Inventory.Domain.AggregatesModel.RecipeAggregate;

/// <summary>
/// What the storeroom lets decide the menu: a menu item hangs on what every
/// sale of it takes, a choice on what its own lines take, and an ingredient
/// holds a sale back only once the branch has had it and has none left.
/// </summary>
[TestClass]
public class MenuStockRulesTest
{
    private const int Milkshake = 62;
    private const int Milk = 1;
    private const int VanillaIceCream = 2;
    private const int ChocolateIceCream = 3;
    private const int CaramelSauce = 4;
    private const int Cup = 5;
    private const int SmallBag = 6;

    private const int Vanilla = 20;
    private const int Chocolate = 21;
    private const int Caramel = 22;
    private const int Light = 30;
    private const int Spiced = 31;

    private static Recipe AMilkshake() => new(Milkshake,
    [
        new RecipeLine(Milk, 110, slot: 1),
        new RecipeLine(Cup, 1, slot: 2),
        new RecipeLine(VanillaIceCream, 450, [Vanilla], slot: 3),
        new RecipeLine(ChocolateIceCream, 450, [Chocolate], slot: 3),
        new RecipeLine(VanillaIceCream, 450, [Caramel], slot: 3),
        new RecipeLine(CaramelSauce, 50, [Caramel], slot: 4),
        // A bag only a pair of choices takes: it cannot sell either choice out on its own
        new RecipeLine(SmallBag, 7, [Light, Spiced], slot: 5),
        RecipeLine.None(2, Cup, [Light]),
    ]);

    [TestMethod]
    public void A_menu_item_hangs_on_what_every_sale_takes()
    {
        var items = MenuStockRules.ItemIngredients([AMilkshake()]);

        CollectionAssert.AreEquivalent(new[] { Milk, Cup }, items[Milkshake]);
    }

    [TestMethod]
    public void A_choice_hangs_on_what_its_own_lines_take()
    {
        var options = MenuStockRules.OptionIngredients([AMilkshake()]);

        CollectionAssert.AreEquivalent(new[] { VanillaIceCream }, options[Vanilla]);
        CollectionAssert.AreEquivalent(new[] { ChocolateIceCream }, options[Chocolate]);
        CollectionAssert.AreEquivalent(new[] { VanillaIceCream, CaramelSauce }, options[Caramel]);
    }

    [TestMethod]
    public void A_pair_of_choices_and_a_choice_that_takes_nothing_decide_no_choice()
    {
        var options = MenuStockRules.OptionIngredients([AMilkshake()]);

        Assert.IsFalse(options.ContainsKey(Light), "a none override deducts nothing, and the pair's bag is not Light's alone");
        Assert.IsFalse(options.ContainsKey(Spiced));
    }

    [TestMethod]
    public void An_ingredient_holds_a_sale_back_once_the_branch_had_it_and_has_none_left()
    {
        Assert.IsTrue(MenuStockRules.RanOut(autoSoldOut: true, everMoved: true, onHand: 0));
        Assert.IsTrue(MenuStockRules.RanOut(autoSoldOut: true, everMoved: true, onHand: -2), "oversold is out");
        Assert.IsFalse(MenuStockRules.RanOut(autoSoldOut: true, everMoved: true, onHand: 0.5m));
    }

    [TestMethod]
    public void A_storeroom_not_counted_yet_is_not_an_empty_menu()
    {
        Assert.IsFalse(MenuStockRules.RanOut(autoSoldOut: true, everMoved: false, onHand: 0));
    }

    [TestMethod]
    public void An_ingredient_that_does_not_sell_out_never_holds_a_sale_back()
    {
        Assert.IsFalse(MenuStockRules.RanOut(autoSoldOut: false, everMoved: true, onHand: 0));
    }
}
