import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers/branch_provider.dart';
import '../models/place.dart';
import '../data/place_repository.dart';

/// Provider for the branch's bookable places — keyed by branch ID for clean state per branch
final placesProvider = FutureProvider.family<List<Place>, int>((ref, branchId) async {
  final service = ref.watch(placeRepositoryProvider);
  // Named in the call, so another branch's places (booking across the business) are that branch's
  return service.getPlaces(branchId: branchId);
});

/// Provider for customer stays
final myStaysProvider = NotifierProvider<MyStaysNotifier, AsyncValue<List<Stay>>>(MyStaysNotifier.new);

/// Provider for the customer's reservations
final myReservationsProvider =
    NotifierProvider<MyReservationsNotifier, AsyncValue<List<Reservation>>>(MyReservationsNotifier.new);

/// Stays notifier - refreshes on demand (app resume, screen focus,
/// pull-to-refresh). The reservations ride along: every screen that asks
/// for fresh stays is asking what is happening with this customer in the
/// business, and a reservation that just got seated is part of that answer.
class MyStaysNotifier extends Notifier<AsyncValue<List<Stay>>> {
  late PlaceRepository _roomService;

  @override
  AsyncValue<List<Stay>> build() {
    ref.watch(selectedBranchIdProvider);
    _roomService = ref.watch(placeRepositoryProvider);
    _loadStays();
    return const AsyncValue.loading();
  }

  Future<void> _loadStays({bool silent = false}) async {
    if (!silent) {
      state = const AsyncValue.loading();
    }

    try {
      final sessions = await _roomService.getMyStays();
      state = AsyncValue.data(sessions);
    } catch (e, st) {
      if (!silent) {
        state = AsyncValue.error(e, st);
      }
    }
  }

  /// Refresh (silent - no loading indicator)
  Future<void> refresh() async {
    await Future.wait([
      _loadStays(silent: true),
      ref.read(myReservationsProvider.notifier).refresh(),
    ]);
  }

  /// Force refresh with loading indicator
  Future<void> forceRefresh() async {
    await Future.wait([
      _loadStays(silent: false),
      ref.read(myReservationsProvider.notifier).refresh(),
    ]);
  }
}

/// Reservations notifier: the customer's open reservation and their history
class MyReservationsNotifier extends Notifier<AsyncValue<List<Reservation>>> {
  late PlaceRepository _roomService;

  @override
  AsyncValue<List<Reservation>> build() {
    ref.watch(selectedBranchIdProvider);
    _roomService = ref.watch(placeRepositoryProvider);
    _load();
    return const AsyncValue.loading();
  }

  Future<void> _load() async {
    try {
      final reservations = await _roomService.getMyReservations();
      state = AsyncValue.data(reservations);
    } catch (e, st) {
      if (state.hasValue) return;
      state = AsyncValue.error(e, st);
    }
  }

  /// Refresh (silent: whatever is showing stays until the answer lands)
  Future<void> refresh() => _load();
}

/// The customer's party at a plain table right now: seated on their
/// reservation, with no clock (a timed place hands over to a stay), and not
/// yet cleared by the staff
final seatedReservationProvider = Provider<Reservation?>((ref) {
  return ref.watch(myReservationsProvider).whenOrNull(
        data: (reservations) => reservations.where((r) => r.status.isSeated && r.stayId == null).firstOrNull,
      );
});

/// Reservation notifier
class HoldNotifier extends Notifier<HoldState> {
  late PlaceRepository _roomService;

  @override
  HoldState build() {
    _roomService = ref.watch(placeRepositoryProvider);
    return const HoldState();
  }

  /// Reserve a place for now (the customer has 10 minutes to arrive)
  Future<bool> holdPlace(int roomId, {bool startOnConfirm = false, String? optionCode}) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final reservationId =
          await _roomService.holdPlace(roomId, startOnConfirm: startOnConfirm, optionCode: optionCode);
      state = state.copyWith(isLoading: false, reservationId: reservationId);
      return true;
    } catch (e) {
      final data = e is DioException ? e.response?.data : null;
      final detail = data is Map ? data['detail'] as String? : null;
      state = HoldState(error: e.toString(), detail: detail);
      return false;
    }
  }

  /// Reset state
  void reset() {
    state = const HoldState();
  }
}

/// Provider for reservation
final holdProvider =
    NotifierProvider<HoldNotifier, HoldState>(HoldNotifier.new);
