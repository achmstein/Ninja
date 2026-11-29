import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'dart:async';

import 'package:uuid/uuid.dart';
import '../../../core/network/api_client.dart';
import '../../../core/services/delivery_card_service.dart' show DeliveryLive;
import '../../cart/models/cart_item.dart';
import '../../menu/models/menu_item.dart';
import '../../menu/models/user_preference.dart';
import '../models/order.dart';
export '../providers/order_providers.dart';

const _uuid = Uuid();

/// Abstract order repository interface
abstract class OrderRepository {
  /// A delivery being made or on its way, as the server says it live (`GET {id}/delivery/live`)
  Future<DeliveryLive?> getDeliveryLive(int orderId);

  /// The customer is coming down for their delivery (`PUT {id}/delivery/coming`)
  Future<void> sayComing(int orderId);

  Future<PaginatedOrders> getOrders({int pageIndex = 0, int pageSize = 10, DateTime? fromDate, DateTime? toDate});
  Future<Order> getOrder(int id);
  /// The order's number; null when the same request came again and was answered as made
  Future<int?> createOrder({
    required List<CartItem> items,
    required String userId,
    required String userName,
    required String requestId,
    int? placeId,
    int? sessionId,
    String? customerNote,
    int pointsToRedeem,
    double loyaltyDiscount,
    String? promoCode,
    Map<String, dynamic>? delivery,
    bool payOnline,
  });
  Future<void> submitFastOrder({
    required MenuItem item,
    required String userId,
    required String userName,
    int? placeId,
    int? sessionId,
    UserItemPreference? preference,
  });
  Future<void> cancelOrder(int id);

  /// The customer gives up on an order waiting for its payment ahead: it is cancelled, nothing charged
  Future<void> cancelUnpaid(int id);
  Future<void> rateOrder({
    required int orderId,
    required int ratingValue,
    String? comment,
  });
}

/// API implementation of OrderRepository
class ApiOrderRepository implements OrderRepository {
  final ApiClient _apiClient;

  ApiOrderRepository(this._apiClient);

  @override
  Future<DeliveryLive?> getDeliveryLive(int orderId) async {
    final response = await _apiClient.get<Map<String, dynamic>>('$orderId/delivery/live');
    final data = response.data;
    return data == null ? null : DeliveryLive.fromJson(data);
  }

  @override
  Future<void> sayComing(int orderId) => _apiClient.put<void>('$orderId/delivery/coming');

  /// Get user's orders with pagination
  @override
  Future<PaginatedOrders> getOrders({int pageIndex = 0, int pageSize = 10, DateTime? fromDate, DateTime? toDate}) async {
    final response = await _apiClient.get<Map<String, dynamic>>(
      '',
      queryParameters: {
        'pageIndex': pageIndex,
        'pageSize': pageSize,
        if (fromDate != null) 'fromDate': fromDate.toUtc().toIso8601String(),
        if (toDate != null) 'toDate': toDate.toUtc().toIso8601String(),
      },
    );

    if (response.data == null) {
      throw Exception('Failed to load orders');
    }
    return PaginatedOrders.fromJson(response.data!);
  }

  /// Get order by ID
  @override
  Future<Order> getOrder(int id) async {
    final response = await _apiClient.get<Map<String, dynamic>>(
      '$id',
    );

    if (response.data == null) {
      throw Exception('Order not found');
    }
    return Order.fromJson(response.data!);
  }

