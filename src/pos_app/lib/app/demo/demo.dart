import 'dart:io';
import '../../features/catalog/models/catalog_item.dart';
import '../../features/catalog/data/catalog_repository.dart';
import '../../features/customers/data/customer_search_repository.dart';
import '../../features/orders/models/order.dart';
import '../../features/orders/data/order_repository.dart';
import '../../features/places/models/place.dart';
import '../../features/places/data/place_repository.dart';
import '../../features/sale/models/pos_order_request.dart';
import '../../features/service_requests/models/service_request.dart';
import '../../features/service_requests/data/service_requests_repository.dart';
import '../../features/shifts/models/shift.dart';
import '../../features/shifts/data/shifts_repository.dart';
import '../../features/shifts/data/till_picks_repository.dart';
import '../../features/tables/models/dining_table.dart';
import '../../features/tables/data/tables_repository.dart';
import '../../features/tickets/models/enums.dart';
import '../../features/tickets/models/move_lines.dart';
import '../../features/tickets/models/open_ticket.dart';
import '../../features/tickets/models/pricing.dart';
import '../../features/tickets/models/refund.dart';
import '../../features/tickets/models/settle.dart';
import '../../features/tickets/models/settled_ticket_summary.dart';
import '../../features/tickets/models/tab_payment.dart';
import '../../features/tickets/models/ticket_detail.dart';
import '../../features/tickets/models/ticket_summary.dart';
import '../../features/tickets/data/tickets_repository.dart';
import '../../features/tickets/data/online_payments_repository.dart';
import '../../features/deliveries/models/delivery_order.dart';
import '../../features/deliveries/providers/deliveries_provider.dart';
import '../../features/tickets/models/online_payment.dart';
import 'package:ninja_app_core/brand/brand_repository.dart';
import 'package:ninja_app_core/brand/tenant_brand.dart';
import 'package:ninja_app_core/models/branch.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/data/branch_repository.dart';
import '../../core/auth/auth_service.dart';
import '../../core/data/branch_settings_repository.dart';

/// Design-time mode: `flutter run --dart-define=POS_DEMO=true`.
///
/// No Keycloak, no backend — a signed-in cashier, one branch and a floor of
/// sample bills, so the screens can be compared against pos_web (and shot
/// for the store listing) on any tablet. Nothing here ships in a release
/// build unless the define is passed.
const bool kDemoMode = bool.fromEnvironment('POS_DEMO');

/// `--dart-define=POS_DEMO_LOCALE=ar` starts the demo in Arabic, so both
/// languages can be captured without touching the settings menu.
const String kDemoLocale = String.fromEnvironment('POS_DEMO_LOCALE');

/// `--dart-define=POS_DEMO_OFFLINE=true` makes the demo's order call fail
/// like a dead network, so the offline sale path can be walked on a tablet.
const bool kDemoOffline = bool.fromEnvironment('POS_DEMO_OFFLINE');

// flutter_riverpod 3 does not export the `Override` type by name, so the
// list's type is inferred from its elements instead of being spelled out.
final _demoTickets = _DemoTicketsRepository();
final _demoPlaces = _DemoPlaceRepository();

final demoOverrides = [
  authServiceProvider.overrideWith(_DemoAuthService.new),
  tenantRepositoryProvider.overrideWithValue(_DemoTenantRepository()),
  branchRepositoryProvider.overrideWithValue(_DemoBranchRepository()),
  branchSettingsRepositoryProvider.overrideWithValue(_DemoBranchSettingsRepository()),
  ticketsRepositoryProvider.overrideWithValue(_demoTickets),
  onlinePaymentsRepositoryProvider.overrideWithValue(_DemoOnlinePaymentsRepository()),
  catalogRepositoryProvider.overrideWithValue(_DemoCatalogRepository()),
  orderRepositoryProvider.overrideWithValue(_DemoOrderRepository(_demoTickets)),
  tablesRepositoryProvider.overrideWithValue(_DemoTablesRepository()),
  shiftsRepositoryProvider.overrideWithValue(_DemoShiftsRepository()),
  tillPicksRepositoryProvider.overrideWithValue(_DemoTillPicksRepository()),
  serviceRequestsRepositoryProvider.overrideWithValue(_DemoServiceRequestsRepository()),
  placeRepositoryProvider.overrideWithValue(_demoPlaces),
  customerSearchRepositoryProvider.overrideWithValue(_DemoCustomerSearchService()),
  // The demo branch delivers, so the sale pad offers a rider beside the customer
  tillDeliveryTermsProvider.overrideWith((ref) async => const TillDeliveryQuote(delivers: true, fee: 20)),
];

class _DemoAuthService extends AuthService {
  @override
  AuthState build() => const AuthState(
        isInitializing: false,
        isAuthenticated: true,
        mayUseApp: true,
        isOwner: true,
        userId: 'demo',
        name: 'Demo Cashier',
        roles: ['Cashier'],
        branches: [1, 2],
      );

  @override
  Future<void> initialize() async {}

  @override
  Future<bool> refreshToken() async => true;

  @override
  Future<void> signOut() async {}
}

/// The brand the demo runs under: a name in both languages, no logo, no
/// color, every feature on
class _DemoTenantRepository implements TenantRepository {
  @override
  Future<TenantBrand> getBrand() async => TenantBrand(
        name: LocalizedText.parse({'en': 'Chillax', 'ar': 'تشيلاكس'}),
        // `--dart-define=POS_DEMO_COMPACT=true` shows the long-menu till: text tiles, categories down the side
        tillItems: const bool.fromEnvironment('POS_DEMO_COMPACT') ? 'compact' : 'photos',
      );
}

class _DemoBranchRepository implements BranchRepository {
  @override
  Future<List<Branch>> getBranches() async => [
        Branch(
          id: 1,
          name: LocalizedText.parse({'en': 'Downtown', 'ar': 'وسط البلد'}),
          isActive: true,
          displayOrder: 0,
        ),
        Branch(
          id: 2,
          name: LocalizedText.parse({'en': 'New Cairo', 'ar': 'القاهرة الجديدة'}),
          isActive: true,
          displayOrder: 1,
        ),
      ];
}

/// The demo's switches flip nowhere: the branch answers as it was
class _DemoBranchSettingsRepository implements BranchSettingsRepository {
  @override
  Future<Branch> updateBranchSettings(int id, Map<String, dynamic> data) async =>
      (await _DemoBranchRepository().getBranches()).firstWhere((b) => b.id == id);
}

/// Nobody pays from their phone in the demo business
class _DemoOnlinePaymentsRepository implements OnlinePaymentsRepository {
  @override
  Future<List<OnlinePaymentView>> list(int ticketId) async => const [];

  @override
  Future<bool> refund(String key) async => true;

  @override
  Future<void> cancel(String key) async {}
}

class _DemoTicketsRepository implements TicketsRepository {
  final Map<int, TicketDetail> _tickets = {
    for (final t in _sampleTickets) t.id: t,
  };
  int _nextReceipt = 1042;

