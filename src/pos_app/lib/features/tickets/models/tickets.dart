import 'package:dio/dio.dart';
import '../../../core/network/sales_exception.dart';

class TicketNotFound implements Exception {
  const TicketNotFound();
}

/// A 400 carries the domain's own words (a rule Sales refused); anything
/// else stays a transport error for the generic toast
Exception asSalesException(DioException e) {
  final data = e.response?.data;
  if (e.response?.statusCode == 400 && data is String && data.isNotEmpty) {
    return SalesException(data);
  }
  if (data is Map && data['title'] is String) {
    return SalesException(data['title'] as String);
  }
  return e;
}
