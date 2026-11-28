import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';

/// The branch's answer for a delivery the till takes over the phone
/// (`GET /api/orders/delivery/till-quote`)
class TillDeliveryQuote {
  final bool delivers;

  /// Within the radius; true without a pin, where the cashier knows the streets
  final bool inRange;
  final int? distanceMeters;
  final double fee;
  final double minimumOrder;
  final double radiusKm;

  /// The pin read from the pasted location
  final double? latitude;
  final double? longitude;

  /// False when a location was pasted but no point could be read from it
  final bool locationRead;

  /// The business's other branches that deliver to the pin, nearest first, when
  /// it is out of this branch's area or one of them is clearly nearer
  final List<DeliveryAlternative> alternatives;

  /// The branch delivers to an area drawn on the map, not a circle: being
  /// outside it is said without a radius (which reads 0 then)
  final bool hasArea;

  /// The branch's named area the delivery is in: the one asked for by name,
  /// else the one the pin fell in. [fee] and [minimumOrder] are then its own.
  final int? zoneId;
  final LocalizedText? zoneName;
  final int? etaMinutes;

  /// That area is switched off for a while
  final bool zoneOff;

  /// This branch's named areas, in the owner's order: what the cashier picks from by name
  final List<DeliveryZone> zones;

  const TillDeliveryQuote({
    this.delivers = false,
    this.inRange = true,
    this.distanceMeters,
    this.fee = 0,
    this.minimumOrder = 0,
    this.radiusKm = 0,
    this.latitude,
    this.longitude,
    this.locationRead = true,
    this.alternatives = const [],
    this.hasArea = false,
    this.zoneId,
    this.zoneName,
    this.etaMinutes,
    this.zoneOff = false,
    this.zones = const [],
  });

  bool get pinned => latitude != null && longitude != null;

  /// The area the quote is for, off this branch's list; null when it is for none
  DeliveryZone? get zone => zoneId == null ? null : zoneById(zones, zoneId!);

  factory TillDeliveryQuote.fromJson(Map<String, dynamic> json) => TillDeliveryQuote(
        delivers: json['delivers'] == true,
        inRange: json['inRange'] != false,
        distanceMeters: json['distanceMeters'] == null ? null : toInt(json['distanceMeters']),
        fee: toNumber(json['fee']),
        minimumOrder: toNumber(json['minimumOrder']),
        radiusKm: toNumber(json['radiusKm']),
        latitude: json['latitude'] == null ? null : toNumber(json['latitude']),
        longitude: json['longitude'] == null ? null : toNumber(json['longitude']),
        locationRead: json['locationRead'] != false,
        alternatives: [
          for (final a in (json['alternatives'] as List<dynamic>? ?? const <dynamic>[]))
            DeliveryAlternative.fromJson((a as Map).cast<String, dynamic>()),
        ],
        hasArea: json['hasArea'] == true,
        zoneId: json['zoneId'] == null ? null : toInt(json['zoneId']),
        zoneName: DeliveryZone.nameOf(json['zoneName']),
        etaMinutes: json['etaMinutes'] == null ? null : toInt(json['etaMinutes']),
        zoneOff: json['zoneOff'] == true,
        zones: DeliveryZone.listOf(json['zones']),
      );
}

/// The call centre's answer for a caller's location: every branch whose area
/// takes it in, nearest first, paused ones flagged
/// (`GET /api/orders/delivery/resolve-staff`)
class StaffDeliveryResolution {
  /// Some branch delivers at all
  final bool delivers;
  final double? latitude;
  final double? longitude;

  /// False when a location was given but no point could be read from it
  final bool locationRead;

  /// The branches whose area takes the point in, nearest first. Empty with no
  /// point on the map, or when none goes that far.
  final List<DeliveryAlternative> branches;

  /// Every branch that delivers at all, with no distance: what the agent
  /// picks from by hand when the caller only said where they live
  final List<DeliveryAlternative> delivering;

  /// Every named area of every branch that delivers: what the agent picks from by name
  final List<DeliveryZone> zones;

  const StaffDeliveryResolution({
    this.delivers = false,
    this.latitude,
    this.longitude,
    this.locationRead = true,
    this.branches = const [],
    this.delivering = const [],
    this.zones = const [],
  });

  bool get pinned => latitude != null && longitude != null;

  /// The agent picks the branch: no point on the map chose one
  bool get byHand => branches.isEmpty;

  /// What the agent chooses from: the branches the map found, or every one that delivers
  List<DeliveryAlternative> get offers => byHand ? delivering : branches;

  /// The branch the order goes to unless the agent picks another: the nearest
  /// one taking orders when the map chose (a paused branch is never picked
  /// for them); by hand only a business's single open branch, since any
  /// other choice would be a guess.
  DeliveryAlternative? get suggested {
    if (byHand) return delivering.length == 1 && !delivering.first.paused ? delivering.first : null;
    for (final b in branches) {
      if (!b.paused) return b;
    }
    return null;
  }

