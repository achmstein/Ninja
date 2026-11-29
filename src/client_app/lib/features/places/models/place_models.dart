import 'place.dart';

/// The customer's open reservation, if any: they are on their way, or due later
Reservation? openReservationOf(List<Reservation> reservations) =>
    reservations.where((r) => r.status.isOpen).firstOrNull;

/// Reservation state
class HoldState {
  final bool isLoading;
  final String? error;
  final int? reservationId;

  /// Why the server turned the hold down, in its words (a double booking, the place just taken)
  final String? detail;

  const HoldState({
    this.isLoading = false,
    this.error,
    this.reservationId,
    this.detail,
  });

  HoldState copyWith({
    bool? isLoading,
    String? error,
    int? reservationId,
  }) {
    return HoldState(
      isLoading: isLoading ?? this.isLoading,
      error: error,
      reservationId: reservationId ?? this.reservationId,
    );
  }
}
