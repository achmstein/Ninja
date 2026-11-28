import 'dart:async';
import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:uuid/uuid.dart';
import '../../../core/sending/sending.dart';
import '../../catalog/data/catalog_repository.dart';
import '../../customers/data/customer_search_repository.dart';
import '../../orders/data/order_repository.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/pricing.dart';
import '../../tickets/models/ticket_detail.dart';
import '../models/pos_order_request.dart';
import '../models/sale_delivery.dart';
import '../models/sale_line.dart';
import '../providers/sale_provider.dart';

/// The request id a sale goes with. It survives retries of the SAME sale, so
/// a resubmit after a timeout (where the server did take the first attempt)
/// is deduplicated instead of ringing the customer up twice; a new id is only
/// issued when what is sold changes. The web till's charge does the same.
class SaleRequest {
  String? _signature;
  String? _id;

  /// The id for a sale with this [signature] (see [saleSignature])
  String idFor(String signature) {
    if (_id == null || _signature != signature) {
      _signature = signature;
      _id = const Uuid().v4();
    }
    return _id!;
  }

  /// The same sale under a new signature (a caller became a customer): sent
  /// again after a failure, it keeps its id
  void resign(String signature) => _signature = signature;

  /// The sale landed: the next charge is a new request
  void reset() {
    _signature = null;
    _id = null;
  }
}

/// What makes a sale the same sale when it is sent again
String saleSignature(SaleState sale, {required bool delivering}) => json.encode({
      'lines': [
        for (final line in sale.lines)
          [
            line.productId,
            line.quantity,
            line.specialInstructions,
            [for (final c in line.customizations) [c.customizationId, c.optionId]],
          ],
      ],
      'note': sale.note.trim(),
      // Attaching (or removing) a customer makes it a different sale, not a
      // retry of the previous one: a bare name counts too
      'customer': sale.customer?.id ?? sale.customer?.name,
      // And sent somewhere else, another sale again
      'delivery': delivering ? sale.delivery?.toJson() : null,
    });

/// How a customer's items were customized, last line per product winning, so
/// they prefill next time (the customer app saves the same). Empty when
/// nothing on the sale was customized.
List<Map<String, Object>> customerPreferenceItems(List<SaleLine> lines) {
  final byProduct = <int, List<Map<String, int>>>{};
  for (final line in lines) {
    if (line.customizations.isEmpty) continue;
    byProduct[line.productId] = [
      for (final c in line.customizations) {'customizationId': c.customizationId, 'optionId': c.optionId},
    ];
  }
  return [
    for (final entry in byProduct.entries) {'catalogItemId': entry.key, 'selectedOptions': entry.value},
  ];
}

/// A counter sale taken with no network, priced the way Sales will price it
/// when it is replayed (no service charge; VAT by the branch's cached rules),
/// as a bill the settle page can take the money for
TicketDetail offlineCounterTicket(SaleState sale, PricingView pricing, {DateTime? now}) {
  final bill = counterBill(saleTotal(sale.lines), pricing);
  return TicketDetail(
    id: 0,
    type: TicketType.counter,
    label: sale.customer?.name,
    openedAt: now ?? DateTime.now(),
    subtotal: bill.subtotal,
    vat: bill.vat,
    vatRate: pricing.vatRate,
    vatIncluded: pricing.pricesIncludeVat,
    total: bill.total,
    lines: [
      for (final (index, line) in sale.lines.indexed)
        TicketLineView(
          id: index + 1,
          description: line.name,
          details: line.details,
          qty: line.quantity.toDouble(),
          unitPrice: line.price,
          total: line.total,
          customerId: sale.customer?.id,
          customerName: sale.customer?.name,
        ),
    ],
  );
}

/// How placing an order went
sealed class PlaceOutcome {
  const PlaceOutcome();
}

/// Placed; [orderId] is 0 when the server had it already (a retry)
final class OrderPlaced extends PlaceOutcome {
  final int orderId;
  const OrderPlaced(this.orderId);
}

