import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pos_app/features/sale/models/sale_delivery.dart';
import 'package:pos_app/features/sale/models/sale_line.dart';
import 'package:pos_app/features/sale/providers/sale_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';

SaleLine latte({int quantity = 1, List<SaleCustomization> customizations = const []}) => SaleLine(
      productId: 1,
      nameEn: 'Latte',
      nameAr: 'لاتيه',
      price: 55,
      quantity: quantity,
      customizations: customizations,
    );

const oat = SaleCustomization(
  customizationId: 2,
  customizationNameEn: 'Milk',
  optionId: 3,
  optionNameEn: 'Oat',
  priceAdjustment: 15,
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await KeyValueStore.load();
  });

  test('the same item merges into one line, a different option is another line', () {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    final sale = container.read(saleProvider.notifier);

    sale.add(latte());
    sale.add(latte(quantity: 2));
    sale.add(latte(customizations: const [oat]));

    final lines = container.read(saleProvider).lines;
    expect(lines.length, 2);
    expect(lines.first.quantity, 3);
    expect(lines.last.customizations.single.optionId, 3);
    expect(saleTotal(lines), 3 * 55 + 55);
  });

  test('pointing the cart at another bill empties it; clearing keeps the target', () {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    final sale = container.read(saleProvider.notifier);

    sale.setTarget(104);
    sale.add(latte());
    sale.setTarget(104);
    expect(container.read(saleProvider).lines, isNotEmpty);

    sale.setTarget(null);
    expect(container.read(saleProvider).lines, isEmpty);

    sale.add(latte());
    sale.setCustomer(const SaleCustomer(name: 'Sara'));
    sale.clear();
    final state = container.read(saleProvider);
    expect(state.lines, isEmpty);
    expect(state.customer, isNull);
    expect(state.target, isNull);
  });

  test('a delivery rides on the walk-in sale, survives a restart, and goes with the sale', () async {
    const delivery = SaleDelivery(address: 'Maadi, Road 9', phone: '01001234567', building: '12', latitude: 30.06, longitude: 31.47);
    SharedPreferences.setMockInitialValues({
      'ninja-pos-sale': json.encode(SaleState(lines: [latte()], delivery: delivery).toJson()),
    });
    await KeyValueStore.load();

    final container = ProviderContainer();
    addTearDown(container.dispose);
    final restored = container.read(saleProvider).delivery;
    expect(restored?.address, 'Maadi, Road 9');
    expect(restored?.hasPin, isTrue);

    final sale = container.read(saleProvider.notifier);
    sale.setDelivery(null);
    expect(container.read(saleProvider).delivery, isNull, reason: 'not a delivery after all');
    sale.setDelivery(delivery);
    sale.clear();
    expect(container.read(saleProvider).delivery, isNull, reason: 'the sale landed');
    sale.setDelivery(delivery);
    sale.setTarget(104);
    expect(container.read(saleProvider).delivery, isNull, reason: 'a round on an open bill is never delivered');
  });

  test('a persisted cart is whole before the first screen builds', () async {
    SharedPreferences.setMockInitialValues({
      'ninja-pos-sale': json.encode(
        SaleState(lines: [latte(quantity: 2)], note: 'no sugar', target: 104).toJson(),
      ),
    });
    await KeyValueStore.load();

    final container = ProviderContainer();
    addTearDown(container.dispose);
    final state = container.read(saleProvider);
    expect(state.target, 104);
    expect(state.note, 'no sugar');
    expect(state.lines.single.quantity, 2);
  });
}
