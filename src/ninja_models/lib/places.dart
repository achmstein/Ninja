import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';
import 'rate_option.dart';

part 'places.freezed.dart';

/// What a place is. What it *does* comes from its tariff (a timed place has one), not from its kind.
/// Each app draws its own icon for a kind (an extension in the app's place model).
enum PlaceKind {
  room(1, 'Room'),
  table(2, 'Table'),
  station(3, 'Station');

  final int value;

  /// As the services spell it in events and requests
  final String wireName;

  const PlaceKind(this.value, this.wireName);

  static PlaceKind fromValue(int? value) => PlaceKind.values.firstWhere(
        (e) => e.value == value,
        orElse: () => PlaceKind.room,
      );

  /// From the name the services spell it by ("Table"); null for none
  static PlaceKind? fromWireName(String? name) =>
      name == null ? null : PlaceKind.values.where((e) => e.wireName == name).firstOrNull;
}

/// A place's display status, as listPlaces works it out
enum PlaceStatus {
  available(1, 'Available'),
  occupied(2, 'Occupied'),
  held(3, 'Held'), // a reservation keeps it: the customer has 10 min to arrive
  outOfService(4, 'Out of service');

  final int value;
  final String label;

  const PlaceStatus(this.value, this.label);

  static PlaceStatus fromValue(int value) => PlaceStatus.values.firstWhere(
        (e) => e.value == value,
        orElse: () => PlaceStatus.available,
      );
}

/// Where a reservation is in its life
enum ReservationStatus {
  requested(1, 'Requested'),
  confirmed(2, 'Confirmed'),
  seated(3, 'Seated'),
  cancelled(4, 'Cancelled'),
  expired(5, 'Expired'),
  completed(6, 'Completed');

  final int value;
  final String label;

  const ReservationStatus(this.value, this.label);

  /// Requested or confirmed: somebody is on their way, or due later
  bool get isOpen => this == requested || this == confirmed;

  /// The party is here: at a plain table this is what keeps the table
  bool get isSeated => this == seated;

  static ReservationStatus fromValue(int value) => ReservationStatus.values.firstWhere(
        (e) => e.value == value,
        orElse: () => ReservationStatus.expired,
      );
}

/// A reservation: a party's claim on a place, for now (they have ten minutes to arrive) or for
/// later, with or without a clock. Seated at a timed place, a Stay takes over.
@Freezed(fromJson: false, toJson: false)
abstract class Reservation with _$Reservation {
  const Reservation._();

  const factory Reservation({
    required int id,
    required int placeId,
    @Default(PlaceKind.room) PlaceKind placeKind,
    required LocalizedText placeName,
    @Default(false) bool placeIsTimed,
    String? customerId,
    String? customerName,
    int? partySize,
    /// When the party is expected; null means it was made for now
    DateTime? forTime,
    required DateTime createdAt,
    /// When it lapses unseated; null while it never will (staff-made) or once closed
    DateTime? expiresAt,
    /// On a timed place: the customer asked that the till's Confirm also start the clock
    @Default(false) bool startOnConfirm,
    /// The rate the customer asked to start at; Confirm starts at it
    String? requestedOptionCode,
    LocalizedText? requestedOptionName,
    required ReservationStatus status,
    /// Open, and keeping the place right now: made for now, or its time has come
    @Default(false) bool isHolding,
    int? stayId,
    @Default(1) int branchId,
    DateTime? seatedAt,
  }) = _Reservation;

  bool get isOpen => status.isOpen;

  /// When the party is expected: the time it is for, or when it was made
  DateTime get reservationTime => forTime ?? createdAt;

  factory Reservation.fromJson(Map<String, dynamic> json) {
    return Reservation(
      id: json['id'] as int,
      placeId: json['placeId'] as int,
      placeKind: PlaceKind.fromValue(json['placeKind'] as int?),
      placeName: LocalizedText.parse(json['placeName'] ?? 'Place ${json['placeId']}'),
      placeIsTimed: json['placeIsTimed'] as bool? ?? false,
      customerId: json['customerId'] as String?,
      customerName: json['customerName'] as String?,
      partySize: (json['partySize'] as num?)?.toInt(),
      forTime: json['for'] != null ? DateTime.parse(json['for'] as String) : null,
      createdAt: DateTime.parse(json['createdAt'] as String),
      expiresAt: json['expiresAt'] != null ? DateTime.parse(json['expiresAt'] as String) : null,
      startOnConfirm: json['startOnConfirm'] as bool? ?? false,
      requestedOptionCode: json['requestedOptionCode'] as String?,
      requestedOptionName:
          json['requestedOptionName'] != null ? LocalizedText.parse(json['requestedOptionName']) : null,
      status: ReservationStatus.fromValue(json['status'] as int),
      isHolding: json['isHolding'] as bool? ?? false,
      stayId: (json['stayId'] as num?)?.toInt(),
      branchId: (json['branchId'] as num?)?.toInt() ?? 1,
      seatedAt: json['seatedAt'] != null ? DateTime.parse(json['seatedAt'] as String) : null,
    );
  }
}

