import 'package:ninja_app_core/models/localized_text.dart';

/// Where a delivery has got to, as the server says it
enum DeliveryStage {
  waiting,
  assigned,
  onTheWay,
  delivered,

  /// The rider could not hand it over: the bag is on its way back to the branch
  failed,

  /// The bag is back at the branch
  returned;

  /// The server's spelling of a stage; anything unknown is one still waiting
  static DeliveryStage parse(Object? value) => switch (value) {
        'Assigned' => assigned,
        'OnTheWay' => onTheWay,
        'Delivered' => delivered,
        'Failed' => failed,
        'Returned' => returned,
        _ => waiting,
      };
}

/// Where a delivery's pin came from, as Ordering says it: the customer's own
/// GPS in the app, a location the caller shared through a link the till sent,
/// where a rider handed an earlier delivery over at that door, a search on
/// the map at the till (near, not the door), or no pin at all
enum PinSource {
  customer,
  shared,
  rider,
  search,
  none;

  /// Ordering's spelling: Customer, Shared, Rider, Search, None
  String get wire => switch (this) {
        customer => 'Customer',
        shared => 'Shared',
        rider => 'Rider',
        search => 'Search',
        none => 'None',
      };

  /// Anything unknown or missing is none
  static PinSource parse(Object? value) => switch (value) {
        'Customer' => customer,
        'Shared' => shared,
        'Rider' => rider,
        'Search' => search,
        _ => none,
      };

  /// What the till says of a place: [hasPin] false is never pinned, whatever
  /// the source; a pin with no source said (an older delivery) is the
  /// customer's own, as Ordering reads those
  static PinSource of(PinSource source, {required bool hasPin}) =>
      !hasPin ? none : (source == none ? customer : source);

  /// The pin is the door itself: the customer's, shared by them, or a rider's from before
  bool get exact => this == customer || this == shared || this == rider;
}

/// The business's own delivery of an order, as the counter reads it: where
/// it goes, the number to call at the door, the fee, and who has it
class OrderDelivery {
  /// The pin; null for an address the till took over the phone without one,
  /// which the rider finds by its words
  final double? latitude;
  final double? longitude;
  final String address;
  final String? building;
  final String? floor;
  final String? apartment;
  final String? directions;
  final String phone;
  final double fee;

  /// Straight-line from the branch; null without a pin
  final int? distanceMeters;

  final DeliveryStage stage;
  final String? riderUserId;
  final String? riderName;
  final DateTime? outAt;
  final DateTime? deliveredAt;

  /// Why the rider could not hand it over (a code: NoAnswer, Refused, WrongAddress, Other)
  final String? failureReason;

  /// The till took the rider's cash, which settled the bill
  final DateTime? cashHandedInAt;

  /// What the till counted in from the rider for it
  final double? cashCollected;

  /// The courier company that has it instead of a rider; null while a rider has it, or nobody
  final int? courierProviderId;
  final String? courierProvider;

  /// Who the company sent, when it said
  final String? courierName;
  final String? courierPhone;

  /// What the company charges the business for it
  final double? courierFee;

  /// What the courier collected, once said: the company owes it, nothing is taken in at the till
  final double? courierCollected;

  /// A connected company's id for the job: set, its own system has it and says who it sends
  final String? courierJobId;

  /// Where the company lets the courier be followed, when it gave one
  final String? courierTrackingUrl;

  /// The branch's named area it was priced by, as it was called when the order was placed
  final LocalizedText? zoneName;

  /// About how long that area takes, when the owner said
  final int? etaMinutes;

  /// Where the pin came from
  final PinSource pinSource;

  const OrderDelivery({
    this.latitude,
    this.longitude,
    required this.address,
    this.building,
    this.floor,
    this.apartment,
    this.directions,
    required this.phone,
    this.fee = 0,
    this.distanceMeters,
    this.stage = DeliveryStage.waiting,
    this.riderUserId,
    this.riderName,
    this.outAt,
    this.deliveredAt,
    this.failureReason,
    this.cashHandedInAt,
    this.cashCollected,
    this.courierProviderId,
    this.courierProvider,
    this.courierName,
    this.courierPhone,
    this.courierFee,
    this.courierCollected,
    this.courierJobId,
    this.courierTrackingUrl,
    this.zoneName,
    this.etaMinutes,
    this.pinSource = PinSource.none,
  });

