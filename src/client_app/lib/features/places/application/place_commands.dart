import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/place_repository.dart';
import '../models/place.dart';

/// What the place screens ask of the server: a place, scanning its code, joining or leaving a stay,
/// calling off a hold. The screens refresh what they show themselves once they know they are still up.
class PlaceCommands {
  PlaceCommands(this._ref);

  final Ref _ref;

  PlaceRepository get _places => _ref.read(placeRepositoryProvider);

  Future<Place> place(int id) => _places.getPlace(id);
  Future<PlaceScanResult> scan(int roomId) => _places.scanPlace(roomId);
  Future<JoinStayResult> join(int roomId) => _places.joinStay(roomId);
  Future<void> leave(int sessionId) => _places.leaveStay(sessionId);
  Future<void> cancelHold(int reservationId) => _places.cancelHold(reservationId);
}

final placeCommandsProvider = Provider<PlaceCommands>(PlaceCommands.new);
