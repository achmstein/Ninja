import 'package:ninja_models/orders.dart';
// An order, its lines, its status and its delivery are ninja_models', shared with the till
export 'package:ninja_models/orders.dart';
export 'package:ninja_models/deliveries.dart';
export 'package:ninja_models/places.dart' show PlaceKind;

/// Paginated orders response
class PaginatedOrders {
  final List<Order> items;
  final int pageIndex;
  final int pageSize;
  final int totalCount;
  final int totalPages;
  final bool hasNextPage;
  final bool hasPreviousPage;

  PaginatedOrders({
    required this.items,
    required this.pageIndex,
    required this.pageSize,
    required this.totalCount,
    required this.totalPages,
    required this.hasNextPage,
    required this.hasPreviousPage,
  });

  factory PaginatedOrders.fromJson(Map<String, dynamic> json) {
    return PaginatedOrders(
      items: (json['items'] as List<dynamic>)
          .map((e) => Order.fromJson(e as Map<String, dynamic>))
          .toList(),
      pageIndex: json['pageIndex'] as int,
      pageSize: json['pageSize'] as int,
      totalCount: json['totalCount'] as int,
      totalPages: json['totalPages'] as int,
      hasNextPage: json['hasNextPage'] as bool,
      hasPreviousPage: json['hasPreviousPage'] as bool,
    );
  }
}