  @override
  Future<List<TicketSummary>> getOpenTickets() async => [
        for (final t in _tickets.values)
          if (t.isOpen)
            TicketSummary(
              id: t.id,
              type: t.type,
              sessionId: t.sessionId,
              placeId: t.placeId,
              locationName: t.locationName,
              label: t.label,
              lineCount: t.lines.length,
              total: t.total,
              openedAt: t.openedAt,
              lastActivityAt: t.openedAt,
            ),
      ];

  @override
  Future<TicketDetail> getTicket(int id) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    return ticket;
  }

  final Map<int, int> _ticketByOrder = {};
  int _nextOrder = 5000;
  int _nextLine = 100;

  @override
  Future<List<SettledTicketSummary>> getSettledTickets({int pageIndex = 0, int pageSize = 50, int? receiptNumber}) async {
    final settled = _tickets.values.where((t) => t.isSettled && (receiptNumber == null || t.receiptNumber == receiptNumber)).toList()
      ..sort((a, b) => (b.receiptNumber ?? 0).compareTo(a.receiptNumber ?? 0));
    return [
      for (final t in settled.skip(pageIndex * pageSize).take(pageSize))
        SettledTicketSummary(
          id: t.id,
          receiptNumber: t.receiptNumber ?? 0,
          type: t.type,
          locationName: t.locationName,
          label: t.label,
          settledAt: t.settledAt,
          total: t.total,
          refundedTotal: t.refundedTotal,
        ),
    ];
  }

  @override
  Future<PricingView> getPricing(int branchId) async => const PricingView(vatRate: 0.14, pricesIncludeVat: true);

  @override
  Future<int?> getTicketByOrder(int orderId) async => _ticketByOrder[orderId];

  /// What `POST /api/orders/pos` does end to end: the order's lines land on
  /// the named bill, or on a fresh counter one
  int placeOrder(PosOrderRequest request) {
    final orderId = _nextOrder++;
    final lines = [
      for (final line in request.lines)
        TicketLineView(
          id: _nextLine++,
          orderId: orderId,
          description: line.name,
          details: line.details,
          qty: line.quantity.toDouble(),
          unitPrice: line.price,
          total: line.total,
          customerId: request.customer?.id,
          customerName: request.customer?.name,
        ),
    ];
    final target = request.ticketId == null ? null : _tickets[request.ticketId!];
    final id = target?.id ?? (_tickets.keys.fold(100, (m, k) => k > m ? k : m) + 1);
    final all = [...?target?.lines, ...lines];
    final total = all.fold<double>(0, (sum, l) => sum + l.total);
    _tickets[id] = TicketDetail(
      id: id,
      type: target?.type ?? TicketType.counter,
      placeId: target?.placeId,
      locationName: target?.locationName,
      label: target?.label ?? request.customer?.name,
      openedAt: target?.openedAt ?? DateTime.now(),
      subtotal: total,
      total: total,
      lines: all,
    );
    _ticketByOrder[orderId] = id;
    return orderId;
  }

  @override
  Future<int> openTicket(OpenTicketRequest request, {String? requestId}) async {
    final id = _tickets.keys.fold(100, (m, k) => k > m ? k : m) + 1;
    _tickets[id] = TicketDetail(
      id: id,
      type: request.type,
      placeId: request.placeId,
      locationName: request.placeId == null ? null : _demoPlaces._place(request.placeId!).name,
      label: request.label,
      openedAt: DateTime.now(),
    );
    return id;
  }

  @override
  Future<void> discard(int id, {String? requestId}) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    if (ticket.lines.isNotEmpty) throw const SalesException('Only an empty ticket can be discarded.');
    _tickets.remove(id);
  }

  @override
  Future<int> moveLines(int id, MoveLinesRequest request, {String? requestId}) async {
    final source = _tickets[id];
    if (source == null) throw const TicketNotFound();
    final moving = source.lines.where((l) => request.lineIds.contains(l.id)).toList();
    final staying = source.lines.where((l) => !request.lineIds.contains(l.id)).toList();
    final target = switch (request.target) {
      MoveToTicket(:final ticketId) => _tickets[ticketId] ?? (throw const TicketNotFound()),
      MoveToCounter(:final label) => TicketDetail(id: _nextTicketId(), type: TicketType.counter, label: label, openedAt: DateTime.now()),
      MoveToTable(:final placeId) =>
        TicketDetail(id: _nextTicketId(), type: TicketType.table, placeId: placeId, locationName: _demoPlaces._place(placeId).name, openedAt: DateTime.now()),
      MoveToSplit() => TicketDetail(
          id: _nextTicketId(),
          type: source.type,
          placeId: source.placeId,
          locationName: source.locationName,
          label: source.label,
          openedAt: DateTime.now(),
        ),
    };
    _tickets[id] = _withLines(source, staying);
    _tickets[target.id] = _withLines(target, [...target.lines, ...moving]);
    return target.id;
  }

  @override
  Future<void> assignLinesCustomer(int id,
      {required List<int> lineIds, String? customerId, required String customerName, String? requestId}) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    _tickets[id] = _withLines(ticket, [
      for (final l in ticket.lines)
        if (lineIds.contains(l.id))
          TicketLineView(
            id: l.id,
            source: l.source,
            orderId: l.orderId,
            description: l.description,
            details: l.details,
            qty: l.qty,
            unitPrice: l.unitPrice,
            discount: l.discount,
            total: l.total,
            customerId: customerId,
            customerName: customerName,
          )
        else
          l,
    ]);
  }

  @override
  Future<void> voidTicket(int id, String reason, {String? requestId, String? stockDisposition}) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    if (!ticket.isOpen) throw const SalesException('Only an open ticket can be voided.');
    _tickets[id] = TicketDetail(
      id: ticket.id,
      type: ticket.type,
      status: TicketStatus.voided,
      placeId: ticket.placeId,
      locationName: ticket.locationName,
      label: ticket.label,
      openedAt: ticket.openedAt,
      voidedAt: DateTime.now(),
      voidedBy: 'Demo Cashier',
      voidReason: reason,
      subtotal: ticket.subtotal,
      total: ticket.total,
      lines: ticket.lines,
    );
  }

  @override
  Future<void> cancelLines(int id, CancelLinesRequest request, {String? requestId}) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    if (!ticket.isOpen) throw const SalesException('Only an open bill can have items cancelled.');
    final wanted = {for (final line in request.lines) line.lineId: line.qty};
    if (cancelsEverything(ticket.lines, wanted)) {
      throw const SalesException('That is everything on the bill — void the bill instead.');
    }
    _tickets[id] = _withLines(ticket, [
      for (final line in ticket.lines)
        if (wanted[line.id] case final qty?)
          TicketLineView(
            id: line.id,
            source: line.source,
            orderId: line.orderId,
            description: line.description,
            details: line.details,
            qty: line.qty - qty,
            unitPrice: line.unitPrice,
            total: (line.qty - qty) * line.unitPrice,
            customerId: line.customerId,
            customerName: line.customerName,
            guestId: line.guestId,
            cancelledQty: line.cancelledQty + qty,
            cancelReason: request.reason,
            cancelledBy: 'Demo Cashier',
            cancelledAt: DateTime.now(),
          )
        else
          line,
    ]);
  }

  @override
  Future<void> applyDiscount(int id, {double? rate, double? amount, required String reason, String? requestId}) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    if (!ticket.isOpen) throw const SalesException('Only an open ticket can be discounted.');
    if (reason.trim().isEmpty) throw const SalesException('A discount needs a reason.');
    if ((rate == null) == (amount == null)) throw const SalesException('A discount is a percent or an amount, not both.');
    final money = rate != null ? (ticket.subtotal * rate * 100).roundToDouble() / 100 : amount!;
    if (money > ticket.subtotal) throw const SalesException('A discount cannot exceed the bill.');
    _tickets[id] = _withDiscount(ticket, discount: money, rate: rate, reason: reason.trim());
  }

  @override
  Future<void> removeDiscount(int id) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    _tickets[id] = _withDiscount(ticket, discount: 0, rate: null, reason: null);
  }

  static TicketDetail _withDiscount(TicketDetail t, {required double discount, double? rate, String? reason}) =>
      TicketDetail(
        id: t.id,
        type: t.type,
        status: t.status,
        placeId: t.placeId,
        locationName: t.locationName,
        label: t.label,
        openedAt: t.openedAt,
        subtotal: t.subtotal,
        discount: discount,
        discountRate: rate,
        discountReason: reason,
        discountBy: reason == null ? null : 'Demo Cashier',
        total: t.subtotal - discount,
        lines: t.lines,
      );

  int _nextRefund = 7;

  int _nextTabPayment = 1;

  @override
  Future<TabPaymentResult> recordTabPayment(TabPaymentRequest request, {String? requestId}) async {
    if (request.tender == PaymentTender.account) throw const SalesException('A tab cannot be paid with itself.');
    if (request.amount <= 0) throw const SalesException('A tab payment must be a positive amount.');
    return TabPaymentResult(id: _nextTabPayment, number: _nextTabPayment++);
  }

  @override
  Future<RefundResult> refund(int id, RefundRequest request, {String? requestId}) async {
    final ticket = _tickets[id];
    if (ticket == null) throw const TicketNotFound();
    if (!ticket.isSettled) throw const SalesException('Only a settled ticket can be refunded.');
    var amount = 0.0;
    final lines = <RefundLineView>[];
    for (final r in request.lines) {
      final line = ticket.lines.firstWhere((l) => l.id == r.lineId);
      final part = line.total * r.qty / line.qty;
      amount += part;
      lines.add(RefundLineView(ticketLineId: line.id, description: line.description, qty: r.qty, amount: part));
    }
    final number = _nextRefund++;
    _tickets[id] = TicketDetail(
      id: ticket.id,
      type: ticket.type,
      status: ticket.status,
      placeId: ticket.placeId,
      locationName: ticket.locationName,
      label: ticket.label,
      openedAt: ticket.openedAt,
      settledAt: ticket.settledAt,
      settledBy: ticket.settledBy,
      receiptNumber: ticket.receiptNumber,
      subtotal: ticket.subtotal,
      total: ticket.total,
      refundedTotal: ticket.refundedTotal + amount,
      change: ticket.change,
      lines: ticket.lines,
      payments: ticket.payments,
      refunds: [
        ...ticket.refunds,
        RefundView(
          id: number,
          number: number,
          amount: amount,
          reason: request.reason,
          tender: request.tender,
          customerName: request.customerName,
          refundedBy: 'Demo Owner',
          refundedAt: DateTime.now(),
          lines: lines,
        ),
      ],
    );
    return RefundResult(number: number, amount: amount);
  }

  @override
  Future<void> changePaymentTender(int ticketId, int paymentId, PaymentTender tender, {String? requestId}) async {
    final ticket = _tickets[ticketId];
    if (ticket == null) throw const TicketNotFound();
    if (!ticket.isSettled) throw const SalesException("Only a settled bill's payment can change method.");
    if (ticket.refunds.isNotEmpty) throw const SalesException("A bill with a refund cannot change a payment's method.");
    final payment = ticket.payments.where((p) => p.id == paymentId).firstOrNull;
    if (payment == null) throw const TicketNotFound();
    if (!payment.canChangeTender || payment.tender == tender) throw const SalesException('That payment cannot change to this method.');
    _tickets[ticketId] = TicketDetail(
      id: ticket.id,
      type: ticket.type,
      status: ticket.status,
      placeId: ticket.placeId,
      locationName: ticket.locationName,
      label: ticket.label,
      openedAt: ticket.openedAt,
      settledAt: ticket.settledAt,
      settledBy: ticket.settledBy,
      receiptNumber: ticket.receiptNumber,
      subtotal: ticket.subtotal,
      total: ticket.total,
      refundedTotal: ticket.refundedTotal,
      change: ticket.change,
      lines: ticket.lines,
      payments: [
        for (final p in ticket.payments)
          p.id != paymentId
              ? p
              : PaymentView(
                  id: p.id,
                  tender: tender,
                  amount: p.amount,
                  customerId: p.customerId,
                  customerName: p.customerName,
                  recordedAt: p.recordedAt,
                  tenderChangedFrom: p.tenderChangedFrom ?? p.tender,
                  tenderChangedBy: 'Demo Owner',
                  tenderChangedAt: DateTime.now(),
                ),
      ],
      refunds: ticket.refunds,
    );
  }

  int _nextTicketId() => _tickets.keys.fold(100, (m, k) => k > m ? k : m) + 1;

  static TicketDetail _withLines(TicketDetail t, List<TicketLineView> lines) {
    final total = lines.fold<double>(0, (s, l) => s + l.total);
    return TicketDetail(
      id: t.id,
      type: t.type,
      status: t.status,
      sessionId: t.sessionId,
      placeId: t.placeId,
      locationName: t.locationName,
      label: t.label,
      openedAt: t.openedAt,
      subtotal: total,
      total: total,
      lines: lines,
    );
  }

  @override
  Future<SettleResult> settle(int id, SettleRequest request, {String? requestId}) async {
    final ticket = _tickets[id];
    if (ticket == null || !ticket.isOpen) throw const SalesException('This bill is no longer open.');
    // What was taken earlier in parts counts towards the bill
    final paid = request.payments.fold<double>(0, (s, p) => s + p.amount) + ticket.partPaid;
    if (paid < ticket.total) throw const SalesException('The payments do not cover the bill.');
    final receiptNumber = _nextReceipt++;
    _tickets[id] = TicketDetail(
      id: ticket.id,
      type: ticket.type,
      status: TicketStatus.settled,
      locationName: ticket.locationName,
      label: ticket.label,
      openedAt: ticket.openedAt,
      settledAt: DateTime.now(),
      settledBy: 'Demo Cashier',
      receiptNumber: receiptNumber,
      subtotal: ticket.subtotal,
      total: ticket.total,
      change: paid - ticket.total,
      lines: ticket.lines,
      payments: [
        for (final (index, p) in request.payments.indexed)
          PaymentView(id: index + 1, tender: p.tender, amount: p.amount, customerName: p.customerName, recordedAt: DateTime.now()),
        for (final (index, p) in ticket.partPayments.indexed)
          PaymentView(
            id: request.payments.length + index + 1,
            tender: p.tender,
            amount: p.amount,
            customerName: p.payerName,
            recordedAt: p.recordedAt,
            partPaymentId: p.id,
          ),
      ],
    );
    return SettleResult(receiptNumber: receiptNumber, change: paid - ticket.total);
  }

  int _nextPartPayment = 1;

  @override
  Future<PartPaymentResult> takePartPayment(
    int ticketId, {
    required PaymentTender tender,
    required double amount,
    String? payerName,
    List<int> lineIds = const [],
    String? requestId,
  }) async {
    final ticket = _tickets[ticketId];
    if (ticket == null || !ticket.isOpen) throw const SalesException('This bill is no longer open.');
    if (amount <= 0) throw const SalesException('A part payment must be a positive amount.');
    if (amount >= ticket.total - ticket.partPaid) {
      throw const SalesException('That pays the bill in full: settle it instead.');
    }
    final part = PartPayment(
      id: _nextPartPayment++,
      tender: tender,
      amount: amount,
      payerName: payerName,
      lineIds: lineIds,
      recordedBy: 'Demo Cashier',
      recordedAt: DateTime.now(),
    );
    return _withParts(ticket, [...ticket.partPayments, part], [part.id]);
  }

  @override
  Future<PartPaymentResult> returnPartPayment(int ticketId, int partPaymentId, {String? requestId}) async {
    final ticket = _tickets[ticketId];
    if (ticket == null || !ticket.isOpen) throw const SalesException('This bill is no longer open.');
    if (!ticket.partPayments.any((p) => p.id == partPaymentId)) throw const TicketNotFound();
    return _withParts(ticket, ticket.partPayments.where((p) => p.id != partPaymentId).toList(), [partPaymentId]);
  }

  /// The open bill with these part payments on it: their sum off what is
  /// left, and the lines they paid for marked paid
  PartPaymentResult _withParts(TicketDetail t, List<PartPayment> parts, List<int> changed) {
    final paidLines = {for (final p in parts) ...p.lineIds};
    final partPaid = parts.fold<double>(0, (s, p) => s + p.amount);
    _tickets[t.id] = TicketDetail(
      id: t.id,
      type: t.type,
      status: t.status,
      sessionId: t.sessionId,
      placeId: t.placeId,
      locationName: t.locationName,
      label: t.label,
      openedAt: t.openedAt,
      subtotal: t.subtotal,
      discount: t.discount,
      discountRate: t.discountRate,
      discountReason: t.discountReason,
      discountBy: t.discountBy,
      total: t.total,
      lines: [
        for (final l in t.lines)
          TicketLineView(
            id: l.id,
            source: l.source,
            orderId: l.orderId,
            description: l.description,
            details: l.details,
            qty: l.qty,
            unitPrice: l.unitPrice,
            discount: l.discount,
            total: l.total,
            customerId: l.customerId,
            customerName: l.customerName,
            guestId: l.guestId,
            paid: paidLines.contains(l.id),
          ),
      ],
      partPayments: parts,
      partPaid: partPaid,
    );
    return PartPaymentResult(partPaymentIds: changed, paid: partPaid, remaining: t.total - partPaid);
  }
}


