import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import '../data/branch_settings_repository.dart';

/// Flip a branch's switches, then read the list again so every screen sees
/// them; false when the change did not go through
final branchSettingsProvider = Provider<BranchSettings>(BranchSettings.new);

class BranchSettings {
  final Ref _ref;

  BranchSettings(this._ref);

  Future<bool> update(int branchId, Map<String, dynamic> data) async {
    try {
      await _ref.read(branchSettingsRepositoryProvider).updateBranchSettings(branchId, data);
      await _ref.read(branchProvider.notifier).loadBranches();
      return true;
    } catch (e) {
      debugPrint('Failed to update branch settings: $e');
      return false;
    }
  }
}
