import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/sale_line.dart';
import '../models/price_check.dart';
export '../models/price_check.dart';

/// Asks Catalog what the cart costs at another branch now, and what it ran
/// out of, before the till sends a phone delivery there: the same pricing that
/// branch's order check uses, so an order sent at these prices goes through.
/// The branch is in the body: the till asks about a branch it does not work at.
class PriceCheckRepository {
  final ApiClient _catalog;

  PriceCheckRepository(this._catalog);

  Future<PriceReview> check(int branchId, List<SaleLine> lines) async {
    final response = await _catalog.post<Map<String, dynamic>>('price-check', data: {
      'branchId': branchId,
      'lines': priceCheckLines(lines),
    });
    final results = [
      for (final e in (response.data?['lines'] as List<dynamic>? ?? const <dynamic>[]))
        PriceCheckResult.fromJson((e as Map).cast<String, dynamic>()),
    ];
    return reviewPriceCheck(lines, results);
  }
}

final priceCheckRepositoryProvider = Provider<PriceCheckRepository>(
  (ref) => PriceCheckRepository(ref.read(catalogApiProvider)),
);
