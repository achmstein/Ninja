import 'deliveries.dart';
import 'localized_text.dart';
import 'places.dart';

/// An order's status, as Ordering's OrderStatus (the server sends its name, "Submitted")
enum OrderStatus {
  awaitingValidation(1, 'AwaitingValidation'),
  submitted(2, 'Submitted'),
  confirmed(3, 'Confirmed'),
  cancelled(4, 'Cancelled'),

  /// Paid ahead online: priced, and waiting for its payment before the till sees it
  awaitingPayment(5, 'AwaitingPayment');

  final int value;
  final String label;

  const OrderStatus(this.value, this.label);

  static OrderStatus fromValue(int value) => OrderStatus.values.firstWhere(
        (e) => e.value == value,
        orElse: () => OrderStatus.submitted,
      );

  /// From the server's name ("Submitted")
  static OrderStatus fromString(String status) => OrderStatus.values.firstWhere(
        (e) => e.label.toLowerCase() == status.toLowerCase(),
        orElse: () => OrderStatus.submitted,
      );

  /// As the server sends it: its name, or its number
  static OrderStatus parse(Object? value) => value is int ? fromValue(value) : fromString('$value');
}

/// The customer's rating of an order
class OrderRating {
  final int ratingValue;
  final String? comment;
  final DateTime createdAt;

  OrderRating({required this.ratingValue, this.comment, required this.createdAt});

  factory OrderRating.fromJson(Map<String, dynamic> json) => OrderRating(
        ratingValue: (json['ratingValue'] ?? json['RatingValue']) as int,
        comment: (json['comment'] ?? json['Comment']) as String?,
        createdAt: DateTime.parse((json['createdAt'] ?? json['CreatedAt']) as String),
      );

  Map<String, dynamic> toJson() => {
        'ratingValue': ratingValue,
        'comment': comment,
        'createdAt': createdAt.toIso8601String(),
      };
}

/// One line of an order
class OrderItem {
  final int? productId;
  final LocalizedText productName;
  final double unitPrice;
  final int units;
  final String? pictureUrl;
  final LocalizedText? customizationsDescription;
  final String? specialInstructions;

  OrderItem({
    this.productId,
    required this.productName,
    required this.unitPrice,
    required this.units,
    this.pictureUrl,
    this.customizationsDescription,
    this.specialInstructions,
  });

  double get totalPrice => unitPrice * units;

  factory OrderItem.fromJson(Map<String, dynamic> json) => OrderItem(
        productId: (json['productId'] ?? json['ProductId']) as int?,
        productName: LocalizedText.parse(json['productName'] ?? json['ProductName']),
        unitPrice: ((json['unitPrice'] ?? json['UnitPrice']) as num).toDouble(),
        units: (json['units'] ?? json['Units']) as int,
        pictureUrl: (json['pictureUrl'] ?? json['PictureUrl']) as String?,
        customizationsDescription:
            LocalizedText.parseNullable(json['customizationsDescription'] ?? json['CustomizationsDescription']),
        specialInstructions: (json['specialInstructions'] ?? json['SpecialInstructions']) as String?,
      );
}

/// How a delivery platform's order leaves the business
enum PlatformExpedition {
  /// The platform's rider collects it at the counter
  platformDelivery,

  /// The business's own rider takes it to the address
  vendorDelivery,

  /// The customer collects it
  pickup;

  static PlatformExpedition parse(String? value) => switch (value) {
        'VendorDelivery' => PlatformExpedition.vendorDelivery,
        'Pickup' => PlatformExpedition.pickup,
        _ => PlatformExpedition.platformDelivery,
      };
}

/// What a delivery platform (Talabat) said about its order, as the counter reads it: the code the
/// rider asks for, how it leaves, and (only when the business's own rider takes it) where to
class PlatformOrder {
  /// "Talabat"
  final String name;
  final String code;
  final String? shortCode;
  final PlatformExpedition expedition;
  final DateTime? riderPickupAt;
  final DateTime? dueAt;
  final String? deliveryAddress;
  final bool paidOnline;
  final double? collectFromCustomer;

  /// The platform cancelled it
  final DateTime? cancelledAt;

  const PlatformOrder({
    required this.name,
    required this.code,
    this.shortCode,
    required this.expedition,
    this.riderPickupAt,
    this.dueAt,
    this.deliveryAddress,
    this.paidOnline = false,
    this.collectFromCustomer,
    this.cancelledAt,
  });

  /// The code the rider asks for at the counter
  String get displayCode => shortCode ?? code;

  static DateTime? _time(Object? value) => value is String ? DateTime.tryParse(value)?.toLocal() : null;

  static PlatformOrder? parse(Object? json) {
    if (json is! Map<String, dynamic>) return null;
    final collect = json['collectFromCustomer'];
    return PlatformOrder(
      name: (json['name'] as String?) ?? '',
      code: (json['code'] as String?) ?? '',
      shortCode: json['shortCode'] as String?,
      expedition: PlatformExpedition.parse(json['expedition'] as String?),
      riderPickupAt: _time(json['riderPickupAt']),
      dueAt: _time(json['dueAt']),
      deliveryAddress: json['deliveryAddress'] as String?,
      paidOnline: json['paidOnline'] == true,
      collectFromCustomer: collect is num ? collect.toDouble() : double.tryParse('${collect ?? ''}'),
      cancelledAt: _time(json['cancelledAt']),
    );
  }
}

DateTime? _date(Object? value) => value is String ? DateTime.parse(value) : null;

