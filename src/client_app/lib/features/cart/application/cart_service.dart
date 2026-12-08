import 'dart:async';
import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers/branch_provider.dart';
import '../../menu/data/menu_repository.dart';
import 'order_move.dart';
import '../../profile/providers/loyalty_provider.dart';
import '../models/cart_item.dart';

/// Where the order is kept between visits: the web's own key
const _storageKey = 'ninja-cart';

/// When it was last changed, ms
const _touchedKey = 'ninja-cart-at';

/// An order left untouched this long is forgotten (as the web does): a day on, it is not what they want
/// now, and the menu may have moved
const cartKeptFor = Duration(days: 1);

/// Whether a stored order last touched at [touchedAt] (ms; null for one from before times were kept,
/// which counts from now) has been left too long
bool cartForgotten(int? touchedAt, DateTime now) =>
    touchedAt != null && now.millisecondsSinceEpoch - touchedAt > cartKeptFor.inMilliseconds;

/// The order being put together (client_web's lib/cart.ts): kept on the
/// phone, so a reload or a closed app finds the tray as it was left
class CartNotifier extends Notifier<Cart> {
  @override
  Cart build() {
    _restore();
    return Cart();
  }

  /// The order at another branch the customer moved to (the app calls it on every move): the items stay, at that branch's prices, and one it does not
  /// serve goes (order_move.dart); what changed is said ([orderMoveProvider])
  Future<void> followBranch(int branchId) async {
    if (state.isEmpty) return;
    try {
      // Only what can be ordered there: a sold out item leaves the order as one the branch does not serve
      final menu = (await ref.read(menuRepositoryProvider).getMenuItems(branchId: branchId))
          .where((item) => item.isAvailable)
          .toList();
      // Moved again meanwhile: that move carries the order
      if (ref.read(selectedBranchIdProvider) != branchId) return;
      final move = moveLines(state.items, menu);
      if (!move.changed) return;
      setItems(move.items);
      ref.read(orderMoveProvider.notifier).say(OrderMoveNotice(branchId, move));
    } catch (e) {
      // The menu could not be had: the order goes as it is, and the branch's own check of it says what is off
      debugPrint('Moving the order: $e');
    }
  }

  @override
  set state(Cart value) {
    super.state = value;
    _save(value);
  }

  Future<void> _restore() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_storageKey);
      if (raw == null) return;
      if (cartForgotten(prefs.getInt(_touchedKey), DateTime.now())) {
        await prefs.remove(_storageKey);
        await prefs.remove(_touchedKey);
        return;
      }
      final items = [for (final json in jsonDecode(raw) as List) CartItem.fromStorage(json as Map<String, dynamic>)];
      // Something added before the stored order was read stays, after it
      if (items.isNotEmpty) super.state = Cart(items: [...items, ...super.state.items]);
    } catch (_) {
      // A stored order this version cannot read: start empty
    }
  }

  Future<void> _save(Cart cart) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (cart.isEmpty) {
        await prefs.remove(_storageKey);
        await prefs.remove(_touchedKey);
      } else {
        await prefs.setString(_storageKey, jsonEncode([for (final i in cart.items) i.toStorage()]));
        await prefs.setInt(_touchedKey, DateTime.now().millisecondsSinceEpoch);
      }
    } catch (_) {
      // Not kept this time; the order on screen is unchanged
    }
  }

  /// Add item to cart
  void addItem(CartItem item) {
    state = state.addItem(item);
  }

  /// Update item quantity
  void updateQuantity(int index, int quantity) {
    state = state.updateQuantity(index, quantity);
  }

  /// Remove item from cart
  void removeItem(int index) {
    state = state.removeItem(index);
  }

  /// The order as another branch takes it (order_move.dart)
  void setItems(List<CartItem> items) {
    state = Cart(items: items);
  }

  /// Clear cart
  void clear() {
    state = state.clear();
  }
}

/// Provider for cart state
final cartProvider = NotifierProvider<CartNotifier, Cart>(CartNotifier.new);

/// Provider for cart item count
final cartItemCountProvider = Provider<int>((ref) {
  return ref.watch(cartProvider).itemCount;
});

/// Provider for cart total
final cartTotalProvider = Provider<double>((ref) {
  return ref.watch(cartProvider).totalPrice;
});

/// Loyalty redemption state for cart checkout
class LoyaltyRedemptionState {
  final int pointsToRedeem;
  final bool usePoints;
  final double? serverDiscount;
  final bool loyaltyError;

  const LoyaltyRedemptionState({
    this.pointsToRedeem = 0,
    this.usePoints = false,
    this.serverDiscount,
    this.loyaltyError = false,
  });

  LoyaltyRedemptionState copyWith({
    int? pointsToRedeem,
    bool? usePoints,
    double? serverDiscount,
    bool? loyaltyError,
    bool clearDiscount = false,
  }) {
    return LoyaltyRedemptionState(
      pointsToRedeem: pointsToRedeem ?? this.pointsToRedeem,
      usePoints: usePoints ?? this.usePoints,
      serverDiscount: clearDiscount ? null : (serverDiscount ?? this.serverDiscount),
      loyaltyError: loyaltyError ?? this.loyaltyError,
    );
  }
}

/// Notifier for managing loyalty point redemption during checkout
class LoyaltyRedemptionNotifier extends Notifier<LoyaltyRedemptionState> {
  Timer? _debounceTimer;

  @override
  LoyaltyRedemptionState build() {
    ref.onDispose(() => _debounceTimer?.cancel());
    return const LoyaltyRedemptionState();
  }

  void toggleUsePoints(bool value, int maxRedeemable) {
    if (value) {
      state = state.copyWith(usePoints: true, pointsToRedeem: maxRedeemable);
    } else {
      state = state.copyWith(usePoints: false, pointsToRedeem: 0, clearDiscount: true);
    }
    _fetchServerDiscount(value ? maxRedeemable : 0);
  }

  void setPointsToRedeem(int points) {
    state = state.copyWith(pointsToRedeem: points);
    _fetchServerDiscount(points);
  }

  void _fetchServerDiscount(int points) {
    _debounceTimer?.cancel();
    if (points <= 0) {
      state = state.copyWith(clearDiscount: true);
      return;
    }
    _debounceTimer = Timer(const Duration(milliseconds: 300), () async {
      final value = await ref.read(loyaltyProvider.notifier).getPointsValue(points);
      if (value == null) {
        state = state.copyWith(
          loyaltyError: true,
          usePoints: false,
          pointsToRedeem: 0,
          clearDiscount: true,
        );
      } else {
        state = state.copyWith(serverDiscount: value);
      }
    });
  }

  void reset() {
    _debounceTimer?.cancel();
    state = const LoyaltyRedemptionState();
  }
}

/// Provider for loyalty redemption state
final loyaltyRedemptionProvider =
    NotifierProvider<LoyaltyRedemptionNotifier, LoyaltyRedemptionState>(
        LoyaltyRedemptionNotifier.new);