class _DemoOrderRepository implements OrderRepository {
  final _DemoTicketsRepository tickets;
  _DemoOrderRepository(this.tickets);

  // The demo has no kitchen printers: nothing to print again
  @override
  Future<void> reprintTickets(int orderId) async {}

  final List<Order> _pending = [
    Order(
      id: 3117,
      userName: 'Mariam',
      date: _now.subtract(const Duration(minutes: 4)),
      status: OrderStatus.submitted,
      total: 115,
      placeId: 25,
      placeName: _lt('Table 5', 'طاولة 5'),
      customerNote: 'No ice please',
      items: [
        OrderItem(productId: 6, productName: _lt('Iced Americano', 'أمريكانو مثلج'), unitPrice: 45, units: 1),
        OrderItem(productId: 10, productName: _lt('Cheesecake', 'تشيز كيك'), unitPrice: 65, units: 1, specialInstructions: 'Extra fork'),
      ],
    ),
    Order(
      id: 3118,
      date: _now.subtract(const Duration(minutes: 1)),
      status: OrderStatus.submitted,
      total: 110,
      sessionId: 7,
      placeId: 3,
      placeKind: PlaceKind.room,
      placeName: _lt('Room 3', 'غرفة 3'),
      guestPhone: '0100 123 4567',
      items: [OrderItem(productId: 1, productName: _lt('Latte', 'لاتيه'), unitPrice: 55, units: 2, customizationsDescription: _lt('Large', 'كبير'))],
    ),
  ];

