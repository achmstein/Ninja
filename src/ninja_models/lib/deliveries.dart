import 'delivery_line.dart';
import 'localized_text.dart';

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
class OrderDelivery {
  /// The pin; null for an address the till took over the phone without one, which the rider finds
  /// by its words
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

  /// The branch's named area it was priced by ("Maadi Degla"), as it was called when the order was placed
  final LocalizedText? zoneName;

  /// About how many minutes that area takes, when the owner said
  final int? etaMinutes;

  /// Where the pin came from
  final PinSource pinSource;

  /// The customer said they are coming down to meet the rider
  final bool customerComing;

  const OrderDelivery({
    this.latitude,
    this.longitude,
    this.address = '',
    this.building,
    this.floor,
    this.apartment,
    this.directions,
    this.phone = '',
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
    this.customerComing = false,
  });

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
class DeliveryOrder {
  /// The order's id, which is also the number the till and the customer see
  final int orderNumber;

  /// The branch it leaves from: where the bag is collected (null from a server that does not say)
  final int? branchId;

  /// Whether a kitchen screen will say when it is ready: false when all of it went to kitchen
  /// printers (nobody marks those ready), null when the server cannot tell and the business's
  /// having screens at all decides
  final bool? kitchenMarksReady;
  final DateTime? date;
  final DateTime? confirmedAt;

  /// The kitchen finished it: it can leave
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
    this.branchId,
    this.kitchenMarksReady,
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
    this.delivery = const OrderDelivery(),
  }) : toCollect = toCollect ?? total;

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
        toCollect: _maybe(json['toCollect']),
        items: [
          for (final line in (json['items'] as List<dynamic>? ?? const <dynamic>[]))
            DeliveryLine.fromJson((line as Map).cast<String, dynamic>()),
        ],
        delivery: OrderDelivery.parse(json['delivery']) ?? const OrderDelivery(),
      );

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
