import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:pos_app/features/floor/floor_order.dart';
import 'package:pos_app/features/places/models/place.dart';
import 'package:pos_app/features/tickets/models/enums.dart';
import 'package:pos_app/features/tickets/models/ticket_summary.dart';

Place _place(int id, PlaceKind kind, String en, String ar) =>
    Place(id: id, kind: kind, name: LocalizedText(en: en, ar: ar), status: PlaceStatus.available);

void main() {
  final room10 = _place(1, PlaceKind.room, 'Room 10', 'غرفة ١٠');
  final room2 = _place(2, PlaceKind.room, 'Room 2', 'غرفة ٢');
  final table1 = _place(3, PlaceKind.table, 'Table 1', 'ترابيزة ١');
  final station = _place(4, PlaceKind.station, 'PS 1', 'بلايستيشن ١');

  test('places go rooms, tables, stations, each counted as people count them', () {
    expect(sortedPlaces([station, table1, room10, room2]).map((p) => p.id), [2, 1, 3, 4]);
  });

  test('bills go by kind, then by their place, counter tabs first among theirs, then the oldest', () {
    final places = sortedPlaces([room10, room2, table1]);
    final bills = [
      TicketSummary(id: 1, type: TicketType.room, placeId: 1, openedAt: DateTime(2026, 11, 28, 18)),
      TicketSummary(id: 2, type: TicketType.room, placeId: 2, openedAt: DateTime(2026, 11, 28, 19)),
      TicketSummary(id: 3, type: TicketType.table, placeId: 3),
      TicketSummary(id: 4, type: TicketType.counter, openedAt: DateTime(2026, 11, 28, 20)),
      TicketSummary(id: 5, type: TicketType.counter, openedAt: DateTime(2026, 11, 28, 17)),
      // A place no longer listed sorts after the ones that are
      TicketSummary(id: 6, type: TicketType.table, placeId: 99),
    ]..sort(billOrder(places));
    expect(bills.map((b) => b.id), [2, 1, 3, 6, 5, 4]);
  });
}
