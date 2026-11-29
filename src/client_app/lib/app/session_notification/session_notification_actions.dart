part of 'session_notification_service.dart';

/// What the notification offers: the favourite drinks to order from it, and what each of its buttons does
extension _ActionsPart on SessionNotificationService {
  /// Resolve up to 2 drinks: favorites first, then popular items as fallback.
  Future<List<_DrinkInfo>> _resolveFavoriteDrinks(String locale) async {
    try {
      final menuRepo = _ref.read(menuRepositoryProvider);
      final isArabic = locale == 'ar';

      // Nothing sold out is offered from the lock screen
      final items = (await menuRepo.getMenuItems()).where((item) => item.isAvailable).toList();
      if (items.isEmpty) return [];

      // Try favorites first
      final favoriteIds = await menuRepo.getFavorites();
      final drinks = <_DrinkInfo>[];

      for (final itemId in favoriteIds) {
        if (drinks.length >= 2) break;
        final item =
            items.where((i) => i.id == itemId && i.isAvailable).firstOrNull;
        if (item == null) continue;
        final name = item.name.inLanguage(isArabic ? 'ar' : 'en');
        drinks.add(_DrinkInfo(id: item.id, name: name, item: item));
      }

      // Fall back to popular items if not enough favorites
      if (drinks.length < 2) {
        final popularItems = items
            .where((i) => i.isPopular && i.isAvailable &&
                !drinks.any((d) => d.id == i.id))
            .toList();
        for (final item in popularItems) {
          if (drinks.length >= 2) break;
          final name = item.name.inLanguage(isArabic ? 'ar' : 'en');
          drinks.add(_DrinkInfo(id: item.id, name: name, item: item));
        }
      }

      return drinks;
    } catch (e) {
      debugPrint('Failed to resolve favorite drinks: $e');
      return [];
    }
  }

  void _handleAction(String? actionId) async {
    if (actionId == null) return;

    if (actionId == 'order_drink_1' || actionId == 'order_drink_2') {
      final item = actionId == 'order_drink_1' ? _drink1Item : _drink2Item;
      if (_activeSession == null || item == null) {
        _waitingAction = actionId;
        _waitingSince = DateTime.now();
        return;
      }
      await _handleDrinkOrder(actionId);
      return;
    }

    if (_activeSession == null) return;

    // Handle service requests (waiter, controller)
    final requestType = switch (actionId) {
      'call_waiter' => 1,
      'controller' => 2,
      _ => null,
    };
    if (requestType == null) return;

    try {
      final authService = _ref.read(authServiceProvider.notifier);
      final accessToken = await authService.getAccessToken();
      if (accessToken == null) return;

      final branchId = _ref.read(selectedBranchIdProvider);
      final dio = Dio(BaseOptions(
        baseUrl: AppConfig.notificationsApiUrl,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $accessToken',
          if (branchId != null) 'X-Branch-Id': '$branchId',
        },
        queryParameters: {'api-version': '1.0'},
      ));

      await dio.post<dynamic>('service-requests', data: {
        'sessionId': _activeSession!.id,
        'placeId': _activeSession!.placeId,
        'requestType': requestType,
      });
    } catch (e) {
      debugPrint('Failed to send service request: $e');
    }
  }

  /// A drink button never orders by itself: a tap on the lock screen or in a
  /// pocket sent a real order to the till. It opens the app on a question,
  /// and only a yes there sends the order.
  Future<void> _handleDrinkOrder(String actionId) async {
    final item = actionId == 'order_drink_1' ? _drink1Item : _drink2Item;
    final session = _activeSession;
    if (item == null || session == null || _asking) return;

    final authState = _ref.read(authServiceProvider);
    if (!authState.isAuthenticated) return;

    final context = _ref.read(routerProvider).routerDelegate.navigatorKey.currentContext;
    if (context == null || !context.mounted) return;

    _asking = true;
    try {
      final yes = await showNinjaSheet<bool>(
        context: context,
        builder: (sheetContext) {
          final l10n = AppLocalizations.of(sheetContext)!;
          final theme = sheetContext.theme;
          return NinjaDialog(
            title: AppText(l10n.orderItemQuestion(item.name.localized(sheetContext))),
            body: AppText(
              session.placeName.localized(sheetContext),
              style: sheetContext.localeText(theme.typography.note.copyWith(color: theme.colors.mutedForeground)),
            ),
            actions: [
              NinjaButton(
                variant: NinjaButtonVariant.secondary,
                onPress: () => Navigator.pop(sheetContext, false),
                child: AppText(l10n.cancel),
              ),
              NinjaButton(
                onPress: () => Navigator.pop(sheetContext, true),
                child: AppText(l10n.placeOrder),
              ),
            ],
          );
        },
      );
      if (yes != true) return;

      final menuRepo = _ref.read(menuRepositoryProvider);
      final preference = await menuRepo.getUserPreference(item.id);

      final orderRepo = _ref.read(orderRepositoryProvider);
      await orderRepo.submitFastOrder(
        item: item,
        userId: authState.userId ?? '',
        userName: authState.name ?? '',
        placeId: session.placeId,
        sessionId: session.id,
        preference: preference,
      );

      unawaited(_ref.read(ordersProvider.notifier).refresh());
      _ref.read(routerProvider).go('/bills');
    } catch (e) {
      debugPrint('Failed to submit drink order from notification: $e');
    } finally {
      _asking = false;
    }
  }

  // ── SharedPreferences for native fallback ────────────────────────────
}
