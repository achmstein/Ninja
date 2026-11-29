import 'package:flutter/foundation.dart';
import 'package:ninja_app_core/models/branch.dart';
import 'package:ninja_app_core/models/localized_text.dart';

/// The branch's answer for a point (`GET /api/orders/delivery/quote`): whether
/// it delivers now, whether the point is within its radius, how far, its fee
/// and its minimum. A point inside one of the branch's named areas is
/// answered with that area's fee and minimum, its name, about how long a
/// delivery there takes, and whether the branch has stopped going there for now
@immutable
class DeliveryQuote {
  final bool delivers;
  final bool inRange;
  final int? distanceMeters;
  final double fee;
  final double minimumOrder;

  /// The branch's named area the point is in, when it is in one
  final int? zoneId;
  final LocalizedText? zoneName;

  /// About how many minutes the area says a delivery there takes; null when unsaid
  final int? etaMinutes;

  /// The area is switched off for a while: the branch is not delivering there right now
  final bool zoneOff;

  const DeliveryQuote({
    required this.delivers,
    required this.inRange,
    this.distanceMeters,
    this.fee = 0,
    this.minimumOrder = 0,
    this.zoneId,
    this.zoneName,
    this.etaMinutes,
    this.zoneOff = false,
  });

  static double _num(Object? v) => v is num ? v.toDouble() : double.tryParse('$v') ?? 0;

  static int? _int(Object? v) => v is num ? v.toInt() : (v == null ? null : int.tryParse('$v'));

  /// A name with nothing in it is no name
  static LocalizedText? _name(Object? v) {
    final name = v is Map ? LocalizedText.fromJson(v.cast<String, dynamic>()) : null;
    return name == null || name.isEmpty ? null : name;
  }

  factory DeliveryQuote.fromJson(Map<String, dynamic> json) => DeliveryQuote(
        delivers: json['delivers'] as bool? ?? false,
        inRange: json['inRange'] as bool? ?? false,
        distanceMeters: (json['distanceMeters'] as num?)?.toInt(),
        fee: _num(json['fee']),
        minimumOrder: _num(json['minimumOrder']),
        zoneId: _int(json['zoneId']),
        zoneName: _name(json['zoneName']),
        etaMinutes: _int(json['etaMinutes']),
        zoneOff: json['zoneOff'] as bool? ?? false,
      );
}

/// A branch that reaches a point, how far it is, and the named area of its
/// the point is in, when it is in one
@immutable
class DeliveringBranch {
  final int branchId;
  final double meters;
  final int? zoneId;
  final LocalizedText? zoneName;
  final int? etaMinutes;

  /// The branch is not delivering to the point's area right now
  final bool zoneOff;

  const DeliveringBranch({required this.branchId, required this.meters, this.zoneId, this.zoneName, this.etaMinutes, this.zoneOff = false});

  factory DeliveringBranch.fromJson(Map<String, dynamic> json) => DeliveringBranch(
        branchId: DeliveryQuote._int(json['branchId']) ?? 0,
        meters: DeliveryQuote._num(json['distanceMeters']),
        zoneId: DeliveryQuote._int(json['zoneId']),
        zoneName: DeliveryQuote._name(json['zoneName']),
        etaMinutes: DeliveryQuote._int(json['etaMinutes']),
        zoneOff: json['zoneOff'] as bool? ?? false,
      );
}

/// Which of the business's branches deliver to a point
/// (`GET /api/orders/delivery/resolve`): nearest first, none when no branch
/// goes that far (those not delivering to the point's area right now after
/// the others); [delivers] false while the business does not deliver at all
@immutable
class DeliveryResolution {
  final bool delivers;
  final List<DeliveringBranch> branches;

  const DeliveryResolution({required this.delivers, this.branches = const []});

  factory DeliveryResolution.fromJson(Map<String, dynamic> json) => DeliveryResolution(
        delivers: json['delivers'] as bool? ?? false,
        branches: [
          for (final b in (json['branches'] as List?) ?? const []) DeliveringBranch.fromJson((b as Map).cast<String, dynamic>()),
        ],
      );
}

/// The branch that delivers to an address: the nearest of those the server
/// says reach it that the customer can order from (open, taking orders).
/// The address, not the last branch used, decides. A branch that has stopped
/// delivering to the address's area for now is the answer only when no other
/// reaches it (client_web's servingBranch)
({int branchId, double meters})? servingBranch(List<DeliveringBranch> reaching, List<Branch> branches) {
  final open = [
    for (final candidate in reaching)
      if (branches.any((b) => b.id == candidate.branchId && b.isActive && b.isOrderingEnabled)) candidate,
  ];
  final serving = open.where((c) => !c.zoneOff).firstOrNull ?? open.firstOrNull;
  return serving == null ? null : (branchId: serving.branchId, meters: serving.meters);
}