  @override
  Future<List<Order>> getPendingOrders() async => List.of(_pending);

  @override
  Future<bool> confirmOrder(int orderId, {String? requestId}) async {
    final order = _pending.where((o) => o.id == orderId).firstOrNull;
    if (order == null) return false;
    _pending.remove(order);
    // Confirmed, the lines land on the table's or session's bill
    final target = tickets._tickets.values.where((t) => t.isOpen && (order.sessionId != null ? t.sessionId == order.sessionId : order.placeId != null && t.placeId == order.placeId)).firstOrNull;
    if (target != null) {
      tickets._tickets[target.id] = _DemoTicketsRepository._withLines(target, [
        ...target.lines,
        for (final item in order.items)
          TicketLineView(
            id: tickets._nextLine++,
            orderId: order.id,
            description: item.productName,
            details: item.customizationsDescription,
            qty: item.units.toDouble(),
            unitPrice: item.unitPrice,
            total: item.unitPrice * item.units,
            customerName: order.userName,
          ),
      ]);
    }
    return true;
  }

  @override
  Future<bool> cancelOrder(int orderId, {String? requestId, String? platformReason, String? stockDisposition}) async {
    _pending.removeWhere((o) => o.id == orderId);
    return true;
  }

  @override
  Future<bool> rejectGuestOrder(int orderId, {String? requestId}) async {
    _pending.removeWhere((o) => o.id == orderId);
    return true;
  }

  @override
  Future<Order> getOrderDetails(int orderId) async => _pending.firstWhere((o) => o.id == orderId);

  @override
  Future<int> createPosOrder(PosOrderRequest request, {required String requestId}) async {
    await Future<void>.delayed(const Duration(milliseconds: 600));
    if (kDemoOffline) throw const SocketException('demo: the network is down');
    return tickets.placeOrder(request);
  }

  @override
  Future<void> assignOrderCustomer(int orderId,
      {String? customerUserId, required String customerName, String? requestId}) async {}
}

