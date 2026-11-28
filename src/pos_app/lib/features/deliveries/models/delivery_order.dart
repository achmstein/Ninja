import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import '../../orders/models/order.dart';
export 'delivery_quote.dart';
export 'known_address.dart';

/// Where a delivery stands for the till, from the server's stage: nobody has
/// it, a rider has it, the rider is bringing it back, it is back (the order
/// to cancel), its cash is still out, or settled
enum DeliveryLane { waiting, withRider, failed, returned, cashDue, done }

/// One line of the bag, as the till reads it back to the rider
class DeliveryLine {
  final LocalizedText name;
  final int units;
  final LocalizedText? options;

  const DeliveryLine({required this.name, required this.units, this.options});

  factory DeliveryLine.fromJson(Map<String, dynamic> json) => DeliveryLine(
        name: LocalizedText.parse(json['productName']),
        units: toInt(json['units']),
        options: LocalizedText.parseNullable(json['customizationsDescription']),
      );
}

/// A delivery on the till's board (`GET /api/orders/deliveries`): the
/// order, what to collect at the door, and where it goes
class DeliveryOrder {
  /// The order's id, which is also the number the till and the customer see
  final int orderNumber;
  final DateTime? date;
  final DateTime? confirmedAt;
  final DateTime? readyAt;
  final DateTime? paidAt;
  final String? customerName;
  final String? customerNote;

  /// The cashier who took the phone order, by name
  final String? takenByName;

  /// The branch whose till took it and sent it here; null when it was taken here
  final int? takenAtBranchId;

  /// Cash to collect at the door, the delivery fee in
  final double total;

  /// What is collected at the door: the total, or nothing when paid online ahead
  final double toCollect;
  final List<DeliveryLine> items;
  final OrderDelivery delivery;

  const DeliveryOrder({
    required this.orderNumber,
    this.date,
    this.confirmedAt,
    this.readyAt,
    this.paidAt,
    this.customerName,
    this.customerNote,
    this.takenByName,
    this.takenAtBranchId,
    required this.total,
    double? toCollect,
    this.items = const [],
    required this.delivery,
  }) : toCollect = toCollect ?? total;

  /// Kept in UTC, the server's own; drawn in the till's local time
  static DateTime? _time(Object? value) => value is String ? DateTime.tryParse(value)?.toUtc() : null;

  static String? _text(Object? value) {
    final text = value is String ? value.trim() : null;
    return text == null || text.isEmpty ? null : text;
  }

  factory DeliveryOrder.fromJson(Map<String, dynamic> json) => DeliveryOrder(
        orderNumber: toInt(json['orderNumber']),
        date: _time(json['date']),
        confirmedAt: _time(json['confirmedAt']),
        readyAt: _time(json['readyAt']),
        paidAt: _time(json['paidAt']),
        customerName: _text(json['customerName']),
        customerNote: _text(json['customerNote']),
        takenByName: _text(json['takenByName']),
        takenAtBranchId: json['takenAtBranchId'] == null ? null : toInt(json['takenAtBranchId']),
        total: toNumber(json['total']),
        toCollect: json['toCollect'] == null ? null : toNumber(json['toCollect']),
        items: [
          for (final line in (json['items'] as List<dynamic>? ?? const <dynamic>[]))
            DeliveryLine.fromJson((line as Map).cast<String, dynamic>()),
        ],
        delivery: OrderDelivery.parse((json['delivery'] as Map?)?.cast<String, dynamic>()) ??
            const OrderDelivery(address: '', phone: ''),
      );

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

  bool get isOut => delivery.stage == DeliveryStage.onTheWay;

  /// Taken at another branch's till and sent here
  bool get sentFromAnotherBranch => takenAtBranchId != null;

  /// When the board started counting: confirmed, else placed; null when the server said neither
  DateTime? get since => confirmedAt ?? date;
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