  /// A courier company has it, not one of the branch's riders
  bool get hasCourier => courierProviderId != null;

  /// Who has it, as the till names them: the rider, or the courier company and who it sent
  String? get holderName => riderName ?? (courierProvider == null ? null : [courierProvider, ?courierName].join(' · '));

  static double _num(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;
  static double? _maybe(Object? v) => v == null ? null : _num(v);

  /// Kept in UTC, the server's own; shown in the till's local time where it is drawn
  static DateTime? _time(Object? value) => value is String ? DateTime.tryParse(value)?.toUtc() : null;

  static String? _text(Object? value) {
    final text = value is String ? value.trim() : null;
    return text == null || text.isEmpty ? null : text;
  }

  static LocalizedText? _name(Object? value) {
    if (value == null) return null;
    final name = value is Map ? LocalizedText.fromJson(value.cast<String, dynamic>()) : LocalizedText.parse(value);
    return name.isEmpty ? null : name;
  }

  static OrderDelivery? parse(Object? json) {
    if (json is! Map<String, dynamic>) return null;
    return OrderDelivery(
      latitude: _maybe(json['latitude']),
      longitude: _maybe(json['longitude']),
      address: _text(json['address']) ?? '',
      building: _text(json['building']),
      floor: _text(json['floor']),
      apartment: _text(json['apartment']),
      directions: _text(json['directions']),
      phone: _text(json['phone']) ?? '',
      fee: _num(json['fee']),
      distanceMeters: _maybe(json['distanceMeters'])?.round(),
      stage: DeliveryStage.parse(json['stage']),
      riderUserId: _text(json['riderUserId']),
      riderName: _text(json['riderName']),
      outAt: _time(json['outAt']),
      deliveredAt: _time(json['deliveredAt']),
      failureReason: _text(json['failureReason']),
      cashHandedInAt: _time(json['cashHandedInAt']),
      cashCollected: _maybe(json['cashCollected']),
      courierProviderId: _maybe(json['courierProviderId'])?.round(),
      courierProvider: _text(json['courierProvider']),
      courierName: _text(json['courierName']),
      courierPhone: _text(json['courierPhone']),
      courierFee: _maybe(json['courierFee']),
      courierCollected: _maybe(json['courierCollected']),
      courierJobId: _text(json['courierJobId']),
      courierTrackingUrl: _text(json['courierTrackingUrl']),
      zoneName: _name(json['zoneName']),
      etaMinutes: _maybe(json['etaMinutes'])?.round(),
      pinSource: PinSource.parse(json['pinSource']),
    );
  }

  /// How good the pin is, as the till says it: none without one
  PinSource get pinQuality => PinSource.of(pinSource, hasPin: hasPin);

  /// The customer's number to dial: only what a dialler reads (digits, a leading +)
  Uri get phoneUri => Uri(scheme: 'tel', path: phone.replaceAll(RegExp(r'[^0-9+]'), ''));

  bool get hasPin => latitude != null && longitude != null;

  /// Google Maps' way to the door from wherever the rider is: to the pin,
  /// or to the address as the caller said it, for Maps to find
  Uri get directionsUri => Uri.parse(
      'https://www.google.com/maps/dir/?api=1&destination=${hasPin ? '$latitude,$longitude' : Uri.encodeQueryComponent(address)}');

  /// The address on one line, the street first. [separator] is the
  /// language's list comma (", " or "، "), from the app's strings.
  String line({required String building, required String floor, required String apartment, required String separator}) {
    final parts = [
      if ((this.building ?? '').isNotEmpty) '$building ${this.building}',
      if ((this.floor ?? '').isNotEmpty) '$floor ${this.floor}',
      if ((this.apartment ?? '').isNotEmpty) '$apartment ${this.apartment}',
    ];
    return parts.isEmpty ? address : '$address · ${parts.join(separator)}';
  }
}
