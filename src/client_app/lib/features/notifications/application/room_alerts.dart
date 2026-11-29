import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/notification_repository.dart';

/// Being told when a room frees up: switched on or off, and the switch read again either way
class RoomAlerts {
  RoomAlerts(this._ref);

  final Ref _ref;

  /// Whether the server took it
  Future<bool> subscribe({String preferredLanguage = 'en'}) async {
    final ok = await _ref
        .read(notificationRepositoryProvider)
        .subscribeToRoomAvailability(preferredLanguage: preferredLanguage);
    _ref.invalidate(roomAvailabilitySubscriptionProvider);
    return ok;
  }

  Future<bool> unsubscribe() async {
    final ok = await _ref.read(notificationRepositoryProvider).unsubscribeFromRoomAvailability();
    _ref.invalidate(roomAvailabilitySubscriptionProvider);
    return ok;
  }
}

final roomAlertsProvider = Provider<RoomAlerts>(RoomAlerts.new);
