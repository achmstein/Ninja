import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_models/deliveries.dart';
import 'package:ninja_models/orders.dart';
import 'package:ninja_models/places.dart';

void main() {
  test('an order reads its status by name or number, its place kind by name, and its delivery', () {
    final order = Order.fromJson({
      'orderNumber': 42, 'date': '2026-11-30T10:00:00Z', 'status': 'AwaitingPayment', 'total': 150,
      'placeKind': 'Table', 'placeName': {'en': 'T4'}, 'paysOnline': true,
      'orderItems': [{'productName': 'Tea', 'unitPrice': 20, 'units': 2}],
      'delivery': {'stage': 'OnTheWay', 'riderName': ' Omar ', 'fee': '15', 'zoneName': {'en': 'Maadi'}},
    });
    expect((order.id, order.status, order.placeKind, order.paidAhead), (42, OrderStatus.awaitingPayment, PlaceKind.table, false));
    expect(order.items.single.totalPrice, 40);
    expect((order.delivery?.stage, order.delivery?.riderName, order.delivery?.fee), (DeliveryStage.onTheWay, 'Omar', 15.0));
    expect(Order.fromJson({'Id': 0, 'id': 7, 'Date': '2026-11-30T10:00:00Z', 'Status': 3, 'Total': 1}).status, OrderStatus.confirmed);
  });

  test('a counter order has no place kind and no delivery', () {
    final order = Order.fromJson({'id': 1, 'date': '2026-11-30T10:00:00Z', 'status': 'Submitted', 'total': 10});
    expect((order.placeKind, order.delivery), (null, null));
  });

  test('a delivery reads the till board and the rider list the same way, and words its door', () {
    final d = DeliveryOrder.fromJson({
      'orderNumber': 9, 'total': '120.5', 'items': [{'productName': 'Pizza', 'units': 1}],
      'delivery': {'stage': 'Delivered', 'address': 'Tahrir St', 'floor': '3', 'apartment': ' ', 'latitude': 30.1, 'longitude': '31.2', 'pinSource': 'Search'},
    });
    expect((d.total, d.toCollect, d.isDone, d.cashInHand, d.items.single.units), (120.5, 120.5, true, true, 1));
    expect((d.delivery.hasPin, d.delivery.pinQuality, d.delivery.pinQuality.exact), (true, PinSource.search, false));
    expect(d.delivery.line(building: 'Bldg', floor: 'Floor', apartment: 'Apt', separator: ', '), 'Tahrir St · Floor 3');
    expect(DeliveryStage.parse('Nonsense'), DeliveryStage.waiting);
    expect(DeliveryStage.onTheWay.wire, 'OnTheWay');
  });
}