/// The party seated at a plain table on their reservation: theirs until the till clears it (a
/// timed place has a stay instead).
@Freezed(fromJson: false, toJson: false)
abstract class SeatedParty with _$SeatedParty {
  const SeatedParty._();

  const factory SeatedParty({
    required int reservationId,
    String? customerName,
    int? partySize,
    DateTime? seatedAt,
  }) = _SeatedParty;

  static SeatedParty? parse(Object? json) {
    if (json is! Map<String, dynamic>) return null;
    return SeatedParty(
      reservationId: json['reservationId'] as int,
      customerName: json['customerName'] as String?,
      partySize: (json['partySize'] as num?)?.toInt(),
      seatedAt: json['seatedAt'] != null ? DateTime.parse(json['seatedAt'] as String) : null,
    );
  }
}

/// A tariff's rate options; none for a place without a clock
List<RateOption> parseRateOptions(dynamic tariff) {
  if (tariff is! Map<String, dynamic>) return const [];
  return (tariff['options'] as List<dynamic>? ?? const [])
      .map((e) => RateOption.fromJson(e as Map<String, dynamic>))
      .toList();
}

/// A tariff's billing step in minutes (15 = quarter hours)
int parseRounding(dynamic tariff) =>
    tariff is Map ? (tariff['roundingMinutes'] as num?)?.toInt() ?? 15 : 15;

/// A place: a room, a table, a station. Timed when it has a tariff.
@Freezed(fromJson: false, toJson: false)
abstract class Place with _$Place {
  const Place._();

  const factory Place({
    required int id,
    @Default(PlaceKind.room) PlaceKind kind,
    required LocalizedText name,
    LocalizedText? description,
    required PlaceStatus status,
    @Default(true) bool isActive,
    @Default([]) List<RateOption> options,
    @Default(15) int roundingMinutes,
    /// The server's word on whether the place has a clock; read from the rates when it is not given
    bool? timed,
    /// A customer may book it (the owner opened it to reservations)
    @Default(false) bool reservable,
    @Default(true) bool canReserve,
    @Default(true) bool takesControllerRequests,
    /// The party seated here on their reservation, at a plain table
    SeatedParty? seatedReservation,
  }) = _Place;

  /// A place with a clock
  bool get isTimed => timed ?? options.isNotEmpty;

  /// A choice of rates to make (single / multi)
  bool get hasOptions => options.length > 1;

  /// The older two-rate view of a room: the first option, and the second
  double get singleRate => options.isNotEmpty ? options.first.hourlyRate : 0;
  double get multiRate => options.length > 1 ? options[1].hourlyRate : singleRate;

  RateOption? option(String? code) => options.where((o) => o.code == code).firstOrNull;

  /// Can a customer hold this place now?
  bool get canBookNow => canReserve && status == PlaceStatus.available;

  factory Place.fromJson(Map<String, dynamic> json) {
    return Place(
      id: json['id'] as int,
      kind: PlaceKind.fromValue(json['kind'] as int?),
      name: LocalizedText.parse(json['name']),
      description: LocalizedText.parseNullable(json['description']),
      status: PlaceStatus.fromValue(json['status'] as int? ?? 1),
      isActive: json['isActive'] as bool? ?? true,
      options: parseRateOptions(json['tariff']),
      roundingMinutes: parseRounding(json['tariff']),
      timed: json['isTimed'] as bool? ?? (json.containsKey('tariff') ? json['tariff'] != null : null),
      reservable: json['reservable'] as bool? ?? false,
      canReserve: json['canReserve'] as bool? ?? true,
      takesControllerRequests: json['takesControllerRequests'] as bool? ?? true,
      seatedReservation: SeatedParty.parse(json['seatedReservation']),
    );
  }
}
