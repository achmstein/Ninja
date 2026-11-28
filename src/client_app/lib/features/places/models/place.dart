import 'package:flutter/widgets.dart';
import '../../../core/ui/ui.dart';

import 'package:ninja_app_core/models/localized_text.dart';
export 'stay.dart';
export 'place_scan.dart';

/// What a place is, for icons and words. What it *does* comes from its
/// tariff (a timed place has one), not from its kind.
enum PlaceKind {
  room(1, 'Room', LucideIcons.gamepad2),
  table(2, 'Table', LucideIcons.armchair),
  station(3, 'Station', LucideIcons.trophy);

  final int value;

  /// As the services spell it in events and requests
  final String wireName;
  final IconData icon;

  const PlaceKind(this.value, this.wireName, this.icon);

  static PlaceKind fromValue(int? value) {
    return PlaceKind.values.firstWhere(
      (e) => e.value == value,
      orElse: () => PlaceKind.room,
    );
  }

  /// From the name the services spell it by ("Table"); null for none
  static PlaceKind? fromWireName(String? name) =>
      name == null ? null : PlaceKind.values.where((e) => e.wireName == name).firstOrNull;
}

/// Place display status (computed at query time)
enum PlaceStatus {
  available(1, 'Available'),
  occupied(2, 'Occupied'),
  reserved(3, 'Reserved'), // Held: the customer has 10 min to arrive
  maintenance(4, 'Maintenance');

  final int value;
  final String label;

  const PlaceStatus(this.value, this.label);

  static PlaceStatus fromValue(int value) {
    return PlaceStatus.values.firstWhere(
      (e) => e.value == value,
      orElse: () => PlaceStatus.available,
    );
  }
}

/// Stay status (1 was Held, before the reservation became its own thing)
enum StayStatus {
  active(2, 'Running'),
  completed(3, 'Ended'),
  cancelled(4, 'Cancelled');

  final int value;
  final String label;

  const StayStatus(this.value, this.label);

  static StayStatus fromValue(int value) {
    return StayStatus.values.firstWhere(
      (e) => e.value == value,
      orElse: () => StayStatus.completed,
    );
  }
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

  /// Requested or confirmed: the customer is on their way, or due later
  bool get isOpen => this == requested || this == confirmed;

  /// The party is here: at a plain table this is what keeps the table
  bool get isSeated => this == seated;

  static ReservationStatus fromValue(int value) {
    return ReservationStatus.values.firstWhere(
      (e) => e.value == value,
      orElse: () => ReservationStatus.expired,
    );
  }
}

/// A reservation: the customer's claim on a place — for now (they have ten
/// minutes to arrive) or for later — with or without a clock. Once seated
/// at a timed place, a Stay takes over.
class Reservation {
  final int id;
  final int placeId;
  final PlaceKind placeKind;
  final LocalizedText placeName;
  final bool placeIsTimed;
  final String? customerName;
  final int? partySize;

  /// When the party is expected; null means it was made for now
  final DateTime? forTime;
  final DateTime createdAt;

  /// When it lapses unseated; null while it never will, or once closed
  final DateTime? expiresAt;

  /// On a timed place: the customer asked that the till's Confirm also start the clock
  final bool startOnConfirm;

  /// The rate they asked to start at; the till confirms at it
  final String? requestedOptionCode;
  final LocalizedText? requestedOptionName;
  final ReservationStatus status;

  /// Open, and keeping the place right now
  final bool isHolding;
  final int? stayId;
  final int branchId;
  final DateTime? seatedAt;

  Reservation({
    required this.id,
    required this.placeId,
    this.placeKind = PlaceKind.room,
    required this.placeName,
    this.placeIsTimed = false,
    this.customerName,
    this.partySize,
    this.forTime,
    required this.createdAt,
    this.expiresAt,
    this.startOnConfirm = false,
    this.requestedOptionCode,
    this.requestedOptionName,
    required this.status,
    this.isHolding = false,
    this.stayId,
    this.branchId = 1,
    this.seatedAt,
  });

  /// When the party is expected: the time it is for, or when it was made
  DateTime get reservationTime => forTime ?? createdAt;

  factory Reservation.fromJson(Map<String, dynamic> json) {
    return Reservation(
      id: json['id'] as int,
      placeId: json['placeId'] as int,
      placeKind: PlaceKind.fromValue(json['placeKind'] as int?),
      placeName: LocalizedText.parse(json['placeName'] ?? 'Place ${json['placeId']}'),
      placeIsTimed: json['placeIsTimed'] as bool? ?? false,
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

/// One way time at a place is charged: a room has "single" and "multi", a
/// timed table usually one.
class RateOption {
  final String code;
  final LocalizedText name;
  final double hourlyRate;

  const RateOption({required this.code, required this.name, required this.hourlyRate});

  factory RateOption.fromJson(Map<String, dynamic> json) => RateOption(
        code: json['code'] as String? ?? '',
        name: LocalizedText.parse(json['name']),
        hourlyRate: (json['hourlyRate'] as num?)?.toDouble() ?? 0,
      );
}

List<RateOption> parseRateOptions(dynamic tariff) {
  if (tariff is! Map<String, dynamic>) return const [];
  return (tariff['options'] as List<dynamic>? ?? const [])
      .map((e) => RateOption.fromJson(e as Map<String, dynamic>))
      .toList();
}

/// A place the customer can book: a PlayStation room, a station with a
/// clock, or a table the owner opened to reservations.
class Place {
  final int id;
  final PlaceKind kind;
  final LocalizedText name;
  final LocalizedText? description;
  final PlaceStatus displayStatus;
  final bool isActive;
  final List<RateOption> options;
  final bool isTimed;
  final bool reservable;
  final bool canReserve;
  final bool takesControllerRequests;

  Place({
    required this.id,
    this.kind = PlaceKind.room,
    required this.name,
    this.description,
    required this.displayStatus,
    this.isActive = true,
    this.options = const [],
    this.isTimed = false,
    this.reservable = false,
    this.canReserve = true,
    this.takesControllerRequests = true,
  });

  /// A choice to make between rates (single / multi)
  bool get hasOptions => options.length > 1;

  /// Can the user hold this place now?
  bool get canBookNow => canReserve && displayStatus == PlaceStatus.available;

  factory Place.fromJson(Map<String, dynamic> json) {
    return Place(
      id: json['id'] as int,
      kind: PlaceKind.fromValue(json['kind'] as int?),
      name: LocalizedText.parse(json['name']),
      description: json['description'] != null ? LocalizedText.parse(json['description']) : null,
      displayStatus: PlaceStatus.fromValue(json['status'] as int? ?? 1),
      isActive: json['isActive'] as bool? ?? true,
      options: parseRateOptions(json['tariff']),
      isTimed: json['isTimed'] as bool? ?? json['tariff'] != null,
      reservable: json['reservable'] as bool? ?? false,
      canReserve: json['canReserve'] as bool? ?? true,
      takesControllerRequests: json['takesControllerRequests'] as bool? ?? true,
    );
  }
}
