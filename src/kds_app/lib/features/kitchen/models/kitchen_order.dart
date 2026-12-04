import 'package:ninja_app_core/models/localized_text.dart';

/// One line of an order, as the kitchen needs it: what and how many, plus
/// the customizations and instructions that change how it is made. No money.
class KitchenOrderItem {
  /// The menu item, for its recipe; null on a cancellation slip and on servers from before recipes
  final int? productId;

  /// The choices made, as the recipe resolves them
  final List<int> optionIds;

  final LocalizedText productName;
  final int units;
  final LocalizedText? customizationsDescription;
  final String? specialInstructions;

  /// How many of [units] the till cancelled after the kitchen had it; 0 when none
  final int cancelledUnits;

  /// Why, as the till gave it
  final String? cancelReason;

  const KitchenOrderItem({
    this.productId,
    this.optionIds = const [],
    required this.productName,
    required this.units,
    this.customizationsDescription,
    this.specialInstructions,
    this.cancelledUnits = 0,
    this.cancelReason,
  });

  /// What is still to make: what was rung up less what was cancelled
  int get unitsToMake => units > cancelledUnits ? units - cancelledUnits : 0;

  /// None of it is left to make
  bool get isCancelled => cancelledUnits > 0 && unitsToMake == 0;

  /// Some of it was cancelled, some is still to make
  bool get isPartlyCancelled => cancelledUnits > 0 && unitsToMake > 0;

  factory KitchenOrderItem.fromJson(Map<String, dynamic> json) => KitchenOrderItem(
    productId: json['productId'] == null ? null : readInt(json['productId']),
    optionIds: [for (final id in (json['optionIds'] as List<dynamic>? ?? const [])) readInt(id)],
    productName: LocalizedText.parse(json['productName']),
    units: readInt(json['units']),
    customizationsDescription: LocalizedText.parseNullable(json['customizationsDescription']),
    specialInstructions: _text(json['specialInstructions']),
    cancelledUnits: readInt(json['cancelledUnits']),
    cancelReason: _text(json['cancelReason']),
  );
}

/// One station's share of an order, as the pass shows it: done once its
/// screen says so; a part that only prints is never marked.
class KitchenOrderPart {
  final int stationId;
  final LocalizedText stationName;
  final bool showsOnScreen;
  final DateTime? readyAt;

  const KitchenOrderPart({required this.stationId, required this.stationName, this.showsOnScreen = true, this.readyAt});

  bool get isReady => readyAt != null;

  factory KitchenOrderPart.fromJson(Map<String, dynamic> json) => KitchenOrderPart(
    stationId: readInt(json['stationId']),
    stationName: LocalizedText.parse(json['stationName']),
    showsOnScreen: json['showsOnScreen'] != false,
    readyAt: readUtc(json['readyAt']),
  );
}

/// What a delivery platform (Talabat) said about its order, as the kitchen
/// needs it: the code to match the bag to the rider, how it leaves, and when
/// the platform's rider comes. Nothing about money.
class KitchenPlatform {
  /// "Talabat"
  final String name;
  final String code;

  /// "PlatformDelivery", "VendorDelivery" or "Pickup"
  final String expedition;
  final DateTime? riderPickupAt;

  /// The platform cancelled it after the kitchen had it
  final DateTime? cancelledAt;

  const KitchenPlatform({
    required this.name,
    required this.code,
    this.expedition = 'PlatformDelivery',
    this.riderPickupAt,
    this.cancelledAt,
  });

  static KitchenPlatform? parse(Object? json) {
    if (json is! Map<String, dynamic>) return null;
    return KitchenPlatform(
      name: _text(json['name']) ?? '',
      // The short code the rider asks for, when the platform sends one
      code: _text(json['shortCode']) ?? _text(json['code']) ?? '',
      expedition: _text(json['expedition']) ?? 'PlatformDelivery',
      riderPickupAt: readUtc(json['riderPickupAt']),
      cancelledAt: readUtc(json['cancelledAt']),
    );
  }
}

