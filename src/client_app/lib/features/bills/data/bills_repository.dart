import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../../receipts/data/receipt_repository.dart';
import '../models/bill.dart';
export '../models/bills.dart';
export '../providers/bills_providers.dart';

class BillsRepository {
  final ApiClient _apiClient;

  BillsRepository(this._apiClient);

  /// Every ticket the customer is on: open ones whatever their age, and
  /// those closed since [since]
  Future<List<Bill>> getMyBills({required DateTime since}) async {
    final response = await _apiClient.get<List<dynamic>>(
      'mine',
      queryParameters: {'since': since.toUtc().toIso8601String()},
    );
    return (response.data ?? const [])
        .map((e) => Bill.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}

final billsRepositoryProvider = Provider<BillsRepository>(
  (ref) => BillsRepository(ref.read(ticketsApiProvider)),
);