class _DemoShiftsRepository implements ShiftsRepository {
  ShiftView? _current;
  final List<ShiftView> _closed = [
    ShiftView(
      id: 41,
      status: 'Closed',
      openedAt: _now.subtract(const Duration(days: 1, hours: 9)),
      openedBy: 'Sara',
      openingFloat: 500,
      closedAt: _now.subtract(const Duration(days: 1)),
      closedBy: 'Sara',
      // The figures add up the way the server's do: the tenders (cash after
      // change) make the gross; the drawer is float 500 + cash 1900 + tab
      // cash 150 + pay-in 200 − pay-out 300 − cash refund 50 = 2400
      closingCount: 2380,
      expectedCash: 2400,
      overShort: -20,
      adjustedOverShort: -20,
      movements: [
        CashMovementView(
            type: CashMovementType.payIn, amount: 200, reason: 'Change float top-up', recordedBy: 'Sara', recordedAt: _now.subtract(const Duration(days: 1, hours: 8))),
        CashMovementView(
            type: CashMovementType.payOut, amount: 300, reason: 'Milk supplier', recordedBy: 'Sara', recordedAt: _now.subtract(const Duration(days: 1, hours: 4))),
      ],
      ticketsSettled: 38,
      salesTotal: 4210,
      grossSales: 4210,
      netSales: 4160,
      discounts: 85,
      billDiscounts: 60,
      lineDiscounts: 25,
      tenderTotals: const [
        TenderTotal(tender: PaymentTender.cash, amount: 1900, count: 21, tendered: 2045),
        TenderTotal(tender: PaymentTender.card, amount: 1710, count: 14),
        TenderTotal(tender: PaymentTender.instaPay, amount: 600, count: 3),
      ],
      cashTendered: 2045,
      changeGiven: 145,
      refundsTotal: 50,
      cashRefunds: 50,
      payInsTotal: 200,
      payOutsTotal: 300,
      tabPaymentsTotal: 150,
      cashTabPayments: 150,
      tabPaymentTenderTotals: const [TenderTotal(tender: PaymentTender.cash, amount: 150, count: 1)],
      expectedInDrawer: 2400,
    ),
  ];
  int _nextId = 42;

  @override
  Future<int> openShift(double openingFloat, {String? requestId}) async {
    if (_current != null) throw const SalesException('A shift is already open.');
    _current = ShiftView(
      id: _nextId++,
      openedAt: DateTime.now(),
      openedBy: 'Demo Cashier',
      openingFloat: openingFloat,
      expectedInDrawer: openingFloat,
    );
    return _current!.id;
  }

  @override
  Future<ShiftView?> getCurrentShift() async => _current;

  @override
  Future<ShiftView> getShift(int id) async {
    if (_current?.id == id) return _current!;
    return _closed.firstWhere((s) => s.id == id, orElse: () => throw const ShiftNotFound());
  }

  @override
  Future<List<ShiftView>> getClosedShifts({int pageIndex = 0, int pageSize = 20}) async =>
      _closed.skip(pageIndex * pageSize).take(pageSize).toList();

  @override
  Future<void> addMovement(int id, CashMovementRequest request, {String? requestId}) async {
    final shift = _current;
    if (shift == null || shift.id != id) throw const SalesException('That shift is not open.');
    final delta = request.type == CashMovementType.payOut ? -request.amount : request.amount;
    _current = _copy(shift,
        movements: [
          ...shift.movements,
          CashMovementView(type: request.type, amount: request.amount, reason: request.reason, recordedBy: 'Demo Cashier', recordedAt: DateTime.now()),
        ],
        payInsTotal: shift.payInsTotal + (delta > 0 ? request.amount : 0),
        payOutsTotal: shift.payOutsTotal + (delta < 0 ? request.amount : 0),
        expectedInDrawer: shift.expectedInDrawer + delta);
  }

  @override
  Future<ShiftView> closeShift(int id, double closingCount, {String? requestId}) async {
    final shift = _current;
    if (shift == null || shift.id != id) throw const SalesException('That shift is not open.');
    final z = _copy(shift,
        status: 'Closed',
        closedAt: DateTime.now(),
        closedBy: 'Demo Cashier',
        closingCount: closingCount,
        expectedCash: shift.expectedInDrawer,
        overShort: closingCount - shift.expectedInDrawer,
        adjustedOverShort: closingCount - shift.expectedInDrawer);
    _closed.insert(0, z);
    _current = null;
    return z;
  }

  static ShiftView _copy(
    ShiftView s, {
    String? status,
    DateTime? closedAt,
    String? closedBy,
    double? closingCount,
    double? expectedCash,
    double? overShort,
    double? adjustedOverShort,
    List<CashMovementView>? movements,
    double? payInsTotal,
    double? payOutsTotal,
    double? expectedInDrawer,
  }) =>
      ShiftView(
        id: s.id,
        status: status ?? s.status,
        openedAt: s.openedAt,
        openedBy: s.openedBy,
        openingFloat: s.openingFloat,
        closedAt: closedAt ?? s.closedAt,
        closedBy: closedBy ?? s.closedBy,
        closingCount: closingCount ?? s.closingCount,
        expectedCash: expectedCash ?? s.expectedCash,
        overShort: overShort ?? s.overShort,
        movements: movements ?? s.movements,
        ticketsSettled: s.ticketsSettled,
        salesTotal: s.salesTotal,
        grossSales: s.grossSales,
        netSales: s.netSales,
        netSalesExVat: s.netSalesExVat,
        vat: s.vat,
        vatAdded: s.vatAdded,
        refundVat: s.refundVat,
        tenderTotals: s.tenderTotals,
        cashTendered: s.cashTendered,
        changeGiven: s.changeGiven,
        refundsTotal: s.refundsTotal,
        discounts: s.discounts,
        billDiscounts: s.billDiscounts,
        lineDiscounts: s.lineDiscounts,
        loyaltyAndPromo: s.loyaltyAndPromo,
        cashRefunds: s.cashRefunds,
        payInsTotal: payInsTotal ?? s.payInsTotal,
        payOutsTotal: payOutsTotal ?? s.payOutsTotal,
        tabPaymentsTotal: s.tabPaymentsTotal,
        cashTabPayments: s.cashTabPayments,
        tabPaymentTenderTotals: s.tabPaymentTenderTotals,
        expectedInDrawer: expectedInDrawer ?? s.expectedInDrawer,
        lateCash: s.lateCash,
        adjustedOverShort: adjustedOverShort ?? s.adjustedOverShort,
      );
}

class _DemoPlaceRepository implements PlaceRepository {
  static final _roomTariff = [
    RateOption(code: 'single', name: _lt('Single', 'فردي'), hourlyRate: 60),
    RateOption(code: 'multi', name: _lt('Multi', 'جماعي'), hourlyRate: 90),
  ];
  static final _vipTariff = [
    RateOption(code: 'single', name: _lt('Single', 'فردي'), hourlyRate: 80),
    RateOption(code: 'multi', name: _lt('Multi', 'جماعي'), hourlyRate: 120),
  ];
  static final _tableTariff = [RateOption(code: 'standard', name: _lt('Standard', 'عادي'), hourlyRate: 40)];

