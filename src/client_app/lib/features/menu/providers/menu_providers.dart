import 'dart:ui' show Locale;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/auth/auth_service.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/providers/branch_provider.dart';
import '../models/menu_item.dart';
import '../models/user_preference.dart';
import '../data/menu_repository.dart';

/// Notifier for selected category
class SelectedCategoryNotifier extends Notifier<int?> {
  @override
  int? build() => null;

  void select(int? categoryId) => state = categoryId;
}

/// Provider for selected category
final selectedCategoryProvider = NotifierProvider<SelectedCategoryNotifier, int?>(SelectedCategoryNotifier.new);

/// Provider for user's preference for a specific item
final userPreferenceProvider = FutureProvider.family<UserItemPreference?, int>(
  (ref, catalogItemId) async {
    final service = ref.watch(menuRepositoryProvider);
    return service.getUserPreference(catalogItemId);
  },
);

/// The signed-in user's saved way of each item (what they chose the last time
/// they ordered it), by item id: one request for the whole menu. Empty for a guest.
final itemPreferencesProvider = FutureProvider<Map<int, UserItemPreference>>((ref) async {
  if (!ref.watch(isAuthenticatedProvider)) return const {};
  final list = await ref.watch(menuRepositoryProvider).getAllUserPreferences();
  return {for (final preference in list) preference.catalogItemId: preference};
});

/// One item's saved way, or null (none, or not loaded yet); an item rebuilds only when its own changes
final itemPreferenceProvider = Provider.family<UserItemPreference?, int>((ref, id) => ref.watch(itemPreferencesProvider).value?[id]);

/// The signed-in user's most-ordered items ("your usuals"), ranked. Empty for
/// a guest or a user without enough history, so the menu section hides.
/// The branch the app is at: its prices, and only what it serves.
final topMenuItemsProvider = FutureProvider<List<MenuItem>>((ref) async {
  if (!ref.watch(isAuthenticatedProvider)) return const [];
  final branchId = ref.watch(selectedBranchIdProvider);
  if (branchId == null) return const [];
  final service = ref.watch(menuRepositoryProvider);
  final ids = await service.getMyTopItems();
  if (ids.isEmpty) return const [];
  final items = shownItems(ref, await service.getMenuItems(branchId: branchId));
  final byId = {for (final item in items) item.id: item};
  return [
    for (final id in ids)
      if (byId[id] != null) byId[id]!,
  ];
});

/// Provider for grouped menu items by category with localized names.
/// Keyed by (Locale, branchId), and asked of that branch by name: what one
/// key keeps is that branch's menu, whichever branch the app is at when it refetches.
final groupedMenuItemsProvider = FutureProvider.family<Map<MenuCategory, List<MenuItem>>, (Locale, int)>((ref, key) async {
  final branchId = key.$2;
  final service = ref.watch(menuRepositoryProvider);
  final categories = await service.getCategories(branchId: branchId);
  final items = shownItems(ref, await service.getMenuItems(branchId: branchId));

  final grouped = <MenuCategory, List<MenuItem>>{};

  // Add "Most Popular" section at the top if there are popular items
  final popularItems = items.where((item) => item.isPopular).toList();
  if (popularItems.isNotEmpty) {
    final popularCategory = MenuCategory(
      id: -1,
      name: LocalizedText(en: 'Most Popular', ar: 'الأكثر طلباً'),
      displayOrder: -1,
    );
    grouped[popularCategory] = popularItems;
  }

  for (final category in categories) {
    final categoryItems = items.where((item) => item.catalogTypeId == category.id).toList();
    if (categoryItems.isNotEmpty) {
      grouped[category] = categoryItems;
    }
  }
  return grouped;
});
