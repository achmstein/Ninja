using Ninja.Sales.Domain.AggregatesModel.OnlinePaymentAggregate;

namespace Ninja.Sales.UnitTests.Domain;

/// <summary>
/// A guest who chose how to pay on the bill gets a checkout that opens on that way alone; one who chose
/// none, or a way the business does not take, is offered every way it has.
/// </summary>
[TestClass]
public class PaymentMethodChoiceTest
{
    private static PaymentSettings Settings(int? card = 11, int? wallet = 22, int? applePay = null)
    {
        var settings = new PaymentSettings();
        settings.Update("EGP", "pk", card, wallet, applePay, FeeMode.Business, 0, 0, true, true, true, DateTime.UtcNow);
        return settings;
    }

    [TestMethod]
    public void A_chosen_way_opens_the_checkout_on_it_alone()
    {
        CollectionAssert.AreEqual(new[] { 22 }, Settings().IntegrationIdsFor("wallet").ToArray());
        CollectionAssert.AreEqual(new[] { 11 }, Settings().IntegrationIdsFor("Card").ToArray());
    }

    [TestMethod]
    public void No_choice_or_a_way_not_taken_offers_every_way()
    {
        CollectionAssert.AreEqual(new[] { 11, 22 }, Settings().IntegrationIdsFor((string?)null).ToArray());
        CollectionAssert.AreEqual(new[] { 11, 22 }, Settings().IntegrationIdsFor("applepay").ToArray());
    }
}
