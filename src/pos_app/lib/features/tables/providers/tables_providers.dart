import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import '../models/dining_table.dart';
import '../data/tables_repository.dart';

/// The branch's tables. They change from the admin app, rarely; a branch
/// switch is the one thing that has to reload them.
final tablesProvider = FutureProvider<List<DiningTable>>((ref) async {
  ref.watch(selectedBranchIdProvider);
  return ref.read(tablesRepositoryProvider).getTables();
});
