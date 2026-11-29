import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/menu_item.dart';
import '../models/user_preference.dart';
import '../models/menu.dart';
export '../models/menu.dart';
export '../providers/menu_providers.dart';

/// Abstract interface for menu data access
abstract class MenuRepository {
  /// [branchId]: the branch whose menu (prices, what it serves) is asked for. A provider that caches
  /// the answer names it, so what it keeps is that branch's whatever the app is at when it refetches;
  /// left out, the branch the app is at
  Future<List<MenuItem>> getMenuItems({int? categoryId, int? branchId});
  Future<MenuItem> getMenuItem(int id);
  Future<List<MenuCategory>> getCategories({int? branchId});
  Future<UserItemPreference?> getUserPreference(int catalogItemId);
  Future<List<UserItemPreference>> getUserPreferences(List<int> catalogItemIds);
  Future<List<UserItemPreference>> getAllUserPreferences();
  Future<void> saveUserPreferences(SaveUserPreferencesRequest request);
  Future<List<int>> getFavorites();
  Future<void> addFavorite(int itemId);
  Future<void> removeFavorite(int itemId);
  Future<List<int>> getMyTopItems();
}

/// Menu repository backed by the catalog API
class ApiMenuRepository implements MenuRepository {
  final ApiClient _apiClient;

  ApiMenuRepository(this._apiClient);

  /// Every item the branch serves, the ones that are off or sold out among them:
  /// whether the customer sees those is the business's choice ([shownItems])
  @override
  Future<List<MenuItem>> getMenuItems({int? categoryId, int? branchId}) async {
    final queryParams = <String, dynamic>{};
    if (categoryId != null) {
      queryParams['categoryId'] = categoryId;
    }

    final response = await _apiClient.get<List<dynamic>>(
      'items',
      queryParameters: queryParams,
      headers: branchId == null ? null : {'X-Branch-Id': '$branchId'},
    );

    return (response.data ?? [])
        .map((e) => MenuItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  /// Get menu item by ID
  @override
  Future<MenuItem> getMenuItem(int id) async {
    final response = await _apiClient.get<Map<String, dynamic>>(
      'items/$id',
    );

    return MenuItem.fromJson(response.data!);
  }

  /// Get all categories
  @override
  Future<List<MenuCategory>> getCategories({int? branchId}) async {
    final response = await _apiClient.get<List<dynamic>>(
      'categories',
      headers: branchId == null ? null : {'X-Branch-Id': '$branchId'},
    );

    return (response.data ?? [])
        .map((e) => MenuCategory.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  /// Get user's preference for a specific item
  @override
  Future<UserItemPreference?> getUserPreference(int catalogItemId) async {
    try {
      final response = await _apiClient.get<Map<String, dynamic>>(
        'preferences/$catalogItemId',
      );

      if (response.data != null) {
        return UserItemPreference.fromJson(response.data!);
      }
      return null;
    } catch (e) {
      // Return null if no preference found (404) or any error
      return null;
    }
  }

  /// Get user's preferences for multiple items
  @override
  Future<List<UserItemPreference>> getUserPreferences(List<int> catalogItemIds) async {
    if (catalogItemIds.isEmpty) return [];

    try {
      final response = await _apiClient.post<List<dynamic>>(
        'preferences/batch',
        data: catalogItemIds,
      );

      return (response.data ?? [])
          .map((e) => UserItemPreference.fromJson(e as Map<String, dynamic>))
          .toList();
    } catch (e) {
      return [];
    }
  }

  /// Every item the user has a saved way of
  @override
  Future<List<UserItemPreference>> getAllUserPreferences() async {
    try {
      final response = await _apiClient.get<List<dynamic>>('preferences');
      return (response.data ?? []).map((e) => UserItemPreference.fromJson(e as Map<String, dynamic>)).toList();
    } catch (e) {
      return [];
    }
  }

  /// Save user's preferences after successful order
  @override
  Future<void> saveUserPreferences(SaveUserPreferencesRequest request) async {
    await _apiClient.post<dynamic>(
      'preferences',
      data: request.toJson(),
    );
  }

  /// Get user's favorite item IDs
  @override
  Future<List<int>> getFavorites() async {
    try {
      final response = await _apiClient.get<List<dynamic>>('favorites');
      return (response.data ?? []).map((e) => e as int).toList();
    } catch (e) {
      return [];
    }
  }

  /// Add an item to favorites
  @override
  Future<void> addFavorite(int itemId) async {
    await _apiClient.post<dynamic>('favorites/$itemId');
  }

  /// Remove an item from favorites
  @override
  Future<void> removeFavorite(int itemId) async {
    await _apiClient.delete<dynamic>('favorites/$itemId');
  }

  /// Get the current user's most-frequently-ordered item IDs, ranked
  @override
  Future<List<int>> getMyTopItems() async {
    try {
      final response = await _apiClient.get<List<dynamic>>('top-items');
      return (response.data ?? []).map((e) => e as int).toList();
    } catch (e) {
      return [];
    }
  }
}

/// Provider for menu repository
final menuRepositoryProvider = Provider<MenuRepository>((ref) {
  final apiClient = ref.watch(catalogApiProvider);
  return ApiMenuRepository(apiClient);
});
