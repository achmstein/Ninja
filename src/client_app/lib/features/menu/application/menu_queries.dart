import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/menu_repository.dart';
import '../models/user_preference.dart';

/// What the menu screens ask the server outside the menu's own providers
class MenuQueries {
  MenuQueries(this._ref);

  final Ref _ref;

  /// How this customer had an item last time, if they did
  Future<UserItemPreference?> userPreference(int catalogItemId) =>
      _ref.read(menuRepositoryProvider).getUserPreference(catalogItemId);
}

final menuQueriesProvider = Provider<MenuQueries>(MenuQueries.new);