  factory StaffDeliveryResolution.fromJson(Map<String, dynamic> json) => StaffDeliveryResolution(
        delivers: json['delivers'] == true,
        latitude: json['latitude'] == null ? null : toNumber(json['latitude']),
        longitude: json['longitude'] == null ? null : toNumber(json['longitude']),
        locationRead: json['locationRead'] != false,
        branches: [
          for (final b in (json['branches'] as List<dynamic>? ?? const <dynamic>[]))
            DeliveryAlternative.fromJson((b as Map).cast<String, dynamic>()),
        ],
        delivering: [
          for (final b in (json['delivering'] as List<dynamic>? ?? const <dynamic>[]))
            DeliveryAlternative(
              branchId: toInt((b as Map)['branchId']),
              distanceMeters: 0,
              fee: toNumber(b['fee']),
              minimumOrder: toNumber(b['minimumOrder']),
              paused: b['paused'] == true,
            ),
        ],
        zones: DeliveryZone.listOf(json['zones']),
      );
}

/// Another branch that delivers to the caller's pin, with what it would ask:
/// the till offers to send the order there
class DeliveryAlternative {
  final int branchId;
  final int distanceMeters;
  final double fee;
  final double minimumOrder;

  /// It paused its orders: it still takes one sent from a till, asked twice
  final bool paused;

  /// That branch's named area the point is in, when it is in one: [fee] and
  /// [minimumOrder] are then that area's
  final int? zoneId;
  final LocalizedText? zoneName;
  final int? etaMinutes;

  /// That area is switched off for a while
  final bool zoneOff;

  const DeliveryAlternative({
    required this.branchId,
    required this.distanceMeters,
    this.fee = 0,
    this.minimumOrder = 0,
    this.paused = false,
    this.zoneId,
    this.zoneName,
    this.etaMinutes,
    this.zoneOff = false,
  });

  factory DeliveryAlternative.fromJson(Map<String, dynamic> json) => DeliveryAlternative(
        branchId: toInt(json['branchId']),
        distanceMeters: toInt(json['distanceMeters']),
        fee: toNumber(json['fee']),
        minimumOrder: toNumber(json['minimumOrder']),
        paused: json['paused'] == true,
        zoneId: json['zoneId'] == null ? null : toInt(json['zoneId']),
        zoneName: DeliveryZone.nameOf(json['zoneName']),
        etaMinutes: json['etaMinutes'] == null ? null : toInt(json['etaMinutes']),
        zoneOff: json['zoneOff'] == true,
      );

  Map<String, dynamic> toJson() => {
        'branchId': branchId,
        'distanceMeters': distanceMeters,
        'fee': fee,
        'minimumOrder': minimumOrder,
        'paused': paused,
        if (zoneId != null) 'zoneId': zoneId,
        if (zoneName != null) 'zoneName': zoneName!.toJson(),
        if (etaMinutes != null) 'etaMinutes': etaMinutes,
        if (zoneOff) 'zoneOff': true,
      };
}

/// A branch's named delivery area, the way people say where they live
/// ("Maadi Degla"): its own fee, the minimum that holds there, about how long
/// it takes, and whether the branch is delivering there right now
class DeliveryZone {
  final int zoneId;
  final int branchId;
  final LocalizedText name;
  final double fee;

  /// What holds there: the area's own minimum, else the branch's
  final double minimumOrder;
  final int? etaMinutes;

  /// False while the owner switched it off for a while
  final bool on;

  /// Its branch paused its customers' orders
  final bool branchPaused;

  /// It has a shape on the map, so a pin can fall in it
  final bool drawn;

  const DeliveryZone({
    required this.zoneId,
    required this.branchId,
    required this.name,
    this.fee = 0,
    this.minimumOrder = 0,
    this.etaMinutes,
    this.on = true,
    this.branchPaused = false,
    this.drawn = false,
  });

  /// A localized name off the wire ({en, ar}, whatever map type carried it); null when there is none
  static LocalizedText? nameOf(Object? value) {
    if (value == null) return null;
    final name = value is Map ? LocalizedText.fromJson(value.cast<String, dynamic>()) : LocalizedText.parse(value);
    return name.isEmpty ? null : name;
  }

  static List<DeliveryZone> listOf(Object? value) => [
        for (final z in (value as List<dynamic>? ?? const <dynamic>[])) DeliveryZone.fromJson((z as Map).cast<String, dynamic>()),
      ];

  factory DeliveryZone.fromJson(Map<String, dynamic> json) => DeliveryZone(
        zoneId: toInt(json['zoneId']),
        branchId: toInt(json['branchId']),
        name: nameOf(json['name']) ?? const LocalizedText(),
        fee: toNumber(json['fee']),
        minimumOrder: toNumber(json['minimumOrder']),
        etaMinutes: json['etaMinutes'] == null ? null : toInt(json['etaMinutes']),
        on: json['on'] != false,
        branchPaused: json['branchPaused'] == true,
        drawn: json['drawn'] == true,
      );
}

/// The area with [zoneId] in [zones]; null when the list no longer has it
DeliveryZone? zoneById(List<DeliveryZone> zones, int zoneId) {
  for (final z in zones) {
    if (z.zoneId == zoneId) return z;
  }
  return null;
}
