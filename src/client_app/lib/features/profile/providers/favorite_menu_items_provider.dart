import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers/branch_provider.dart';
import '../../menu/data/menu_repository.dart';
import '../../menu/models/menu_item.dart';
import '../../menu/providers/favorites_provider.dart';

/// The favourites as the branch the app is at serves them: its prices, and
/// only what it has; asked again when the app moves to another branch
final favoriteMenuItemsProvider = FutureProvider<List<MenuItem>>((ref) async {
  final favoritesState = ref.watch(favoritesProvider);
  final favoriteIds = favoritesState.favoriteIds;
  final branchId = ref.watch(selectedBranchIdProvider);

  if (favoriteIds.isEmpty || branchId == null) {
    return [];
  }

  final service = ref.watch(menuRepositoryProvider);
  final allItems = shownItems(ref, await service.getMenuItems(branchId: branchId));

  return allItems.where((item) => favoriteIds.contains(item.id)).toList();
});
