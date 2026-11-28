import 'package:flutter_test/flutter_test.dart';
import 'package:pos_app/features/sale/application/sale_charge_service.dart';
import 'package:pos_app/features/sale/models/sale_delivery.dart';
import 'package:pos_app/features/sale/models/sale_line.dart';
import 'package:pos_app/features/sale/providers/sale_provider.dart';
import 'package:pos_app/features/tickets/models/enums.dart';
import 'package:pos_app/features/tickets/models/pricing.dart';

void main() {
  const latte = SaleLine(productId: 1, nameEn: 'Latte', nameAr: 'لاتيه', price: 60, quantity: 2);
  const large = SaleLine(
    productId: 1,
    nameEn: 'Latte',
    nameAr: 'لاتيه',
    price: 70,
    quantity: 1,
    customizations: [SaleCustomization(customizationId: 3, customizationNameEn: 'Size', optionId: 9, optionNameEn: 'Large', priceAdjustment: 10)],
  );
  const cake = SaleLine(productId: 2, nameEn: 'Cake', nameAr: 'كيك', price: 40, quantity: 1);

  group('SaleRequest', () {
    test('the same sale sent again keeps its id; a changed one gets a new id', () {
      final request = SaleRequest();
      final first = request.idFor('a');
      expect(request.idFor('a'), first);
      expect(request.idFor('b'), isNot(first));
    });

    test('a landed sale starts the next one afresh', () {
      final request = SaleRequest();
      final first = request.idFor('a');
      request.reset();
      expect(request.idFor('a'), isNot(first));
    });

    test('resigned (a caller became a customer), a retry keeps its id', () {
      final request = SaleRequest();
      final first = request.idFor('a');
      request.resign('a+customer');
      expect(request.idFor('a+customer'), first);
    });
  });

  group('saleSignature', () {
    test('a customer, a note or a delivery makes it another sale', () {
      const plain = SaleState(lines: [latte]);
      final base = saleSignature(plain, delivering: false);
      expect(saleSignature(const SaleState(lines: [latte], customer: SaleCustomer(name: 'Mona')), delivering: false),
          isNot(base));
      expect(saleSignature(const SaleState(lines: [latte], note: 'no sugar'), delivering: false), isNot(base));
      const delivery = SaleState(lines: [latte], delivery: SaleDelivery(address: 'Maadi', phone: '01001234567'));
      expect(saleSignature(delivery, delivering: true), isNot(base));
      // A delivery the branch does not take is not part of what is sent
      expect(saleSignature(delivery, delivering: false), base);
    });

    test('spaces around the note are not a change', () {
      expect(saleSignature(const SaleState(lines: [latte], note: ' hot '), delivering: false),
          saleSignature(const SaleState(lines: [latte], note: 'hot'), delivering: false));
    });
  });

  test('customerPreferenceItems keeps the last customized line per item, and nothing plain', () {
    expect(customerPreferenceItems([latte, cake]), isEmpty);
    expect(customerPreferenceItems([latte, large, cake]), [
      {
        'catalogItemId': 1,
        'selectedOptions': [
          {'customizationId': 3, 'optionId': 9},
        ],
      },
    ]);
  });

  test('offlineCounterTicket prices a counter sale as Sales will on replay', () {
    final ticket = offlineCounterTicket(
      const SaleState(lines: [latte, cake], customer: SaleCustomer(id: 'u1', name: 'Mona')),
      const PricingView(vatRate: 0.14, serviceChargeRate: 0.12),
      now: DateTime(2026, 11, 28),
    );
    expect(ticket.type, TicketType.counter);
    expect(ticket.label, 'Mona');
    expect(ticket.subtotal, 160);
    // No service charge on a counter sale; VAT on top
    expect(ticket.total, closeTo(182.4, 0.001));
    expect(ticket.lines.map((l) => l.id), [1, 2]);
    expect(ticket.lines.first.qty, 2);
    expect(ticket.lines.every((l) => l.customerId == 'u1'), isTrue);
  });
}
