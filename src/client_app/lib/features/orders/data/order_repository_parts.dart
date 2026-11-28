import 'dart:async';
import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/network/api_client.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/utils/business_day.dart';
import '../../cart/models/cart_item.dart';
import '../../cart/services/cart_service.dart';
import '../../menu/models/user_preference.dart';
import '../../menu/data/menu_repository.dart';
import '../models/order.dart';
import 'order_repository.dart';

/// Provider for order repository
final orderRepositoryProvider = Provider<OrderRepository>((ref) {
  return ApiOrderRepository(ref.watch(ordersApiProvider));
});

/// The business day's orders. The bills tab shows what the till has not
/// put on a bill yet above the bills, and reads the rating on each for
/// the stars on a paid bill.
class OrdersState {
  final List<Order> orders;
  final bool isLoading;
  final String? error;

  const OrdersState({this.orders = const [], this.isLoading = false, this.error});

  OrdersState copyWith({List<Order>? orders, bool? isLoading, String? error}) => OrdersState(
        orders: orders ?? this.orders,
        isLoading: isLoading ?? this.isLoading,
        error: error,
      );
}

class OrdersNotifier extends Notifier<OrdersState> {
  /// A day's orders for one customer: one page covers it
  static const _pageSize = 50;

  @override
  OrdersState build() {
    Future.microtask(() => loadOrders());
    return const OrdersState(isLoading: true);
  }

  /// Load the business day's orders (initial load or refresh)
  Future<void> loadOrders() async {
    state = state.copyWith(isLoading: true, error: null);

    // Invalidate cached order details so they re-fetch with current status
    for (final order in state.orders) {
      ref.invalidate(orderProvider(order.id));
    }

    try {
      final service = ref.read(orderRepositoryProvider);
      final result = await service.getOrders(
        pageIndex: 0,
        pageSize: _pageSize,
        fromDate: businessDayStart(ref.read(branchProvider).selectedBranch),
      );
      state = state.copyWith(orders: result.items, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  /// Refresh orders
  Future<void> refresh() async {
    await loadOrders();
  }
}

/// Provider for user's orders with pagination
final ordersProvider = NotifierProvider<OrdersNotifier, OrdersState>(OrdersNotifier.new);

/// Provider for single order
final orderProvider = FutureProvider.family<Order, int>((ref, id) async {
  final service = ref.watch(orderRepositoryProvider);
  return service.getOrder(id);
});

/// Checkout state
class CheckoutState {
  final bool isLoading;
  final String? error;

  /// The rule the order broke, as the API names it ("delivery.out_of_range"), for the screen to say in the customer's words
  final String? errorCode;
  final Order? order;

  /// The order just placed, by its number (null for a repeated request); paid ahead, it is paid by it
  final int? placedOrderId;

  const CheckoutState({
    this.isLoading = false,
    this.error,
    this.errorCode,
    this.order,
    this.placedOrderId,
  });

  CheckoutState copyWith({
    bool? isLoading,
    String? error,
    String? errorCode,
    Order? order,
    int? placedOrderId,
  }) {
    return CheckoutState(
      isLoading: isLoading ?? this.isLoading,
      error: error,
      errorCode: errorCode,
      order: order ?? this.order,
      placedOrderId: placedOrderId,
    );
  }
}

/// The problem code of a refused request (RFC 9457's "code" extension), if the API gave one
String? problemCodeOf(Object error) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map && data['code'] is String) return data['code'] as String;
  }
  return null;
}

/// Checkout notifier
class CheckoutNotifier extends Notifier<CheckoutState> {
  late OrderRepository _orderService;
  late CartNotifier _cartNotifier;
  late MenuRepository _menuService;
  late AuthState _authState;

  // Idempotency: keep the request id across retries of the same payload, so
  // when a slow connection times out client-side but the request actually
  // reached the server, the retry is deduped server-side (same x-requestid)
  // instead of creating a duplicate order. A new id is only issued when the
  // payload changes or after a successful submission.
  String? _requestId;
  String? _requestSignature;

  @override
  CheckoutState build() {
    _orderService = ref.watch(orderRepositoryProvider);
    _cartNotifier = ref.watch(cartProvider.notifier);
    _menuService = ref.watch(menuRepositoryProvider);
    _authState = ref.watch(authServiceProvider);
    return const CheckoutState();
  }

  /// Submit order — guarded against duplicate calls
  Future<bool> submitOrder({
    required List<CartItem> items,
    int? placeId,
    int? sessionId,
    String? customerNote,
    int pointsToRedeem = 0,
    double loyaltyDiscount = 0,
    String? promoCode,
    Map<String, dynamic>? delivery,
    bool payOnline = false,
  }) async {
    if (state.isLoading) return false; // Prevent duplicate submissions
    state = state.copyWith(isLoading: true, error: null);

    final signature = jsonEncode({
      'items': items.map((item) => item.toJson()).toList(),
      'placeId': placeId,
      'sessionId': sessionId,
      'customerNote': customerNote,
      'pointsToRedeem': pointsToRedeem,
      'loyaltyDiscount': loyaltyDiscount,
      'promoCode': promoCode,
      // Brought somewhere else makes it a different order, not a retry
      'delivery': delivery,
      // Paid online or in cash makes it a different order too
      'payOnline': payOnline,
    });
    if (_requestSignature != signature || _requestId == null) {
      _requestSignature = signature;
      _requestId = const Uuid().v4();
    }

    try {
      final placedId = await _orderService.createOrder(
        items: items,
        userId: _authState.userId ?? '',
        userName: _authState.name ?? 'Guest',
        requestId: _requestId!,
        placeId: placeId,
        sessionId: sessionId,
        customerNote: customerNote,
        pointsToRedeem: pointsToRedeem,
        loyaltyDiscount: loyaltyDiscount,
        promoCode: promoCode,
        delivery: delivery,
        payOnline: payOnline,
      );

      // The order went through — the next submission is a new order
      _requestId = null;
      _requestSignature = null;

      // Save user preferences for items with customizations
      await _saveUserPreferences(items);

      // Clear cart on success
      _cartNotifier.clear();

      // Refresh orders so the new order appears when navigating to orders page
      unawaited(ref.read(ordersProvider.notifier).refresh());

      state = state.copyWith(isLoading: false, placedOrderId: placedId);
      return true;
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString(),
        errorCode: problemCodeOf(e),
      );
      return false;
    }
  }

  /// Save user preferences for ordered items with customizations
  Future<void> _saveUserPreferences(List<CartItem> items) async {
    try {
      final preferencesToSave = items
          .where((item) => item.selectedCustomizations.isNotEmpty)
          .map((item) => SaveItemPreference(
                catalogItemId: item.productId,
                selectedOptions: item.selectedCustomizations
                    .map((c) => UserPreferenceOption(
                          customizationId: c.customizationId,
                          optionId: c.optionId,
                        ))
                    .toList(),
              ))
          .toList();

      if (preferencesToSave.isNotEmpty) {
        await _menuService.saveUserPreferences(
          SaveUserPreferencesRequest(items: preferencesToSave),
        );
        // The menu's quick adds read the saved ways: the next hold adds this order's
        ref.invalidate(itemPreferencesProvider);
      }
    } catch (e) {
      // Silently fail - preferences are not critical to order success
    }
  }

  /// Reset checkout state
  void reset() {
    state = const CheckoutState();
  }
}

/// Provider for checkout
final checkoutProvider =
    NotifierProvider<CheckoutNotifier, CheckoutState>(CheckoutNotifier.new);
