import '../../core/utils/natural_order.dart';
import '../places/models/place.dart';
import '../tickets/models/enums.dart';
import '../tickets/models/ticket_summary.dart';

/// Places in the order people count them, Room 2 before Room 10: rooms
/// first, then tables, then stations. By one name whatever the till's
/// language, as the server orders them: by the screen's own the order changed
/// with the language (Arabic names sort apart from the English ones).
List<Place> sortedPlaces(Iterable<Place> places) => [...places]
  ..sort((a, b) {
    final byKind = a.kind.value.compareTo(b.kind.value);
    return byKind != 0 ? byKind : naturalCompare(a.name.primary, b.name.primary);
  });

/// Bills in the order of their places: by kind, then where their place
/// stands among [places] (counter tabs first among theirs, a place no longer
/// listed after all), then the oldest first
int Function(TicketSummary, TicketSummary) billOrder(List<Place> places) {
  final placeOrder = {for (final (i, place) in places.indexed) place.id: i};
  int placeRank(TicketSummary b) => switch (b.type) {
        TicketType.counter => 0,
        _ => placeOrder[b.placeId] ?? places.length,
      };
  return (a, b) {
    final byType = (a.type?.index ?? 99).compareTo(b.type?.index ?? 99);
    if (byType != 0) return byType;
    final byPlace = placeRank(a).compareTo(placeRank(b));
    if (byPlace != 0) return byPlace;
    return (a.openedAt ?? DateTime(0)).compareTo(b.openedAt ?? DateTime(0));
  };
}