  final List<Place> _places = [
    Place(id: 1, name: _lt('Room 1', 'غرفة 1'), status: PlaceStatus.available, options: _roomTariff),
    Place(id: 2, name: _lt('Room 2', 'غرفة 2'), status: PlaceStatus.held, options: _roomTariff),
    Place(id: 3, name: _lt('Room 3', 'غرفة 3'), status: PlaceStatus.occupied, options: _vipTariff),
    Place(id: 4, name: _lt('Room 4', 'غرفة 4'), status: PlaceStatus.outOfService, options: _roomTariff),
    for (var n = 1; n <= 3; n++)
      Place(id: 20 + n, kind: PlaceKind.table, name: _lt('Table $n', 'طاولة $n'), status: PlaceStatus.available),
    // Table 4 runs a clock, at one rate
    Place(id: 24, kind: PlaceKind.table, name: _lt('Table 4', 'طاولة 4'), status: PlaceStatus.available, options: _tableTariff),
    for (var n = 5; n <= 8; n++)
      Place(id: 20 + n, kind: PlaceKind.table, name: _lt('Table $n', 'طاولة $n'), status: PlaceStatus.available),
    Place(id: 29, kind: PlaceKind.table, name: _lt('Garden 1', 'الحديقة 1'), status: PlaceStatus.available),
    Place(id: 30, kind: PlaceKind.table, name: _lt('Garden 2', 'الحديقة 2'), status: PlaceStatus.available, isActive: false),
  ];
  final List<Stay> _sessions = [
    Stay(
      id: 7,
      placeId: 3,
      placeName: _lt('Room 3', 'غرفة 3'),
      customerId: 'u1',
      customerName: 'Ahmed',
      createdAt: _now.subtract(const Duration(minutes: 42)),
      startedAt: _now.subtract(const Duration(minutes: 42)),
      status: StayStatus.running,
      options: _vipTariff,
      currentOptionCode: 'single',
      currentOptionName: _lt('Single', 'فردي'),
      members: [StayMember(customerId: 'u1', customerName: 'Ahmed', joinedAt: _now.subtract(const Duration(minutes: 42)), role: 'Owner')],
      segments: [StaySegment(optionCode: 'single', optionName: _lt('Single', 'فردي'), hourlyRate: 80, startTime: _now.subtract(const Duration(minutes: 42)))],
    ),
  ];
  final List<Reservation> _reservations = [
    Reservation(
      id: 8,
      placeId: 2,
      placeName: _lt('Room 2', 'غرفة 2'),
      placeIsTimed: true,
      customerName: 'Mona',
      createdAt: _now.subtract(const Duration(minutes: 3)),
      status: ReservationStatus.requested,
      startOnConfirm: true,
      expiresAt: _now.add(const Duration(minutes: 12)),
      isHolding: true,
    ),
  ];
  int _nextSession = 9;

  Place _place(int id) => _places.firstWhere((r) => r.id == id);
  Stay _session(int id) => _sessions.firstWhere((s) => s.id == id);
  Reservation _reservation(int id) => _reservations.firstWhere((r) => r.id == id);

  void _setStatus(int placeId, PlaceStatus status) {
    final i = _places.indexWhere((r) => r.id == placeId);
    final r = _places[i];
    _places[i] = Place(
      id: r.id, kind: r.kind, name: r.name, description: r.description, status: status, isActive: r.isActive,
      options: r.options, roundingMinutes: r.roundingMinutes, canReserve: r.canReserve,
    );
  }

  void _replace(Stay next) => _sessions[_sessions.indexWhere((s) => s.id == next.id)] = next;

  Stay _copy(Stay s, {StayStatus? status, DateTime? startedAt, String? currentOptionCode, String? userName, String? customerId, List<StayMember>? members, List<StaySegment>? segments}) =>
      Stay(
        id: s.id,
        placeId: s.placeId,
        placeKind: s.placeKind,
        placeName: s.placeName,
        customerId: customerId ?? s.customerId,
        customerName: userName ?? s.customerName,
        createdAt: s.createdAt,
        startedAt: startedAt ?? s.startedAt,
        endedAt: s.endedAt,
        status: status ?? s.status,
        options: s.options,
        currentOptionCode: currentOptionCode ?? s.currentOptionCode,
        currentOptionName: s.option(currentOptionCode ?? s.currentOptionCode)?.name,
        costs: s.costs,
        members: members ?? s.members,
        segments: segments ?? s.segments,
      );

  StaySegment _segment(Stay s, String code, DateTime start) {
    final option = s.option(code) ?? s.options.first;
    return StaySegment(optionCode: option.code, optionName: option.name, hourlyRate: option.hourlyRate, startTime: start);
  }

  @override
  Future<({List<Place> places, List<Stay> openStays, List<Reservation> openReservations})> loadPlaces() async =>
      (places: List.of(_places), openStays: List.of(_sessions), openReservations: List.of(_reservations));

  @override
  Future<void> holdPlace(int placeId) async {
    final place = _place(placeId);
    _reservations.add(Reservation(
      id: _nextSession++,
      placeId: placeId,
      placeKind: place.kind,
      placeName: place.name,
      placeIsTimed: place.isTimed,
      createdAt: DateTime.now(),
      status: ReservationStatus.requested,
      isHolding: true,
    ));
    _setStatus(placeId, PlaceStatus.held);
  }

  @override
  Future<void> seatReservation(int reservationId, {String? optionCode}) async {
    final r = _reservation(reservationId);
    _reservations.removeWhere((x) => x.id == reservationId);
    final place = _place(r.placeId);
    if (!place.isTimed) {
      _setStatus(r.placeId, PlaceStatus.available);
      return;
    }
    await startWalkIn(r.placeId, optionCode: optionCode ?? r.requestedOptionCode);
    final started = _sessions.last;
    _replace(_copy(started, userName: r.customerName, customerId: r.customerId));
  }

  @override
  Future<void> confirmReservation(int reservationId) async {
    final r = _reservation(reservationId);
    if (r.startOnConfirm) await seatReservation(reservationId);
  }

  @override
  Future<void> cancelReservation(int reservationId) async {
    final r = _reservation(reservationId);
    _reservations.removeWhere((x) => x.id == reservationId);
    _setStatus(r.placeId, PlaceStatus.available);
  }

  @override
  Future<void> completeReservation(int reservationId) async {
    // The demo seats nobody at a plain table; a completed party simply frees its place
    final r = _reservation(reservationId);
    _reservations.removeWhere((x) => x.id == reservationId);
    _setStatus(r.placeId, PlaceStatus.available);
  }

  @override
  Future<void> assignReservationCustomer(int reservationId, String customerId, String? customerName) async {
    final r = _reservation(reservationId);
    _reservations[_reservations.indexWhere((x) => x.id == reservationId)] = Reservation(
      id: r.id,
      placeId: r.placeId,
      placeKind: r.placeKind,
      placeName: r.placeName,
      placeIsTimed: r.placeIsTimed,
      customerId: customerId,
      customerName: customerName,
      partySize: r.partySize,
      forTime: r.forTime,
      createdAt: r.createdAt,
      expiresAt: r.expiresAt,
      startOnConfirm: r.startOnConfirm,
      requestedOptionCode: r.requestedOptionCode,
      requestedOptionName: r.requestedOptionName,
      status: r.status,
      isHolding: r.isHolding,
    );
  }

