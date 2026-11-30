import '../../../core/models/money.dart';
import '../../orders/models/order.dart';
export 'delivery_quote.dart';
export 'known_address.dart';
import 'package:ninja_models/deliveries.dart';
export 'package:ninja_models/deliveries.dart';
export 'package:ninja_models/delivery_line.dart';

/// Where a delivery stands for the till, from the server's stage: nobody has
/// it, a rider has it, the rider is bringing it back, it is back (the order
/// to cancel), its cash is still out, or settled
enum DeliveryLane { waiting, withRider, failed, returned, cashDue, done }

/// The till's lane for a delivery (the data is ninja_models')
extension DeliveryLaneOf on DeliveryOrder {
  /// The server's stage is the one authority; the till only adds "settled"
  DeliveryLane get lane {
    // A courier's collection is never taken in at the till: said, it is the courier company's to pay
    if (delivery.cashHandedInAt != null || paidAt != null || delivery.courierCollected != null) return DeliveryLane.done;
    return switch (delivery.stage) {
      DeliveryStage.waiting => DeliveryLane.waiting,
      DeliveryStage.assigned || DeliveryStage.onTheWay => DeliveryLane.withRider,
      DeliveryStage.failed => DeliveryLane.failed,
      DeliveryStage.returned => DeliveryLane.returned,
      DeliveryStage.delivered => DeliveryLane.cashDue,
    };
  }
}

/// The board's order: waiting first, then with a rider, then coming back and
/// back (both need the till), then cash due; settled ones are not on it
List<DeliveryOrder> boardOrder(Iterable<DeliveryOrder> deliveries) => [
      for (final lane in const [DeliveryLane.waiting, DeliveryLane.withRider, DeliveryLane.failed, DeliveryLane.returned, DeliveryLane.cashDue])
        ...deliveries.where((d) => d.lane == lane),
    ];

/// A rider as the till's picker shows them (`GET /api/orders/riders`):
/// Ordering lists every rider of the branch, [signedIn] false until their
/// app first opens there
class TillRider {
  final String userId;
  final String name;
  final bool onDuty;
  final int out;
  final bool signedIn;

  const TillRider({required this.userId, required this.name, this.onDuty = false, this.out = 0, this.signedIn = true});

  factory TillRider.fromJson(Map<String, dynamic> json) => TillRider(
        userId: (json['userId'] as String? ?? '').trim(),
        name: (json['name'] as String? ?? '').trim(),
        onDuty: json['onDuty'] == true,
        out: toInt(json['out']),
        signedIn: json['signedIn'] != false,
      );
}

/// A courier company the business lists (`GET /api/orders/couriers`): a
/// manual courier, told by phone, its steps marked at the till
class CourierProvider {
  final int id;
  final String name;
  final String? phone;

  /// What it usually charges per delivery; the till may change it for one
  final double? defaultFee;
  final bool isActive;

  /// Its own system is connected: it says who it sends and its fee, and each step comes back by itself
  final bool isConnected;

  const CourierProvider({required this.id, required this.name, this.phone, this.defaultFee, this.isActive = true, this.isConnected = false});

  factory CourierProvider.fromJson(Map<String, dynamic> json) => CourierProvider(
        id: toInt(json['id']),
        name: (json['name'] as String? ?? '').trim(),
        phone: (json['phone'] as String?)?.trim(),
        defaultFee: json['defaultFee'] == null ? null : toNumber(json['defaultFee']),
        isActive: json['isActive'] != false,
        isConnected: json['isConnected'] == true,
      );
}
