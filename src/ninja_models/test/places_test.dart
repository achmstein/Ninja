import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_models/places.dart';
import 'package:ninja_models/stays.dart';

void main() {
  final tariff = {
    'roundingMinutes': 30,
    'options': [
      {'code': 'single', 'name': {'en': 'Single'}, 'hourlyRate': 60},
      {'code': 'multi', 'name': {'en': 'Multi'}, 'hourlyRate': 90},
    ],
  };

  test('a place with a tariff is timed, with its rates and step; one without is not', () {
    final room = Place.fromJson({'id': 1, 'kind': 1, 'name': {'en': 'Room 1'}, 'status': 3, 'tariff': tariff});
    expect((room.isTimed, room.hasOptions, room.roundingMinutes, room.status), (true, true, 30, PlaceStatus.held));
    expect(room.option('multi')?.hourlyRate, 90);

    final table = Place.fromJson({'id': 2, 'kind': 2, 'name': {'en': 'T2'}, 'tariff': null});
    expect((table.isTimed, table.kind, table.status, table.canBookNow), (false, PlaceKind.table, PlaceStatus.available, true));
  });

  test('the server\'s word on timed wins over the rates, and a place built without either reads its rates', () {
    expect(Place.fromJson({'id': 3, 'name': {'en': 'X'}, 'isTimed': false, 'tariff': tariff}).isTimed, false);
    expect(Place(id: 4, name: Place.fromJson({'id': 4, 'name': 'Y'}).name, status: PlaceStatus.available).isTimed, false);
  });

  test('a stay reads its status as a number or a name, and its rate and clock', () {
    final json = {
      'id': 7, 'placeId': 1, 'placeName': {'en': 'Room 1'}, 'customerName': 'Ahmed',
      'createdAt': '2026-11-30T10:00:00Z', 'startedAt': '2026-11-30T10:00:00Z', 'endedAt': '2026-11-30T11:30:05Z',
      'status': 3, 'tariff': tariff, 'currentOptionCode': 'multi',
    };
    final stay = Stay.fromJson(json);
    expect((stay.status, stay.customerName, stay.activeRate, stay.formattedDuration), (StayStatus.ended, 'Ahmed', 90.0, '01:30:05'));
    expect(Stay.fromJson({...json, 'status': 'Running'}).status, StayStatus.running);
    expect(Stay.fromJson({...json, 'currentOptionCode': null}).currentHourlyRate, isNull);
  });
}