  @override
  Future<void> startWalkIn(int placeId, {String? optionCode}) async {
    final place = _place(placeId);
    final now = DateTime.now();
    final option = place.option(optionCode) ?? place.options.first;
    _sessions.add(Stay(
      id: _nextSession++,
      placeId: placeId,
      placeKind: place.kind,
      placeName: place.name,
      createdAt: now,
      startedAt: now,
      status: StayStatus.running,
      options: place.options,
      currentOptionCode: option.code,
      currentOptionName: option.name,
      segments: [StaySegment(optionCode: option.code, optionName: option.name, hourlyRate: option.hourlyRate, startTime: now)],
    ));
    _setStatus(placeId, PlaceStatus.occupied);
  }

  @override
  Future<void> endStay(int sessionId) async {
    final s = _session(sessionId);
    _sessions.removeWhere((x) => x.id == sessionId);
    _setStatus(s.placeId, PlaceStatus.available);
  }

  @override
  Future<void> cancelStay(int sessionId) => endStay(sessionId);

  @override
  Future<void> changeOption(int sessionId, String optionCode) async {
    final s = _session(sessionId);
    final now = DateTime.now();
    _replace(_copy(s, currentOptionCode: optionCode, segments: [
      for (final seg in s.segments)
        seg.endTime == null
            ? StaySegment(optionCode: seg.optionCode, optionName: seg.optionName, hourlyRate: seg.hourlyRate, startTime: seg.startTime, endTime: now)
            : seg,
      _segment(s, optionCode, now),
    ]));
  }

  @override
  Future<void> assignStayCustomer(int sessionId, String customerId, String? customerName) async {
    final s = _session(sessionId);
    _replace(_copy(s, customerId: customerId, userName: customerName, members: [
      StayMember(customerId: customerId, customerName: customerName, joinedAt: DateTime.now(), role: 'Owner'),
      ...s.members.where((m) => !m.isOwner),
    ]));
  }

  @override
  Future<void> addStayMember(int sessionId, String customerId, String? customerName) async {
    final s = _session(sessionId);
    _replace(_copy(s, members: [...s.members, StayMember(customerId: customerId, customerName: customerName, joinedAt: DateTime.now(), role: 'Member')]));
  }

  @override
  Future<void> removeStayMember(int sessionId, String customerId) async {
    final s = _session(sessionId);
    _replace(_copy(s, members: s.members.where((m) => m.customerId != customerId).toList()));
  }

  @override
  Future<Stay?> getStay(int sessionId) async => _sessions.where((s) => s.id == sessionId).firstOrNull;

  @override
  Future<List<Stay>> getStayHistory(int placeId, {int limit = 20}) async => const [];
}

class _DemoServiceRequestsRepository implements ServiceRequestsRepository {
  final List<ServiceRequest> _requests = [
    ServiceRequest(
      id: 51,
      userName: 'Ahmed',
      placeId: 3,
      placeName: _lt('Room 3', 'غرفة 3'),
      requestType: ServiceRequestType.controllerChange,
      status: ServiceRequestStatus.pending,
      createdAt: _now.subtract(const Duration(minutes: 2)),
    ),
  ];

  @override
  Future<List<ServiceRequest>> getPendingRequests() async => List.of(_requests);

  @override
  Future<void> acknowledgeRequest(int requestId) async {
    final i = _requests.indexWhere((r) => r.id == requestId);
    if (i < 0) return;
    final r = _requests[i];
    _requests[i] = ServiceRequest(
      id: r.id,
      userName: r.userName,
      placeId: r.placeId,
      placeName: r.placeName,
      requestType: r.requestType,
      status: ServiceRequestStatus.acknowledged,
      createdAt: r.createdAt,
    );
  }

  @override
  Future<void> completeRequest(int requestId) async => _requests.removeWhere((r) => r.id == requestId);
}

class _DemoTablesRepository implements TablesRepository {
  @override
  Future<List<DiningTable>> getTables() async => [
        for (var n = 1; n <= 8; n++)
          if (n != 4) DiningTable(id: 20 + n, name: _lt('Table $n', 'طاولة $n')),
        DiningTable(id: 29, name: _lt('Garden 1', 'الحديقة 1')),
        DiningTable(id: 30, name: _lt('Garden 2', 'الحديقة 2'), isActive: false),
      ];
}

class _DemoCatalogRepository implements CatalogRepository {
  static const _coffee = 1, _cold = 2, _bakery = 3;

  @override
  Future<List<CatalogCategory>> getCategories() async => [
        CatalogCategory(id: _coffee, name: _lt('Coffee', 'قهوة'), displayOrder: 0),
        CatalogCategory(id: _cold, name: _lt('Cold drinks', 'مشروبات باردة'), displayOrder: 1),
        CatalogCategory(id: _bakery, name: _lt('Bakery', 'مخبوزات'), displayOrder: 2),
      ];

  @override
  Future<List<CatalogItem>> getItems() async => [
        CatalogItem(
          id: 1,
          name: _lt('Latte', 'لاتيه'),
          price: 55,
          catalogTypeId: _coffee,
          customizations: [
            ItemCustomization(
              id: 1,
              name: _lt('Size', 'الحجم'),
              isRequired: true,
              options: [
                CustomizationOption(id: 1, name: _lt('Regular', 'عادي'), isDefault: true),
                CustomizationOption(id: 2, name: _lt('Large', 'كبير'), priceAdjustment: 10, displayOrder: 1),
              ],
            ),
            ItemCustomization(
              id: 2,
              name: _lt('Milk', 'الحليب'),
              displayOrder: 1,
              options: [
                CustomizationOption(id: 3, name: _lt('Oat', 'شوفان'), priceAdjustment: 15),
                CustomizationOption(id: 4, name: _lt('Skimmed', 'خالي الدسم'), displayOrder: 1),
              ],
            ),
          ],
        ),
        CatalogItem(id: 2, name: _lt('Cappuccino', 'كابتشينو'), price: 50, catalogTypeId: _coffee, displayOrder: 1),
        CatalogItem(id: 3, name: _lt('Turkish coffee', 'قهوة تركي'), price: 30, catalogTypeId: _coffee, displayOrder: 2),
        CatalogItem(id: 4, name: _lt('Espresso', 'إسبريسو'), price: 35, catalogTypeId: _coffee, displayOrder: 3),
        CatalogItem(id: 5, name: _lt('Flat white', 'فلات وايت'), price: 55, catalogTypeId: _coffee, displayOrder: 4, isAvailable: false),
        CatalogItem(id: 6, name: _lt('Iced Americano', 'أمريكانو مثلج'), price: 45, catalogTypeId: _cold),
        CatalogItem(id: 7, name: _lt('Sparkling water', 'مياه غازية'), price: 20, catalogTypeId: _cold, displayOrder: 1),
        CatalogItem(id: 8, name: _lt('Fresh orange', 'برتقال فريش'), price: 60, catalogTypeId: _cold, displayOrder: 2),
        CatalogItem(id: 9, name: _lt('Croissant', 'كرواسون'), price: 35, catalogTypeId: _bakery),
        CatalogItem(id: 10, name: _lt('Cheesecake', 'تشيز كيك'), price: 65, catalogTypeId: _bakery, displayOrder: 1),
        CatalogItem(id: 11, name: _lt('Brownie', 'براوني'), price: 50, catalogTypeId: _bakery, displayOrder: 2),
      ];

