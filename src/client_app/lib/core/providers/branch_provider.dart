import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ninja_app_core/models/branch.dart';
import '../services/branch_service.dart';
import '../services/location_service.dart';

const String _branchKey = 'selected_branch_id';

/// Cached initial branch ID loaded before app starts
int? _initialBranchId;

/// Call this before runApp() to preload the saved branch
Future<void> initializeBranch() async {
  final prefs = await SharedPreferences.getInstance();
  _initialBranchId = prefs.getInt(_branchKey);
}

class BranchState {
  final List<Branch> branches;
  final int? selectedBranchId;
  final bool isLoading;
  final String? error;

  /// The branch was picked for a first visit, by the owner's order, not by the customer: the app
  /// moves to the nearest one once the phone gives the position ([BranchNotifier.moveToNearest])
  final bool guessed;

  const BranchState({
    this.branches = const [],
    this.selectedBranchId,
    this.isLoading = false,
    this.error,
    this.guessed = false,
  });

  Branch? get selectedBranch {
    if (selectedBranchId == null) return null;
    try {
      return branches.firstWhere((b) => b.id == selectedBranchId);
    } catch (_) {
      return null;
    }
  }

  BranchState copyWith({
    List<Branch>? branches,
    int? selectedBranchId,
    bool? isLoading,
    String? error,
    bool? guessed,
  }) {
    return BranchState(
      branches: branches ?? this.branches,
      selectedBranchId: selectedBranchId ?? this.selectedBranchId,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      guessed: guessed ?? this.guessed,
    );
  }
}

class BranchNotifier extends Notifier<BranchState> {
  @override
  BranchState build() {
    _loadBranches();
    return BranchState(
      selectedBranchId: _initialBranchId,
      isLoading: true,
    );
  }

  int _failures = 0;

  Future<void> _loadBranches() async {
    try {
      final repo = ref.read(branchRepositoryProvider);
      final branches = await repo.getBranches();

      var selectedId = state.selectedBranchId;

      // The app opens at the branch last used; where that is not one of the business's (a first
      // visit, a branch since removed) at the first open one taking orders in the owner's order,
      // asking the customer nothing: the menu is the same everywhere, and a delivery address or a
      // booking moves the app, the order with it, to the branch that counts
      final firstVisit = selectedId == null;
      if (selectedId == null || !branches.any((b) => b.id == selectedId)) {
        final ordered = [...branches]..sort((a, b) => a.displayOrder.compareTo(b.displayOrder));
        selectedId = (ordered.where((b) => b.isActive && b.isOrderingEnabled).firstOrNull ??
                ordered.where((b) => b.isActive).firstOrNull ??
                ordered.firstOrNull)
            ?.id;
        if (selectedId != null) {
          unawaited(_saveBranchId(selectedId));
        }
      }

      state = state.copyWith(
        branches: branches,
        selectedBranchId: selectedId,
        isLoading: false,
        guessed: firstVisit && branches.length > 1 ? true : null,
      );
      _failures = 0;
    } catch (e) {
      debugPrint('Failed to load branches: $e');
      state = state.copyWith(isLoading: false, error: e.toString());
      // Nothing opens without the branches (the menu is a branch's): asked again until they
      // come, sooner at first, so one request lost on a poor network does not leave the app empty
      if (state.branches.isEmpty) {
        final wait = Duration(seconds: (2 << _failures.clamp(0, 3)).clamp(2, 15));
        _failures++;
        Future<void>.delayed(wait, () {
          if (ref.mounted && state.branches.isEmpty) _loadBranches();
        });
      }
    }
  }

  /// A first visit ([BranchState.guessed]), where the phone already gives the position without a
  /// prompt: the nearest open branch, rather than the owner's first. [atBranch] is whether the
  /// customer is at a branch already (the places feature knows: a bill, a hold, a clock, a table)
  Future<void> moveToNearest({required bool Function() atBranch}) async {
    final opened = state.selectedBranchId;
    await ref.read(locationProvider.notifier).readQuietly();
    final here = ref.read(locationProvider).here;
    if (here == null) return;
    // Settled meanwhile (a scanned table, a link, the customer's own pick) or at a branch already:
    // the guess gives way, as every other automatic move does
    if (state.selectedBranchId != opened || atBranch()) return;
    final open = state.branches.where((b) => b.isActive && b.isOrderingEnabled).toList();
    final nearest = byDistance(open, here, (b) => b.point).firstOrNull;
    if (nearest != null && nearest.meters != null) await selectBranch(nearest.item.id);
  }

  /// Moves the app to another branch; the order follows it (CartNotifier). Branch-scoped providers
  /// use .family(branchId) or watch the selected branch, so they fetch afresh.
  Future<void> selectBranch(int branchId) async {
    if (branchId == state.selectedBranchId) return;

    state = state.copyWith(selectedBranchId: branchId);
    await _saveBranchId(branchId);

  }

  Future<void> refresh() async {
    state = state.copyWith(isLoading: true);
    await _loadBranches();
  }

  /// Re-fetch branch data without showing a loading spinner.
  Future<void> refreshSilently() async {
    await _loadBranches();
  }

  Future<void> _saveBranchId(int branchId) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_branchKey, branchId);
  }
}

final branchProvider = NotifierProvider<BranchNotifier, BranchState>(
  BranchNotifier.new,
);

/// Convenience provider for the selected branch ID
final selectedBranchIdProvider = Provider<int?>((ref) {
  return ref.watch(branchProvider).selectedBranchId;
});
