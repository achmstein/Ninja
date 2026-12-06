import 'package:flutter/foundation.dart';

/// Where a delivery goes: the pin and the words that find the door, as the
/// customer gave them (client_web's stores/delivery-store.ts)
@immutable
class DeliveryAddress {
  /// The saved address it came from, on the customer's account
  final int? id;
  final double latitude;
  final double longitude;
  final String address;
  final String? building;
  final String? floor;
  final String? apartment;
  final String? directions;
  final String? phone;

  const DeliveryAddress({
    this.id,
    required this.latitude,
    required this.longitude,
    required this.address,
    this.building,
    this.floor,
    this.apartment,
    this.directions,
    this.phone,
  });

  static String? _text(Object? value) {
    final text = value is String ? value.trim() : null;
    return text == null || text.isEmpty ? null : text;
  }

  static double _num(Object? value) => value is num ? value.toDouble() : double.tryParse('$value') ?? 0;

  /// A saved address as the API answers it (CustomerAddressView), or one kept on the phone
  factory DeliveryAddress.fromJson(Map<String, dynamic> json) => DeliveryAddress(
        id: (json['id'] as num?)?.toInt(),
        latitude: _num(json['latitude']),
        longitude: _num(json['longitude']),
        address: _text(json['address']) ?? '',
        building: _text(json['building']),
        floor: _text(json['floor']),
        apartment: _text(json['apartment']),
        directions: _text(json['directions']),
        phone: _text(json['phone']),
      );

  Map<String, dynamic> toJson() => {
        if (id != null) 'id': id,
        ...body(),
      };

  /// The body an address is saved with, and the delivery an order is sent with 
  Map<String, dynamic> body() => {
        'latitude': latitude,
        'longitude': longitude,
        'address': address,
        'building': _text(building),
        'floor': _text(floor),
        'apartment': _text(apartment),
        'directions': _text(directions),
        'phone': _text(phone),
      };

  /// The same place: the same saved address, or the same pin and street
  bool sameAs(DeliveryAddress other) =>
      id != null ? id == other.id : latitude == other.latitude && longitude == other.longitude && address == other.address;

  /// The address on one line, the street first: "Tahrir St · Bldg 12, Floor 3, Apt 7"
  String line({required String building, required String floor, required String apartment, required String separator}) {
    final details = [
      if (this.building != null) '$building ${this.building}',
      if (this.floor != null) '$floor ${this.floor}',
      if (this.apartment != null) '$apartment ${this.apartment}',
    ];
    final street = address.trim();
    if (details.isEmpty) return street;
    return street.isEmpty ? details.join(separator) : '$street · ${details.join(separator)}';
  }

  /// The address as a row shows it: its street over the building, floor and
  /// apartment, and over nothing when it has none of them (never the street
  /// on both lines).
  ({String title, String line}) row({
    required String building,
    required String floor,
    required String apartment,
    required String separator,
  }) {
    final whole = line(building: building, floor: floor, apartment: apartment, separator: separator);
    final street = address.trim();
    final rest = whole.startsWith('$street · ') ? whole.substring(street.length + 3) : (whole == street ? '' : whole);
    return (title: street, line: rest);
  }
}