  /// Create new order from cart; the server answers with its number (null for a repeated request)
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
    final response = await _apiClient.post<dynamic>(
      '',
      data: {
        'userId': userId,
        'userName': userName,
        // Where the order goes, by the place's id alone: what it is called is
        // the server's to say. It lands on the place's bill, or the stay's when
        // a clock runs there.
        'placeId': placeId,
        'sessionId': sessionId,
        'customerNote': customerNote,
        'pointsToRedeem': pointsToRedeem,
        'loyaltyDiscount': loyaltyDiscount,
        'promoCode': promoCode,
        // Brought by the branch's rider: where, and the number to call at the door
        'delivery': delivery,
        // Paid ahead online before the till sees it: a delivery or an order to collect only
        'payOnline': payOnline && placeId == null,
        'items': items.map((item) => item.toJson()).toList(),
      },
      headers: {'x-requestid': requestId},
    );
    final data = response.data;
    final id = data is Map ? data['orderId'] : null;
    return id is num ? id.toInt() : int.tryParse('${id ?? ''}');
  }

  @override
  Future<void> cancelUnpaid(int id) async {
    await _apiClient.put<void>('$id/cancel-unpaid');
  }

  /// Submit a fast order for a menu item using saved preferences or defaults
  @override
  Future<void> submitFastOrder({
    required MenuItem item,
    required String userId,
    required String userName,
    int? placeId,
    int? sessionId,
    UserItemPreference? preference,
  }) async {
    final selectedCustomizations = <SelectedCustomization>[];
    final selectedOptions = <int, List<int>>{};

    // Initialize with defaults first
    for (final customization in item.customizations) {
      final defaults = customization.options
          .where((o) => o.isDefault)
          .map((o) => o.id)
          .toList();
      if (defaults.isNotEmpty) {
        selectedOptions[customization.id] = defaults;
      } else if (customization.isRequired && customization.options.isNotEmpty) {
        selectedOptions[customization.id] = [customization.options.first.id];
      }
    }

    // Apply saved preferences if available
    if (preference != null) {
      final savedByCustomization = <int, List<int>>{};
      for (final option in preference.selectedOptions) {
        savedByCustomization
            .putIfAbsent(option.customizationId, () => [])
            .add(option.optionId);
      }
      for (final customization in item.customizations) {
        final savedOpts = savedByCustomization[customization.id];
        if (savedOpts != null && savedOpts.isNotEmpty) {
          final validOptions = savedOpts
              .where((optionId) =>
                  customization.options.any((o) => o.id == optionId))
              .toList();
          if (validOptions.isNotEmpty) {
            selectedOptions[customization.id] = validOptions;
          }
        }
      }
      // Ensure required customizations have a selection
      for (final customization in item.customizations) {
        if (customization.isRequired) {
          final selected = selectedOptions[customization.id] ?? [];
          if (selected.isEmpty && customization.options.isNotEmpty) {
            selectedOptions[customization.id] = [customization.options.first.id];
          }
        }
      }
    }

    // Build SelectedCustomization list
    for (final customization in item.customizations) {
      final optionIds = selectedOptions[customization.id] ?? [];
      for (final optionId in optionIds) {
        final option =
            customization.options.firstWhere((o) => o.id == optionId);
        selectedCustomizations.add(SelectedCustomization(
          customizationId: customization.id,
          customizationName: customization.name,
          optionId: option.id,
          optionName: option.name,
          priceAdjustment: option.priceAdjustment,
        ));
      }
    }

    final cartItem =
        CartItem.fromMenuItem(item, customizations: selectedCustomizations);

    await createOrder(
      items: [cartItem],
      userId: userId,
      userName: userName,
      requestId: _uuid.v4(),
      placeId: placeId,
      sessionId: sessionId,
    );
  }

  /// Cancel order
  @override
  Future<void> cancelOrder(int id) async {
    await _apiClient.put<dynamic>('$id/cancel');
  }

  /// Rate an order
  @override
  Future<void> rateOrder({
    required int orderId,
    required int ratingValue,
    String? comment,
  }) async {
    await _apiClient.post<void>(
      '$orderId/rating',
      data: {
        'ratingValue': ratingValue,
        if (comment != null && comment.isNotEmpty) 'comment': comment,
      },
      headers: {'x-requestid': _uuid.v4()},
    );
  }
}

/// Provider for order repository
final orderRepositoryProvider = Provider<OrderRepository>((ref) {
  return ApiOrderRepository(ref.watch(ordersApiProvider));
});