/// The network went: the first sign of it is usually this very call
final class PlaceWentOffline extends PlaceOutcome {
  const PlaceWentOffline();
}

/// The server said no
final class PlaceRefused extends PlaceOutcome {
  final Object error;
  const PlaceRefused(this.error);
}

/// Sending what was rung up, without the screen: rounds and walk-ins through
/// the sending queue (core/sending), deliveries and call-centre orders placed
/// and waited for, a caller made a customer on the way. It returns what
/// happened; the screen says it and decides where to go next.
class SaleChargeService {
  final Ref _ref;

  SaleChargeService(this._ref);

  /// A walk-in's new bill: its lines show at once, faded until the server has
  /// them, on the way to its payment
  void startWalkIn(String requestId, SaleState sale, List<SaleLine> lines) {
    unawaited(_ref.read(sendingProvider.notifier).start(Sending(
          requestId: requestId,
          ticketId: null,
          branchId: _ref.read(selectedBranchIdProvider),
          lines: lines,
          note: sale.note,
          customer: sale.customer,
          startedAt: DateTime.now(),
        )));
  }

  /// One person's part of a round onto an open bill, or nobody's
  Future<SendOutcome> sendRound(int ticketId, List<SaleLine> part, SaleCustomer? who, {required String note}) =>
      _ref.read(sendingProvider.notifier).start(Sending(
            requestId: const Uuid().v4(),
            ticketId: ticketId,
            branchId: _ref.read(selectedBranchIdProvider),
            lines: part,
            note: note,
            customer: who,
            startedAt: DateTime.now(),
          ));

  /// A caller with no account yet becomes a customer as their order goes:
  /// the number is the customer, so the next call finds them, with their
  /// points and what they ordered. A number that already has an account
  /// answers with it. Null when it could not be done (a number that is not
  /// one here, no answer): the order then goes as a guest's, never held up
  /// for this.
  Future<SaleCustomer?> ensureCaller(String name, String phone) async {
    try {
      final result = await _ref
          .read(counterCustomerRepositoryProvider)
          .add(name: name, phone: phone)
          .timeout(const Duration(seconds: 8));
      final user = switch (result) {
        CustomerAdded(:final user) => user,
        CustomerExists(:final existing) => existing,
        CustomerRefused() => null,
      };
      if (user == null) return null;
      return SaleCustomer(
        id: user.id,
        name: user.displayName.isNotEmpty ? user.displayName : name,
        phone: user.phoneNumber ?? phone,
        addedAtCounter: user.addedAtCounter,
      );
    } catch (_) {
      return null;
    }
  }

  /// A delivery or a call-centre order, placed and waited for. Placed, the
  /// customer's customizations are remembered for next time, the way the
  /// customer app does (fire and forget).
  Future<PlaceOutcome> place({
    required List<SaleLine> lines,
    required List<SaleLine> remembered,
    required String note,
    required SaleCustomer? customer,
    required SaleDelivery? delivery,
    required String requestId,
  }) async {
    try {
      final orderId = await _ref.read(orderRepositoryProvider).createPosOrder(
            PosOrderRequest(lines: lines, note: note, customer: customer, delivery: delivery),
            requestId: requestId,
          );
      _saveCustomerPreferences(customer?.id, remembered);
      return OrderPlaced(orderId);
    } catch (e) {
      if (NetworkStatus.isConnectionError(e)) {
        networkStatus.reportFailure();
        return const PlaceWentOffline();
      }
      return PlaceRefused(e);
    }
  }

  void _saveCustomerPreferences(String? customerId, List<SaleLine> lines) {
    if (customerId == null || customerId.isEmpty) return;
    final items = customerPreferenceItems(lines);
    if (items.isEmpty) return;
    unawaited(_ref.read(catalogRepositoryProvider).saveCustomerPreferences(customerId, items));
  }
}

final saleChargeServiceProvider = Provider<SaleChargeService>(SaleChargeService.new);
