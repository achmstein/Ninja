import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';

part 'branch.freezed.dart';

/// A branch of the business, as the server lists it: its name and address, its business day,
/// what it takes (orders, reservations, deliveries and on what terms) and where it is
@freezed
abstract class Branch with _$Branch {
  const Branch._();

  const factory Branch({
    required int id,
    required LocalizedText name,
    LocalizedText? address,
    String? phone,
    required int displayOrder,
    @Default('17:00') String dayStartTime,
    @Default('05:00') String dayEndTime,
    @Default(true) bool isOrderingEnabled,
    @Default(true) bool isReservationsEnabled,

    /// Printed on receipts, when the branch has one
    String? taxNumber,

    /// The line under the receipt; the app's own thank-you when empty
    LocalizedText? receiptFooter,

    /// Whether the branch is open to customers at all (a closed one is still listed, said so)
    @Default(true) bool isActive,

    /// The branch's point, when the owner put it on the map
    double? latitude,
    double? longitude,

    /// The branch's delivery terms: whether it delivers, how far, its fee and minimum, and whether only signed-in customers may order one
    @Default(false) bool isDeliveryEnabled,
    double? deliveryRadiusKm,
    @Default(0) double deliveryFee,
    @Default(0) double deliveryMinimumOrder,
    @Default(false) bool requireSignInForDelivery,
  }) = _Branch;

  /// Where the branch is, for the distance to it and the way there; null when the owner gave it no point
  ({double lat, double lng})? get point => latitude != null && longitude != null ? (lat: latitude!, lng: longitude!) : null;

  int get dayStartHour => int.tryParse(dayStartTime.split(':').first) ?? 17;
  int get dayEndHour => int.tryParse(dayEndTime.split(':').first) ?? 5;

  /// Whether the business day crosses midnight (e.g., 17:00→05:00).
  bool get isOvernightShift => dayEndHour < dayStartHour;

  factory Branch.fromJson(Map<String, dynamic> json) {
    return Branch(
      id: json['id'] as int,
      name: LocalizedText.parse(json['name']),
      address: LocalizedText.parseNullable(json['address']),
      phone: json['phone'] as String?,
      displayOrder: json['displayOrder'] as int? ?? 0,
      dayStartTime: json['dayStartTime'] as String? ?? '17:00',
      dayEndTime: json['dayEndTime'] as String? ?? '05:00',
      isOrderingEnabled: json['isOrderingEnabled'] as bool? ?? true,
      isReservationsEnabled: json['isReservationsEnabled'] as bool? ?? true,
      taxNumber: json['taxNumber'] as String?,
      receiptFooter: LocalizedText.parseNullable(json['receiptFooter']),
      isActive: json['isActive'] as bool? ?? true,
      latitude: _numOrNull(json['latitude']),
      longitude: _numOrNull(json['longitude']),
      isDeliveryEnabled: json['isDeliveryEnabled'] as bool? ?? false,
      deliveryRadiusKm: _numOrNull(json['deliveryRadiusKm']),
      deliveryFee: _numOrNull(json['deliveryFee']) ?? 0,
      deliveryMinimumOrder: _numOrNull(json['deliveryMinimumOrder']) ?? 0,
      requireSignInForDelivery: json['requireSignInForDelivery'] as bool? ?? false,
    );
  }

  /// The shape [Branch.fromJson] reads, for the list kept on the device
  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name.toJson(),
        if (address != null) 'address': address!.toJson(),
        if (phone != null) 'phone': phone,
        if (taxNumber != null) 'taxNumber': taxNumber,
        if (receiptFooter != null) 'receiptFooter': receiptFooter!.toJson(),
        'isActive': isActive,
        'displayOrder': displayOrder,
        'dayStartTime': dayStartTime,
        'dayEndTime': dayEndTime,
        'isOrderingEnabled': isOrderingEnabled,
        'isReservationsEnabled': isReservationsEnabled,
        if (latitude != null) 'latitude': latitude,
        if (longitude != null) 'longitude': longitude,
        'isDeliveryEnabled': isDeliveryEnabled,
        if (deliveryRadiusKm != null) 'deliveryRadiusKm': deliveryRadiusKm,
        'deliveryFee': deliveryFee,
        'deliveryMinimumOrder': deliveryMinimumOrder,
        'requireSignInForDelivery': requireSignInForDelivery,
      };
}

/// A number from the API, which may come as a number or a string; null when absent or not one
double? _numOrNull(Object? value) => value is num ? value.toDouble() : value is String ? double.tryParse(value) : null;