/// An order in the kitchen: `GET /api/orders/kitchen` returns the confirmed
/// orders of the last day, oldest first. `readyAt` is the kitchen state —
/// null while it is on the board, set once it is done. On a station's
/// screen it is that station's part; on the pass, the whole order.
class KitchenOrder {
  final int orderNumber;
  final DateTime date;
  final DateTime? confirmedAt;
  final DateTime? readyAt;

  /// When its bill was voided at the till, after the kitchen had it: there
  /// is nothing left to make. The card stays, saying so, until it is cleared
  final DateTime? cancelledAt;

  /// Who placed it: Customer, Guest or Pos
  final String source;

  /// The place it was ordered from; kind 'Room', 'Table' or 'Station'
  final String? placeKind;
  final LocalizedText? placeName;
  final String? customerName;
  final String? customerNote;
  final List<KitchenOrderItem> items;

  /// The stations the order is split between; empty on orders from before stations
  final List<KitchenOrderPart> parts;

  /// A delivery platform's details; null on every other order
  final KitchenPlatform? platform;

  const KitchenOrder({
    required this.orderNumber,
    required this.date,
    this.confirmedAt,
    this.readyAt,
    this.cancelledAt,
    this.source = 'Customer',
    this.placeKind,
    this.placeName,
    this.customerName,
    this.customerNote,
    this.items = const [],
    this.parts = const [],
    this.platform,
  });

  /// The clock runs from confirmation — the moment the order reached the kitchen
  DateTime get since => confirmedAt ?? date;
  bool get isPos => source == 'Pos';
  bool get isReady => readyAt != null;

  /// Every item on it (on a station's screen, the station's part) was
  /// cancelled one by one at the till: nothing is left to make either
  bool get allItemsCancelled => items.isNotEmpty && items.every((item) => item.isCancelled);

  bool get isCancelled => (cancelledAt != null || allItemsCancelled) && !isReady;

  /// The same order marked ready at [readyAt], or back on the board for null
  KitchenOrder withReadyAt(DateTime? readyAt) => KitchenOrder(
    orderNumber: orderNumber,
    date: date,
    confirmedAt: confirmedAt,
    readyAt: readyAt,
    cancelledAt: cancelledAt,
    source: source,
    placeKind: placeKind,
    placeName: placeName,
    customerName: customerName,
    customerNote: customerNote,
    items: items,
    parts: parts,
    platform: platform,
  );

  factory KitchenOrder.fromJson(Map<String, dynamic> json) => KitchenOrder(
    orderNumber: readInt(json['orderNumber']),
    date: readUtc(json['date']) ?? DateTime.now().toUtc(),
    confirmedAt: readUtc(json['confirmedAt']),
    readyAt: readUtc(json['readyAt']),
    cancelledAt: readUtc(json['cancelledAt']),
    source: _text(json['source']) ?? 'Customer',
    placeKind: json['placeKind'] as String?,
    placeName: LocalizedText.parseNullable(json['placeName']),
    customerName: _text(json['customerName']),
    customerNote: _text(json['customerNote']),
    items: [for (final item in (json['items'] as List<dynamic>? ?? const [])) KitchenOrderItem.fromJson(item as Map<String, dynamic>)],
    parts: [for (final part in (json['parts'] as List<dynamic>? ?? const [])) KitchenOrderPart.fromJson(part as Map<String, dynamic>)],
    platform: KitchenPlatform.parse(json['platform']),
  );
}

/// Numbers come as `number | string` on this API
int readInt(Object? value) => value is num ? value.toInt() : int.tryParse('$value') ?? 0;

/// Timestamps are UTC on the wire. One without a zone designator would parse
/// as local time and skew every clock on the board by the timezone offset,
/// so it is read as UTC too.
DateTime? readUtc(Object? value) {
  if (value is! String || value.isEmpty) return null;
  final parsed = DateTime.tryParse(value);
  if (parsed == null) return null;
  if (parsed.isUtc) return parsed;
  return DateTime.utc(
    parsed.year,
    parsed.month,
    parsed.day,
    parsed.hour,
    parsed.minute,
    parsed.second,
    parsed.millisecond,
    parsed.microsecond,
  );
}

String? _text(Object? value) {
  final text = value?.toString();
  return text == null || text.isEmpty ? null : text;
}
