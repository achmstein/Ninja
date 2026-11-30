import 'package:freezed_annotation/freezed_annotation.dart';
import 'dart:math';

part 'address_search.freezed.dart';

/// The fewest letters searched for, as the server has it
const minSearchLength = 3;

/// How long the typing pauses before the server is asked
const searchDebounce = Duration(milliseconds: 350);

/// What is sent, or null while it is too short to be worth a call
String? searchableQuery(String text) {
  final q = text.trim().replaceAll(RegExp(r'\s+'), ' ');
  return q.length >= minSearchLength ? q : null;
}

/// A new session's token: a version 4 UUID, which Google takes as is
String newSearchSession([Random? random]) {
  final r = random ?? Random.secure();
  final bytes = List<int>.generate(16, (_) => r.nextInt(256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

/// One of Google's suggestions: the street or place, and the area under it
@Freezed(fromJson: false, toJson: false)
abstract class PlaceSuggestion with _$PlaceSuggestion {
  const PlaceSuggestion._();

  const factory PlaceSuggestion({
    required String placeId,
    required String primaryText,
    String? secondaryText,
  }) = _PlaceSuggestion;

  factory PlaceSuggestion.fromJson(Map<String, dynamic> json) => PlaceSuggestion(
        placeId: json['placeId'] as String,
        primaryText: json['primaryText'] as String,
        secondaryText: json['secondaryText'] as String?,
      );
}

/// Where a picked suggestion is, and the address Google writes for it
@Freezed(fromJson: false, toJson: false)
abstract class PickedPlace with _$PickedPlace {
  const PickedPlace._();

  const factory PickedPlace(
    double lat,
    double lng,
    String? address,
  ) = _PickedPlace;

  /// As the location field takes coordinates, which read back as the same pin
  String get locationText => '${lat.toStringAsFixed(6)}, ${lng.toStringAsFixed(6)}';
}
