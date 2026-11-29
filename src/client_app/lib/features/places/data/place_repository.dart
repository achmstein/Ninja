import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/place.dart';
export '../models/place_models.dart';
export '../providers/place_providers.dart';

/// The bookable places of the branch, the customer's reservations and
/// their stays
abstract class PlaceRepository {
  /// Every bookable place of the branch that takes customers: the rooms and
  /// stations with a clock, and any table the owner opened to reservations
  /// The bookable places of [branchId], else of the selected branch
  Future<List<Place>> getPlaces({int? branchId});

  /// One place, whatever it is — the anonymous read a scanned code starts with
  Future<Place> getPlace(int id);

  /// Reserve a place for now; the customer has 10 minutes to arrive
  Future<int> holdPlace(int roomId, {bool startOnConfirm = false, String? optionCode});
  Future<List<Stay>> getMyStays();
  Future<List<Reservation>> getMyReservations();
  Future<void> cancelHold(int reservationId);
  Future<void> leaveStay(int sessionId);
  Future<PlaceScanResult> scanPlace(int roomId);
  Future<JoinStayResult> joinStay(int roomId);
}

/// API-backed repository over /api/places, /api/reservations and /api/stays
class ApiPlaceRepository implements PlaceRepository {
  final ApiClient _places;
  final ApiClient _reservations;
  final ApiClient _stays;

  ApiPlaceRepository(this._places, this._reservations, this._stays);

  @override
  Future<List<Place>> getPlaces({int? branchId}) async {
    // Spaces leaves out what can't be booked: out of service, or bookings off for that place
    // (a customer in one sees it on their stay's own card)
    final response = await _places.get<List<dynamic>>(
      '',
      queryParameters: const {'bookable': true},
      headers: branchId == null ? null : {'X-Branch-Id': '$branchId'},
    );
    return (response.data ?? []).map((e) => Place.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<Place> getPlace(int id) async {
    final response = await _places.get<Map<String, dynamic>>('$id');
    return Place.fromJson(response.data!);
  }

  @override
  Future<int> holdPlace(int roomId, {bool startOnConfirm = false, String? optionCode}) async {
    final response = await _reservations.post<int>(
      '',
      // The rate to start at, when the clock starts on Confirm
      data: {'placeId': roomId, 'startOnConfirm': startOnConfirm, 'optionCode': optionCode},
    );
    return response.data!;
  }

  @override
  Future<List<Stay>> getMyStays() async {
    final response = await _stays.get<List<dynamic>>('my');
    return (response.data ?? [])
        .map((e) => Stay.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<Reservation>> getMyReservations() async {
    final response = await _reservations.get<List<dynamic>>('my');
    return (response.data ?? [])
        .map((e) => Reservation.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<void> cancelHold(int reservationId) async {
    await _reservations.post<dynamic>('my/$reservationId/cancel');
  }

  @override
  Future<void> leaveStay(int sessionId) async {
    await _stays.post<dynamic>('$sessionId/leave');
  }

  @override
  Future<PlaceScanResult> scanPlace(int roomId) async {
    final response = await _places.get<Map<String, dynamic>>('$roomId/scan');
    return PlaceScanResult.fromJson(response.data!);
  }

  @override
  Future<JoinStayResult> joinStay(int roomId) async {
    final response = await _places.post<Map<String, dynamic>>('$roomId/join');
    return JoinStayResult.fromJson(response.data!);
  }
}

/// Provider for room repository
final placeRepositoryProvider = Provider<PlaceRepository>((ref) {
  return ApiPlaceRepository(
    ref.watch(placesApiProvider),
    ref.watch(reservationsApiProvider),
    ref.watch(staysApiProvider),
  );
});
