import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_client/core/auth/auth_service.dart';
import 'package:ninja_client/features/cart/models/cart_item.dart';
import 'package:ninja_client/features/cart/application/cart_service.dart';
import 'package:ninja_client/features/menu/data/menu_repository.dart';
import 'package:ninja_client/features/orders/data/order_repository.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Answers each order in turn: a failure (the answer lost on the way) or the order's id
class _Orders implements OrderRepository {
  final List<bool> answers;
  final requestIds = <String>[];
  final sentItems = <List<CartItem>>[];
  _Orders(this.answers);

  @override
  Future<int?> createOrder({
    required List<CartItem> items,
    required String userId,
    required String userName,
    required String requestId,
    int? placeId,
    int? sessionId,
    String? customerNote,
    int pointsToRedeem = 0,
    double loyaltyDiscount = 0,
    String? promoCode,
    Map<String, dynamic>? delivery,
    bool payOnline = false,
  }) async {
    requestIds.add(requestId);
    sentItems.add(items);
    final ok = answers[requestIds.length - 1];
    if (!ok) throw Exception('timed out');
    return 90;
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError('${invocation.memberName}');
}

/// Nothing to save for items without options
class _Menu implements MenuRepository {
  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError('${invocation.memberName}');
}

/// A signed-in customer
class _Auth extends AuthService {
  @override
  AuthState build() => const AuthState(isInitializing: false, isAuthenticated: true, userId: 'u1', name: 'Mona');
}

/// The orders list, which a placed order reads again: not this test's to load
class _OrdersList extends OrdersNotifier {
  @override
  OrdersState build() => const OrdersState();

  @override
  Future<void> refresh() async {}
}

const _coffee = CartItem(productId: 11, productName: LocalizedText(en: 'Coffee'), unitPrice: 50, quantity: 2);

ProviderContainer _container(_Orders orders) {
  final container = ProviderContainer(overrides: [
    orderRepositoryProvider.overrideWithValue(orders),
    menuRepositoryProvider.overrideWithValue(_Menu()),
    authServiceProvider.overrideWith(_Auth.new),
    ordersProvider.overrideWith(_OrdersList.new),
  ]);
  addTearDown(container.dispose);
  return container;
}

Future<bool> _submit(ProviderContainer container) =>
    container.read(checkoutProvider.notifier).submitOrder(items: [_coffee], placeId: 3);

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('an order goes once and the tray empties, with the id it was placed as', () async {
    final orders = _Orders([true]);
    final container = _container(orders);
    container.read(cartProvider.notifier).addItem(_coffee);

    expect(await _submit(container), isTrue);

    expect(orders.requestIds, hasLength(1));
    expect(container.read(cartProvider).items, isEmpty);
    expect(container.read(checkoutProvider).placedOrderId, 90);
  });

  test('an order whose answer was lost is sent again as the same request, so it is never made twice', () async {
    final orders = _Orders([false, true]);
    final container = _container(orders);
    container.read(cartProvider.notifier).addItem(_coffee);

    expect(await _submit(container), isFalse);
    // The tray keeps the order to try again
    expect(container.read(cartProvider).items, hasLength(1));
    expect(container.read(checkoutProvider).error, isNotNull);

    expect(await _submit(container), isTrue);
    expect(orders.requestIds, hasLength(2));
    expect(orders.requestIds[1], orders.requestIds[0]);
    expect(container.read(cartProvider).items, isEmpty);
  });

  test('a changed order after a failure is a new request, and the next order after one placed is too', () async {
    final orders = _Orders([false, true, true]);
    final container = _container(orders);

    await _submit(container);
    // Another coffee: a different order, not a retry
    await container
        .read(checkoutProvider.notifier)
        .submitOrder(items: [const CartItem(productId: 11, productName: LocalizedText(en: 'Coffee'), unitPrice: 50, quantity: 3)], placeId: 3);
    await _submit(container);

    expect(orders.requestIds.toSet(), hasLength(3));
  });

  test('a second tap while the order is on its way sends nothing', () async {
    final orders = _Orders([true]);
    final container = _container(orders);

    final first = _submit(container);
    expect(await _submit(container), isFalse);
    expect(await first, isTrue);
    expect(orders.requestIds, hasLength(1));
  });
}
