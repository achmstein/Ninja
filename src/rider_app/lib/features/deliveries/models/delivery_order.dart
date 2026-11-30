import 'package:ninja_models/deliveries.dart';
// A delivery, its stage and its pin are ninja_models', shared with the till
export 'package:ninja_models/deliveries.dart';
export 'package:ninja_models/delivery_line.dart';

/// The rider's day: what is still theirs to do (oldest first: to deliver, or
/// a bag to bring back), and what is done (latest first), with the cash still
/// to hand in at the till.
class RiderDay {
  final List<DeliveryOrder> toGo;
  final List<DeliveryOrder> delivered;

  const RiderDay({this.toGo = const [], this.delivered = const []});

  factory RiderDay.of(Iterable<DeliveryOrder> orders) {
    final toGo = orders.where((o) => !o.isDone).toList()
      ..sort((a, b) => (a.confirmedAt ?? DateTime(0)).compareTo(b.confirmedAt ?? DateTime(0)));
    final delivered = orders.where((o) => o.isDone).toList()
      ..sort((a, b) => (b.delivery.deliveredAt ?? b.delivery.outAt ?? DateTime(0)).compareTo(a.delivery.deliveredAt ?? a.delivery.outAt ?? DateTime(0)));
    return RiderDay(toGo: toGo, delivered: delivered);
  }

  /// Cash collected at doors and not yet handed in
  double get cashInHand => delivered.where((o) => o.cashInHand).fold(0, (sum, o) => sum + o.total);

  /// A delivery is on the road: an update must not interrupt the rider
  bool get anyOut => toGo.any((o) => o.isOut);

  bool get isEmpty => toGo.isEmpty && delivered.isEmpty;
}
