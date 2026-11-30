import 'package:freezed_annotation/freezed_annotation.dart';
import 'delivery_line.dart';
import 'localized_text.dart';

part 'deliveries.freezed.dart';

/// Where a delivery has got to, as the server says it
enum DeliveryStage {
  waiting('Waiting'),
  assigned('Assigned'),
  onTheWay('OnTheWay'),
  delivered('Delivered'),

  /// The rider could not hand it over (nobody at the door, refused): the bag goes back to the branch
  failed('Failed'),

  /// The bag is back at the branch; nothing left for the rider
  returned('Returned');

  /// The server's spelling
  final String wire;

  const DeliveryStage(this.wire);

  /// Still on its way to the customer
  bool get isLive => this == waiting || this == assigned || this == onTheWay;

  /// The server's spelling of a stage; anything unknown is one still waiting
  static DeliveryStage parse(Object? value) =>
      DeliveryStage.values.where((s) => s.wire == value).firstOrNull ?? DeliveryStage.waiting;
}

/// Where a delivery's pin came from, as Ordering says it: the customer's own GPS in the app, a
/// location the caller shared through a link the till sent, where a rider handed an earlier delivery
/// over at that door, a search on the map at the till (near, not the door), or no pin at all
enum PinSource {
  customer('Customer'),
  shared('Shared'),
  rider('Rider'),
  search('Search'),
  none('None');

  /// Ordering's spelling
  final String wire;

  const PinSource(this.wire);

  /// Anything unknown or missing is none
  static PinSource parse(Object? value) =>
      PinSource.values.where((s) => s.wire == value).firstOrNull ?? PinSource.none;

  /// What is said of a place: no pin is none, whatever the source; a pin with no source said (an
  /// older delivery) is the customer's own, as Ordering reads those
  static PinSource of(PinSource source, {required bool hasPin}) =>
      !hasPin ? none : (source == none ? customer : source);

  /// The pin is the door itself: the customer's, shared by them, or a rider's from before
  bool get exact => this == customer || this == shared || this == rider;
}

