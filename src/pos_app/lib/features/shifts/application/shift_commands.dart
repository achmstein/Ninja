import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import '../data/shifts_repository.dart';
import '../models/shift.dart';
import '../providers/shifts_provider.dart';

/// What the till's shift screens ask of the server, each with the refreshes it needs after.
/// Each throws as the repository does.
class ShiftCommands {
  ShiftCommands(this._ref);

  final Ref _ref;

  ShiftsRepository get _shifts => _ref.read(shiftsRepositoryProvider);
  void _refreshShift() => unawaited(_ref.read(currentShiftProvider.notifier).refresh());
  // Opening or closing a shift turns the branch's taking-orders / reservations flags (through Tenant.API)
  void _refreshBranches() => unawaited(_ref.read(branchProvider.notifier).refresh());

  Future<int> open(double openingFloat, {String? requestId}) async {
    final id = await _shifts.openShift(openingFloat, requestId: requestId);
    _refreshShift();
    _refreshBranches();
    return id;
  }

  Future<void> addMovement(int shiftId, CashMovementRequest request, {String? requestId}) async {
    await _shifts.addMovement(shiftId, request, requestId: requestId);
    _refreshShift();
    _ref.invalidate(shiftProvider(shiftId));
  }

  /// Count the drawer and freeze the Z, which is returned
  Future<ShiftView> close(int shiftId, double closingCount, {String? requestId}) async {
    final z = await _shifts.closeShift(shiftId, closingCount, requestId: requestId);
    _refreshShift();
    _ref.invalidate(closedShiftsProvider);
    _refreshBranches();
    return z;
  }
}

final shiftCommandsProvider = Provider<ShiftCommands>(ShiftCommands.new);