/// An order, as the till's queue and the customer's list read it. Each carries only some of it:
/// the till the customer and the guest's history, the customer the receipt and the payment ahead.
class Order {
  final int id;
  final String? userId;
  final String? userName;
  final DateTime date;
  final OrderStatus status;
  final String? description;
  final String? customerNote;
  final double total;
  final int pointsToRedeem;
  final double loyaltyDiscount;

  /// The promo code redeemed on this order, and what it took off (already inside [total]); null
  /// and zero when none applied
  final String? promoCode;
  final double promoDiscount;
  final List<OrderItem> items;

  /// The rating given, when the summary carries one
  final int? ratingValue;
  final OrderRating? rating;

  /// The stay whose bill the order joins, when a clock is running for the customer
  final int? sessionId;

  /// The Spaces place the order is for; a counter order has none
  final int? placeId;
  final PlaceKind? placeKind;
  final LocalizedText? placeName;
  final String? guestName;
  final String? guestPhone;
  final String? source;

  /// On the pending queue, for a guest order: how many of this device's orders the till has
  /// confirmed at this branch before. Zero is a first-timer; null is an account holder.
  final int? guestOrdersBefore;

  /// A delivery platform's details; null on every other order
  final PlatformOrder? platform;

  /// The business's own delivery; null on every order eaten in or collected
  final OrderDelivery? delivery;

  /// Whether the food was made, as far as Ordering can tell (the kitchen marked it ready, or it
  /// left with a rider): what the till's "waste it or back to stock?" starts from
  final bool wasPrepared;

  /// The till's receipt, projected by Ordering: null while the bill is open
  final DateTime? paidAt;
  final int? receiptNumber;

  /// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
  final String? paidWith;
  final double refundedAmount;

  /// The open bill was voided; it will never be paid
  final DateTime? voidedAt;

  /// The Sales ticket the order landed on: what the receipt opens
  final int? ticketId;

  /// Paid ahead online, rather than at the door or the counter
  final bool paysOnline;

  /// When its payment ahead came in; null while it waits for it
  final DateTime? paidOnlineAt;

  /// By when it must be paid ahead, while it waits
  final DateTime? paymentDueBy;

  Order({
    required this.id,
    this.userId,
    this.userName,
    required this.date,
    required this.status,
    this.description,
    this.customerNote,
    required this.total,
    this.pointsToRedeem = 0,
    this.loyaltyDiscount = 0,
    this.promoCode,
    this.promoDiscount = 0,
    this.items = const [],
    this.ratingValue,
    this.rating,
    this.sessionId,
    this.placeId,
    this.placeKind,
    this.placeName,
    this.guestName,
    this.guestPhone,
    this.source,
    this.guestOrdersBefore,
    this.platform,
    this.delivery,
    this.wasPrepared = false,
    this.paidAt,
    this.receiptNumber,
    this.paidWith,
    this.refundedAmount = 0,
    this.voidedAt,
    this.ticketId,
    this.paysOnline = false,
    this.paidOnlineAt,
    this.paymentDueBy,
  });

  bool get isPaid => paidAt != null;

  /// Paid ahead and the money in (held or taken): nothing to pay at the door
  bool get paidAhead => paysOnline && paidOnlineAt != null;

  /// Can be rated: confirmed and not rated yet
  bool get canBeRated => status == OrderStatus.confirmed && rating == null;

  bool get hasRating => rating != null;

  factory Order.fromJson(Map<String, dynamic> json) {
    Object? read(String key) => json[key] ?? json['${key[0].toUpperCase()}${key.substring(1)}'];
    final kind = read('placeKind');
    final rating = read('rating');
    return Order(
      id: (read('orderNumber') ?? json['orderId'] ?? json['id']) as int,
      userId: read('userId') as String?,
      userName: (read('userName') ?? read('userDisplayName')) as String?,
      date: DateTime.parse(read('date') as String),
      status: OrderStatus.parse(read('status')),
      description: read('description') as String?,
      customerNote: read('customerNote') as String?,
      total: (read('total') as num).toDouble(),
      pointsToRedeem: (read('pointsToRedeem') as num?)?.toInt() ?? 0,
      loyaltyDiscount: (read('loyaltyDiscount') as num?)?.toDouble() ?? 0,
      promoCode: read('promoCode') as String?,
      promoDiscount: (read('promoDiscount') as num?)?.toDouble() ?? 0,
      items: (read('orderItems') as List<dynamic>?)
              ?.map((e) => OrderItem.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      ratingValue: (read('ratingValue') as num?)?.toInt(),
      rating: rating != null ? OrderRating.fromJson(rating as Map<String, dynamic>) : null,
      sessionId: read('sessionId') as int?,
      placeId: read('placeId') as int?,
      placeKind: kind is int ? PlaceKind.fromValue(kind) : PlaceKind.fromWireName(kind as String?),
      placeName: LocalizedText.parseNullable(read('placeName')),
      guestName: read('guestName') as String?,
      guestPhone: read('guestPhone') as String?,
      source: read('source') as String?,
      guestOrdersBefore: read('guestOrdersBefore') as int?,
      platform: PlatformOrder.parse(read('platform')),
      delivery: OrderDelivery.parse(read('delivery')),
      wasPrepared: read('wasPrepared') == true,
      paidAt: _date(json['paidAt']),
      receiptNumber: (json['receiptNumber'] as num?)?.toInt(),
      paidWith: json['paidWith'] as String?,
      refundedAmount: (json['refundedAmount'] as num?)?.toDouble() ?? 0,
      voidedAt: _date(json['voidedAt']),
      ticketId: (json['ticketId'] as num?)?.toInt(),
      paysOnline: json['paysOnline'] as bool? ?? false,
      paidOnlineAt: _date(json['paidOnlineAt']),
      paymentDueBy: _date(json['paymentDueBy']),
    );
  }
}
