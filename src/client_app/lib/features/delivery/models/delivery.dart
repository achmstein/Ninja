import 'package:flutter/foundation.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'delivery_address.dart';

/// The customer's delivery choice, kept on the phone: whether they want it
/// brought (rather than collect it) and where to. It belongs to whoever
/// chose it: another account signing in on the same phone starts clean.
@immutable
class DeliveryChoice {
  final bool wanted;
  final DeliveryAddress? address;
  final String? owner;

  const DeliveryChoice({this.wanted = true, this.address, this.owner});
}

/// The web's own key, so a phone moving between the two keeps nothing it should not
const choiceKey = 'ninja-delivery';

/// What stands in the way of a delivery, in the order the customer meets it
enum DeliveryProblem { address, checking, quoteFailed, range, areaOff, minimum }

/// What stands in the way: no address, the branch still answering (or not
/// answering at all), too far, an area the branch has stopped delivering to
/// for a while, too little. Pure, so it is tested apart from the providers
/// (client_web's deliveryProblem)
DeliveryProblem? deliveryProblem({
  required bool active,
  required bool hasAddress,
  required bool quoted,
  required bool quoteFailed,
  required bool inRange,
  bool zoneOff = false,
  required double short,
}) {
  if (!active) return null;
  if (!hasAddress) return DeliveryProblem.address;
  if (quoteFailed) return DeliveryProblem.quoteFailed;
  if (!quoted) return DeliveryProblem.checking;
  if (!inRange) return DeliveryProblem.range;
  if (zoneOff) return DeliveryProblem.areaOff;
  return short > 0 ? DeliveryProblem.minimum : null;
}

/// Where the order is going when it is brought: what the tray shows and the
/// order sends. Offered where the business and the branch deliver and the
/// customer is not ordering to a table or a room; the address is then quoted
/// by the branch, and the order can go once it is in range and the items
/// reach the minimum (client_web's useDelivery)
@immutable
class DeliveryState {
  /// The branch delivers and the order is not for a place in it
  final bool offered;

  /// Offered and chosen: the order is to be brought
  final bool active;
  final DeliveryAddress? address;

  /// What the branch adds for bringing it; 0 until quoted
  final double fee;
  final double minimum;

  /// How much more the items must come to; 0 when enough
  final double short;
  final bool quoted;
  final bool inRange;

  /// The branch's named area the address is in, when it is in one
  final LocalizedText? zoneName;

  /// About how many minutes the area says a delivery there takes; null when unsaid
  final int? etaMinutes;

  /// The branch the address belongs to, when that is not the one the order
  /// is at: the order moves there ([moveTo]), or, while the customer is at
  /// this one, is offered the move
  final ({int branchId, double meters})? servedBy;

  /// Some branch reaches the address; false when none goes that far
  final bool reached;

  /// The branch the order is to move to now, for the address: [servedBy],
  /// unless the customer is at this branch (a bill, a hold, a clock)
  final int? moveTo;
  final DeliveryProblem? problem;

  const DeliveryState({
    this.offered = false,
    this.active = false,
    this.address,
    this.fee = 0,
    this.minimum = 0,
    this.short = 0,
    this.quoted = false,
    this.inRange = false,
    this.zoneName,
    this.etaMinutes,
    this.servedBy,
    this.reached = true,
    this.moveTo,
    this.problem,
  });

  /// Active, addressed, in range and enough: nothing stands in the way
  bool get ready => active && problem == null;
}