double _num(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;
double? _maybe(Object? v) => v == null ? null : _num(v);

/// Kept in UTC, the server's own; each screen draws it in local time
DateTime? _time(Object? value) => value is String ? DateTime.tryParse(value)?.toUtc() : null;

String? _text(Object? value) {
  final text = value is String ? value.trim() : null;
  return text == null || text.isEmpty ? null : text;
}

LocalizedText? _name(Object? value) {
  if (value == null) return null;
  final name = value is Map ? LocalizedText.fromJson(value.cast<String, dynamic>()) : LocalizedText.parse(value);
  return name.isEmpty ? null : name;
}

/// The business's own delivery of an order: where it goes, the number to call at the door, the fee,
/// who has it and where it has got to. The customer's answers carry only some of it.
@Freezed(fromJson: false, toJson: false)
abstract class OrderDelivery with _$OrderDelivery {
  const OrderDelivery._();

  const factory OrderDelivery({
    /// The pin; null for an address the till took over the phone without one, which the rider finds
    /// by its words
    double? latitude,
    double? longitude,
    @Default('') String address,
    String? building,
    String? floor,
    String? apartment,
    String? directions,
    @Default('') String phone,
    @Default(0) double fee,
    /// Straight-line from the branch; null without a pin
    int? distanceMeters,
    @Default(DeliveryStage.waiting) DeliveryStage stage,
    String? riderUserId,
    String? riderName,
    DateTime? outAt,
    DateTime? deliveredAt,
    /// Why the rider could not hand it over (a code: NoAnswer, Refused, WrongAddress, Other)
    String? failureReason,
    /// The till took the rider's cash, which settled the bill
    DateTime? cashHandedInAt,
    /// What the till counted in from the rider for it
    double? cashCollected,
    /// The courier company that has it instead of a rider; null while a rider has it, or nobody
    int? courierProviderId,
    String? courierProvider,
    /// Who the company sent, when it said
    String? courierName,
    String? courierPhone,
    /// What the company charges the business for it
    double? courierFee,
    /// What the courier collected, once said: the company owes it, nothing is taken in at the till
    double? courierCollected,
    /// A connected company's id for the job: set, its own system has it and says who it sends
    String? courierJobId,
    /// Where the company lets the courier be followed, when it gave one
    String? courierTrackingUrl,
    /// The branch's named area it was priced by ("Maadi Degla"), as it was called when the order was placed
    LocalizedText? zoneName,
    /// About how many minutes that area takes, when the owner said
    int? etaMinutes,
    /// Where the pin came from
    @Default(PinSource.none) PinSource pinSource,
    /// The customer said they are coming down to meet the rider
    @Default(false) bool customerComing,
  }) = _OrderDelivery;

  static OrderDelivery? parse(Object? json) {
    if (json is! Map) return null;
    final d = json.cast<String, dynamic>();
    return OrderDelivery(
      latitude: _maybe(d['latitude']),
      longitude: _maybe(d['longitude']),
      address: _text(d['address']) ?? '',
      building: _text(d['building']),
      floor: _text(d['floor']),
      apartment: _text(d['apartment']),
      directions: _text(d['directions']),
      phone: _text(d['phone']) ?? '',
      fee: _num(d['fee']),
      distanceMeters: _maybe(d['distanceMeters'])?.round(),
      stage: DeliveryStage.parse(d['stage']),
      riderUserId: _text(d['riderUserId']),
      riderName: _text(d['riderName']),
      outAt: _time(d['outAt']),
      deliveredAt: _time(d['deliveredAt']),
      failureReason: _text(d['failureReason']),
      cashHandedInAt: _time(d['cashHandedInAt']),
      cashCollected: _maybe(d['cashCollected']),
      courierProviderId: _maybe(d['courierProviderId'])?.round(),
      courierProvider: _text(d['courierProvider']),
      courierName: _text(d['courierName']),
      courierPhone: _text(d['courierPhone']),
      courierFee: _maybe(d['courierFee']),
      courierCollected: _maybe(d['courierCollected']),
      courierJobId: _text(d['courierJobId']),
      courierTrackingUrl: _text(d['courierTrackingUrl']),
      zoneName: _name(d['zoneName']),
      etaMinutes: _maybe(d['etaMinutes'])?.round(),
      pinSource: PinSource.parse(d['pinSource']),
      customerComing: d['customerComing'] == true,
    );
  }

  /// A courier company has it, not one of the branch's riders
  bool get hasCourier => courierProviderId != null;

  /// Who has it: the rider, or the courier company and who it sent
  String? get holderName => riderName ?? (courierProvider == null ? null : [courierProvider, ?courierName].join(' · '));

  /// Whether the customer pinned the door, or only said where it is
  bool get hasPin => latitude != null && longitude != null;

  /// How good the pin is: the door itself, near it, or none
  PinSource get pinQuality => PinSource.of(pinSource, hasPin: hasPin);

  /// The customer's number to dial: only what a dialler reads (digits, a leading +)
  Uri get phoneUri => Uri(scheme: 'tel', path: phone.replaceAll(RegExp(r'[^0-9+]'), ''));

  /// Google Maps' way to the door from wherever the rider is: to the pin, or to the address as the
  /// caller said it, for Maps to find
  Uri get directionsUri => Uri.parse(
      'https://www.google.com/maps/dir/?api=1&destination=${hasPin ? '$latitude,$longitude' : Uri.encodeQueryComponent(address)}');

  /// The door under the street: "Bldg 12, Floor 3, Apt 7"; null when the address has none.
  /// [separator] is the language's list comma (", " or "، "), from the app's strings.
  String? addressDetails({required String building, required String floor, required String apartment, required String separator}) {
    final parts = [
      if ((this.building ?? '').isNotEmpty) '$building ${this.building}',
      if ((this.floor ?? '').isNotEmpty) '$floor ${this.floor}',
      if ((this.apartment ?? '').isNotEmpty) '$apartment ${this.apartment}',
    ];
    return parts.isEmpty ? null : parts.join(separator);
  }

  /// The address on one line, the street first: "Tahrir St · Bldg 12, Floor 3, Apt 7"
  String line({required String building, required String floor, required String apartment, required String separator}) {
    final details = addressDetails(building: building, floor: floor, apartment: apartment, separator: separator);
    return details == null ? address : '$address · $details';
  }
}

/// A delivery as the till's board and the rider's list read it (`GET /api/orders/deliveries`, the
/// rider's own): the order, what to collect at the door, what is in the bag, and the delivery itself
@Freezed(fromJson: false, toJson: false)
abstract class DeliveryOrder with _$DeliveryOrder {
  const DeliveryOrder._();

  const factory DeliveryOrder({
    /// The order's id, which is also the number the till and the customer see
    required int orderNumber,
    /// The branch it leaves from: where the bag is collected (null from a server that does not say)
    int? branchId,
    /// Whether a kitchen screen will say when it is ready: false when all of it went to kitchen
    /// printers (nobody marks those ready), null when the server cannot tell and the business's
    /// having screens at all decides
    bool? kitchenMarksReady,
    DateTime? date,
    DateTime? confirmedAt,
    /// The kitchen finished it: it can leave
    DateTime? readyAt,
    DateTime? paidAt,
    String? customerName,
    String? customerNote,
    /// The cashier who took the phone order, by name
    String? takenByName,
    /// The branch whose till took it and sent it here; null when it was taken here
    int? takenAtBranchId,
    /// Cash to collect at the door, the delivery fee in
    required double total,
    /// What the server says is collected at the door; the total when it does not say
    double? toCollectSaid,
    @Default([]) List<DeliveryLine> items,
    @Default(OrderDelivery()) OrderDelivery delivery,
  }) = _DeliveryOrder;

  factory DeliveryOrder.fromJson(Map<String, dynamic> json) => DeliveryOrder(
        orderNumber: _num(json['orderNumber']).round(),
        branchId: _maybe(json['branchId'])?.round(),
        kitchenMarksReady: json['kitchenMarksReady'] is bool ? json['kitchenMarksReady'] as bool : null,
        date: _time(json['date']),
        confirmedAt: _time(json['confirmedAt']),
        readyAt: _time(json['readyAt']),
        paidAt: _time(json['paidAt']),
        customerName: _text(json['customerName']),
        customerNote: _text(json['customerNote']),
        takenByName: _text(json['takenByName']),
        takenAtBranchId: _maybe(json['takenAtBranchId'])?.round(),
        total: _num(json['total']),
        toCollectSaid: _maybe(json['toCollect']),
        items: [
          for (final line in (json['items'] as List<dynamic>? ?? const <dynamic>[]))
            DeliveryLine.fromJson((line as Map).cast<String, dynamic>()),
        ],
        delivery: OrderDelivery.parse(json['delivery']) ?? const OrderDelivery(),
      );

  /// What is collected at the door: the total, or nothing when paid online ahead
  double get toCollect => toCollectSaid ?? total;

  DeliveryStage get stage => delivery.stage;
  bool get isOut => stage == DeliveryStage.onTheWay;
  bool get isDelivered => stage == DeliveryStage.delivered;
  bool get isFailed => stage == DeliveryStage.failed;

  /// Nothing left for the rider: handed over, or the bag is back at the branch
  bool get isDone => stage == DeliveryStage.delivered || stage == DeliveryStage.returned;

  /// Delivered, and its cash still in the rider's pocket
  bool get cashInHand => isDelivered && delivery.cashHandedInAt == null;

  /// On the way, and the customer is on their way down: wait at the door
  bool get meetAtDoor => isOut && delivery.customerComing;

  /// Taken at another branch's till and sent here
  bool get sentFromAnotherBranch => takenAtBranchId != null;

  /// When the board started counting: confirmed, else placed; null when the server said neither
  DateTime? get since => confirmedAt ?? date;
}
