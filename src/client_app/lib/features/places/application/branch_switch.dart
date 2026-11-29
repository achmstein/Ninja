import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers/branch_provider.dart';
import '../providers/current_place_provider.dart';

/// Moves the app to another branch (the branch sheet, booking there, a
/// delivery from there): the branch is set, the scanned place goes and the
/// order comes along, at that branch's prices (BranchNotifier.selectBranch).
/// Nothing asks: the customer loses nothing they could still have. [then]
/// runs once the switch is made.
Future<void> requestBranchSwitch(BuildContext context, WidgetRef ref, int branchId, {VoidCallback? then}) async {
  if (branchId != ref.read(branchProvider).selectedBranchId) {
    await ref.read(currentPlaceProvider.notifier).clear();
    // Every branch-scoped provider watches the selected branch; the order is repriced in the background
    unawaited(ref.read(branchProvider.notifier).selectBranch(branchId));
  }
  then?.call();
}
