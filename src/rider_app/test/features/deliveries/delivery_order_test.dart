import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rider_app/core/models/money.dart';
import 'package:rider_app/features/deliveries/models/delivery_order.dart';

Map<String, dynamic> _json({String stage = 'Assigned', String? deliveredAt, String? cashHandedInAt, num total = 115, String? confirmedAt}) => {
      'orderNumber': 42,
      'confirmedAt': confirmedAt ?? '2026-10-04T10:00:00Z',
      'customerName': 'Mona',
      'total': total,
      'items': [
        {'productName': {'en': 'Latte', 'ar': 'لاتيه'}, 'units': 2, 'customizationsDescription': {'en': 'Oat milk'}},
      ],
      'delivery': {
        'latitude': 30.0444,
        'longitude': '31.2357',
        'address': 'Tahrir St',
        'building': '12',
        'floor': '3',
        'apartment': null,
        'directions': 'Blue gate',
        'phone': '01001234567',
        'stage': stage,
        'deliveredAt': deliveredAt,
        'cashHandedInAt': cashHandedInAt,
      },
    };

void main() {
  group('DeliveryOrder', () {
    test('reads what the server sends, numbers as numbers or strings', () {
      final order = DeliveryOrder.fromJson(_json());
      expect(order.orderNumber, 42);
      expect(order.delivery.longitude, 31.2357);
      expect(order.stage, DeliveryStage.assigned);
      expect(order.items.single.units, 2);
      expect(order.items.single.options?.en, 'Oat milk');
      expect(order.delivery.apartment, isNull);
      expect(order.delivery.zoneName, isNull, reason: 'in no named area');
    });

    test('reads the branch it leaves from, and does without it from a server that does not say', () {
      expect(DeliveryOrder.fromJson({..._json(), 'branchId': 2}).branchId, 2);
      expect(DeliveryOrder.fromJson({..._json(), 'branchId': '3'}).branchId, 3);
      expect(DeliveryOrder.fromJson(_json()).branchId, isNull);
    });

    test('reads the named area the delivery goes to', () {
      final json = _json();
      (json['delivery'] as Map<String, dynamic>)['zoneName'] = {'en': 'Maadi Degla', 'ar': 'دجلة المعادي'};
      final order = DeliveryOrder.fromJson(json);
      expect(order.delivery.zoneName?.getText(const Locale('en')), 'Maadi Degla');
      expect(order.delivery.zoneName?.getText(const Locale('ar')), 'دجلة المعادي');

      (json['delivery'] as Map<String, dynamic>)['zoneName'] = {'en': ' ', 'ar': null};
      expect(DeliveryOrder.fromJson(json).delivery.zoneName, isNull, reason: 'a blank name is no name');
    });

    test('says the address on one line, street first, leaving out what is missing, in the language\'s list comma', () {
      final order = DeliveryOrder.fromJson(_json());
      expect(order.delivery.line(building: 'Bldg', floor: 'Floor', apartment: 'Apt', separator: ', '), 'Tahrir St · Bldg 12, Floor 3');
      expect(order.delivery.line(building: 'عمارة', floor: 'دور', apartment: 'شقة', separator: '، '), 'Tahrir St · عمارة 12، دور 3');
    });

    test('reads the stages a delivery can end in, and keeps a bag to bring back on the rider\'s list', () {
      expect(DeliveryStage.parse('Failed'), DeliveryStage.failed);
      expect(DeliveryStage.parse('Returned'), DeliveryStage.returned);
      final day = RiderDay.of([
        DeliveryOrder.fromJson(_json(stage: 'Failed')),
        DeliveryOrder.fromJson(_json(stage: 'Returned')),
        DeliveryOrder.fromJson(_json(stage: 'OnTheWay')),
      ]);
      expect(day.toGo.map((o) => o.stage), containsAll([DeliveryStage.failed, DeliveryStage.onTheWay]));
      expect(day.delivered.single.stage, DeliveryStage.returned);
      expect(day.anyOut, isTrue);
      expect(day.cashInHand, 0, reason: 'a returned bag carries no cash');
    });

    test('dials only what a dialer reads', () {
      final json = _json();
      (json['delivery'] as Map)['phone'] = '010 0123-4567';
      expect(DeliveryOrder.fromJson(json).delivery.phoneUri.toString(), 'tel:01001234567');
    });

    test('leads to the door on Google Maps and calls the phone', () {
      final order = DeliveryOrder.fromJson(_json());
      expect(order.delivery.directionsUri.toString(), 'https://www.google.com/maps/dir/?api=1&destination=30.0444,31.2357');
      expect(order.delivery.phoneUri.toString(), 'tel:01001234567');
    });

    test('an address the till took over the phone, without a pin, is found by its words', () {
      final json = _json();
      (json['delivery'] as Map)
        ..['latitude'] = null
        ..['longitude'] = null
        ..['address'] = 'Maadi, Road 9';
      final order = DeliveryOrder.fromJson(json);
      expect(order.delivery.hasPin, isFalse);
      expect(order.delivery.latitude, isNull);
      expect(order.delivery.directionsUri.toString(), 'https://www.google.com/maps/dir/?api=1&destination=Maadi%2C+Road+9');
    });

    test('says where the pin came from: none without one, the customer for an older one that does not say', () {
      final searched = _json();
      (searched['delivery'] as Map)['pinSource'] = 'Search';
      expect(DeliveryOrder.fromJson(searched).delivery.pinQuality, PinSource.search);
      final byRider = _json();
      (byRider['delivery'] as Map)['pinSource'] = 'Rider';
      expect(DeliveryOrder.fromJson(byRider).delivery.pinQuality, PinSource.rider);
      expect(DeliveryOrder.fromJson(_json()).delivery.pinQuality, PinSource.customer);
      final noPin = _json();
      (noPin['delivery'] as Map)
        ..['latitude'] = null
        ..['longitude'] = null
        ..['pinSource'] = 'Shared';
      expect(DeliveryOrder.fromJson(noPin).delivery.pinQuality, PinSource.none);
    });

    test('an unknown stage is one still waiting', () {
      expect(DeliveryOrder.fromJson(_json(stage: 'Something')).stage, DeliveryStage.waiting);
    });
  });

  group('RiderDay', () {
    test('splits what is to go from what was delivered, and counts the cash still out', () {
      final day = RiderDay.of([
        DeliveryOrder.fromJson(_json(stage: 'OnTheWay', confirmedAt: '2026-10-04T11:00:00Z')),
        DeliveryOrder.fromJson(_json(stage: 'Assigned', confirmedAt: '2026-10-04T10:00:00Z')),
        DeliveryOrder.fromJson(_json(stage: 'Delivered', deliveredAt: '2026-10-04T09:00:00Z', total: 50)),
        DeliveryOrder.fromJson(_json(stage: 'Delivered', deliveredAt: '2026-10-04T08:00:00Z', cashHandedInAt: '2026-10-04T08:30:00Z', total: 70)),
      ]);
      expect(day.toGo.map((o) => o.stage), [DeliveryStage.assigned, DeliveryStage.onTheWay]);
      expect(day.delivered.length, 2);
      expect(day.cashInHand, 50);
    });
  });

  final marks = RegExp('[${String.fromCharCode(0x2066)}${String.fromCharCode(0x2069)}]');

  test('money reads as the rest of the product: grouped, two places, the currency in the language', () {
    expect(formatMoney(1250, 'EGP', const Locale('en')).replaceAll(marks, ''), '1,250.00 EGP');
    expect(formatMoney(12.5, 'EGP', const Locale('ar')).replaceAll(marks, ''), '12.50 ج.م');
  });
}