  @override
  Future<void> setAvailability(int itemId, bool isAvailable, {String? requestId}) async {}

  @override
  Future<Map<int, List<int>>> getCustomerItemPreference(String userId, int itemId) async => const {};

  @override
  Future<List<int>> getCustomerTopItems(String userId) async => const [1, 3, 6];

  @override
  Future<void> saveCustomerPreferences(String userId, List<Map<String, dynamic>> items) async {}
}

LocalizedText _lt(String en, String ar) => LocalizedText.parse({'en': en, 'ar': ar});

TicketLineView _line(int id, String en, String ar, double qty, double unitPrice,
        {String? details, String? customerId, String? customerName}) =>
    TicketLineView(
      id: id,
      description: _lt(en, ar),
      details: details == null ? null : LocalizedText.fromString(details),
      qty: qty,
      unitPrice: unitPrice,
      total: qty * unitPrice,
      customerId: customerId,
      customerName: customerName,
    );

final _now = DateTime.now();

final List<TicketDetail> _sampleTickets = [
  TicketDetail(
    id: 98,
    type: TicketType.counter,
    status: TicketStatus.settled,
    label: 'Omar',
    openedAt: _now.subtract(const Duration(hours: 3)),
    settledAt: _now.subtract(const Duration(hours: 2, minutes: 40)),
    settledBy: 'Demo Cashier',
    receiptNumber: 1040,
    subtotal: 105,
    total: 105,
    lines: [_line(90, 'Latte', 'لاتيه', 1, 55), _line(91, 'Brownie', 'براوني', 1, 50)],
    payments: [PaymentView(id: 1, tender: PaymentTender.card, amount: 105, recordedAt: _now.subtract(const Duration(hours: 2, minutes: 40)))],
  ),
  TicketDetail(
    id: 99,
    type: TicketType.table,
    status: TicketStatus.settled,
    placeId: 21,
    locationName: _lt('Table 1', 'طاولة 1'),
    openedAt: _now.subtract(const Duration(hours: 2)),
    settledAt: _now.subtract(const Duration(hours: 1, minutes: 10)),
    settledBy: 'Demo Cashier',
    receiptNumber: 1041,
    subtotal: 160,
    total: 160,
    lines: [_line(92, 'Cappuccino', 'كابتشينو', 2, 50), _line(93, 'Fresh orange', 'برتقال فريش', 1, 60)],
    payments: [PaymentView(id: 1, tender: PaymentTender.cash, amount: 200, recordedAt: _now.subtract(const Duration(hours: 1, minutes: 10)))],
    change: 40,
  ),
  TicketDetail(
    id: 101,
    type: TicketType.room,
    sessionId: 7,
    placeId: 3,
    locationName: _lt('Room 3', 'غرفة 3'),
    label: 'Ahmed',
    openedAt: _now.subtract(const Duration(minutes: 42)),
    subtotal: 215,
    total: 215,
    lines: [
      _line(1, 'Latte', 'لاتيه', 2, 55, details: 'Large, oat milk', customerId: 'u1', customerName: 'Ahmed'),
      _line(2, 'Cheesecake', 'تشيز كيك', 1, 65, customerId: 'u1', customerName: 'Ahmed'),
      _line(3, 'Sparkling water', 'مياه غازية', 2, 20),
    ],
  ),
  TicketDetail(
    id: 102,
    type: TicketType.table,
    placeId: 25,
    locationName: _lt('Table 5', 'طاولة 5'),
    openedAt: _now.subtract(const Duration(minutes: 18)),
    subtotal: 170,
    total: 170,
    lines: [
      _line(4, 'Cappuccino', 'كابتشينو', 2, 50),
      _line(5, 'Croissant', 'كرواسون', 2, 35),
    ],
  ),
  TicketDetail(
    id: 103,
    type: TicketType.counter,
    // A long Latin name: the floor card has to cut it at its end in Arabic too
    label: 'Sara Abdelrahman Elsayed',
    openedAt: _now.subtract(const Duration(minutes: 6)),
    subtotal: 95,
    total: 95,
    lines: [
      _line(6, 'Iced Americano', 'أمريكانو مثلج', 1, 45, details: 'Extra shot'),
      _line(7, 'Brownie', 'براوني', 1, 50),
    ],
  ),
  TicketDetail(
    id: 104,
    type: TicketType.table,
    placeId: 22,
    locationName: _lt('Table 2', 'طاولة 2'),
    openedAt: _now.subtract(const Duration(minutes: 3)),
    subtotal: 60,
    total: 60,
    lines: [
      _line(8, 'Turkish coffee', 'قهوة تركي', 2, 30, details: 'Medium sugar'),
    ],
  ),
];

/// Four accounts for the customer pickers. Ahmed is in Room 3, so the
/// new-tab dialog leaves him out; the others are free.
/// The pay-out pickers: a daily worker owed the day's wage, one who took
/// lunch money past it, a monthly employee (no balance at the counter), a
/// supplier on a tab and one paid up
class _DemoTillPicksRepository implements TillPicksRepository {
  @override
  Future<List<TillPick>> employees() async => [
        TillPick.named(1, 'أحمد سعيد', balance: 320),
        TillPick.named(2, 'كريم مصطفى', balance: -50),
        TillPick.named(3, 'منى عادل'),
      ];

  @override
  Future<List<TillPick>> suppliers() async => [
        TillPick.named(1, 'Beanery Coffee', balance: 3400),
        TillPick.named(2, 'Juhayna', balance: 0),
      ];

  @override
  Future<List<TillPick>> partners() async => [TillPick.named(1, 'Omar'), TillPick.named(2, 'Hany')];

  @override
  Future<List<TillPick>> categories() async => [
        const TillPick(id: 1, name: LocalizedText(en: 'Electricity', ar: 'كهرباء')),
        const TillPick(id: 2, name: LocalizedText(en: 'Gas', ar: 'غاز')),
        const TillPick(id: 3, name: LocalizedText(en: 'Maintenance', ar: 'صيانة')),
        const TillPick(id: 4, name: LocalizedText(en: 'Other', ar: 'أخرى')),
      ];
}

class _DemoCustomerSearchService implements CustomerSearchRepository {
  static const _users = [
    IdentityUser(id: 'u1', firstName: 'Ahmed', lastName: 'Hassan', phoneNumber: '01001234567'),
    IdentityUser(id: 'u2', firstName: 'Mona', lastName: 'Adel', phoneNumber: '01112345678'),
    IdentityUser(id: 'u3', firstName: 'Mohamed', lastName: 'Abdelrahman Elsayed', phoneNumber: '01223456789'),
    IdentityUser(id: 'u4', firstName: 'Sara', lastName: 'Ali', phoneNumber: '01098765432'),
  ];

  @override
  Future<List<IdentityUser>> search(String term, {int max = 20}) async {
    await Future<void>.delayed(const Duration(milliseconds: 200));
    final needle = term.toLowerCase();
    return [
      for (final u in _users)
        if (u.displayName.toLowerCase().contains(needle) || (u.phoneNumber ?? '').contains(needle)) u,
    ].take(max).toList();
  }
}
