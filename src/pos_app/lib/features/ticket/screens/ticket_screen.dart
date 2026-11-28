import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/auth/auth_service.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import '../../../core/network/api_errors.dart';
import '../../../core/services/branch_names.dart';
import '../../../core/printing/print_service.dart';
import '../../../core/sending/sending.dart';
import '../../../core/sending/sending_lines.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/widgets/confirm_dialog.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../l10n/app_localizations.dart';
import '../../floor/widgets/bill_card.dart' show ticketTypeLabel;
import '../../orders/models/order.dart';
import '../../orders/providers/pending_orders_provider.dart';
import '../../orders/widgets/pending_orders.dart';
import '../../places/models/place.dart';
import '../../places/providers/places_provider.dart';
import '../../places/stay_actions.dart';
import '../../places/status.dart';
import '../../places/widgets/stay_bar.dart';
import '../../places/widgets/stay_members.dart';
import '../../sale/bill_actions.dart';
import '../../sale/bill_lines.dart';
import '../../tickets/models/online_payment.dart';
import '../../tickets/models/pricing.dart';
import '../../tickets/data/online_payments_repository.dart';
import '../widgets/online_payments_card.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../tickets/providers/tickets_provider.dart';
import '../../tickets/data/tickets_repository.dart';
import '../dialogs/discard_dialog.dart';
import '../dialogs/refund_dialog.dart';
import '../dialogs/change_tender_dialog.dart';
import '../dialogs/void_dialog.dart';
import '../dialogs/discount_dialog.dart';
import '../lines.dart';
import '../../../core/theme/type_roles.dart';
import '../widgets/ticket_header.dart';
import '../widgets/ticket_lines.dart';
import '../widgets/bill_record.dart';
import '../widgets/ticket_action_bar.dart';
import '../widgets/bill_states.dart';

/// One bill: what is on it, who it was for, and the way to take the money.
/// Arriving from the sale pad with `autoSettle`, the walk-in is standing at
/// the till, so the settle dialog opens by itself — once, and only after
/// the ticket is known to still be open.
class TicketScreen extends ConsumerStatefulWidget {
  final int ticketId;
  final bool autoSettle;

  /// Where Back goes: the floor, or the receipts list that opened this bill
  final String backTo;

  const TicketScreen({super.key, required this.ticketId, this.autoSettle = false, this.backTo = '/'});

  @override
  ConsumerState<TicketScreen> createState() => _TicketScreenState();
}

class _TicketScreenState extends ConsumerState<TicketScreen> {
  ProviderSubscription<AsyncValue<TicketDetail>>? _subscription;
  bool _autoSettleConsumed = false;
  bool _leaving = false;
  bool _selecting = false;
  final Set<int> _selected = {};
  bool _busy = false;
  // Quick refreshes while an order the server took is still to show its lines here
  Timer? _landingPoll;

  // Lines just charged to this bill sit at its end: brought into view as
  // they arrive, so the cashier sees them breathe and land without scrolling
  final _sendingKey = GlobalKey();
  int _shownSends = 0;

  void _revealSends(int count) {
    if (count <= _shownSends) {
      _shownSends = count;
      return;
    }
    _shownSends = count;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final target = _sendingKey.currentContext;
      if (target == null || !mounted) return;
      Scrollable.ensureVisible(target,
          alignment: 1, duration: const Duration(milliseconds: 350), curve: Curves.easeOutCubic);
    });
  }

  @override
  void initState() {
    super.initState();
    _subscription = ref.listenManual(ticketProvider(widget.ticketId), _onTicket, fireImmediately: true);
    ref.listenManual(sendingProvider, (_, _) {
      _landArrived();
      _syncLandingPoll();
    }, fireImmediately: true);
  }

  @override
  void dispose() {
    _subscription?.close();
    _landingPoll?.cancel();
    super.dispose();
  }

  /// Lines charged onto this bill that the server has not confirmed yet
  /// (core/sending): shown faded under the bill's own, in its total, and
  /// holding the payment until they are in
  List<Sending> _sends(List<Sending> all) => all.where((s) => s.ticketId == widget.ticketId).toList();

  /// An order's lines are on the bill: its faded copy goes, the real ones tick
  void _landArrived() {
    final ticket = ref.read(ticketProvider(widget.ticketId)).value;
    if (ticket == null) return;
    final orderIds = {for (final line in ticket.lines) ?line.orderId};
    for (final send in _sends(ref.read(sendingProvider))) {
      final orderId = send.orderId;
      if (send.status == SendStatus.placed && orderId != null && orderIds.contains(orderId)) {
        unawaited(ref.read(sendingProvider.notifier).land(send.requestId, orderId));
      }
    }
  }

  void _syncLandingPoll() {
    final placed = _sends(ref.read(sendingProvider)).any((s) => s.status == SendStatus.placed);
    if (!placed) {
      _landingPoll?.cancel();
      _landingPoll = null;
    } else {
      _landingPoll ??= Timer.periodic(const Duration(milliseconds: 700), (_) {
        if (mounted) ref.invalidate(ticketProvider(widget.ticketId));
      });
    }
  }

  void _onTicket(AsyncValue<TicketDetail>? previous, AsyncValue<TicketDetail> next) {
    // Gone: an empty room ticket auto-discarded when its session ended, or
    // any ticket deleted out from under the screen. A 404 is the only honest
    // signal that the bill no longer exists — hand the cashier back.
    if (next.error is TicketNotFound) {
      _leave();
      return;
    }
    _landArrived();
    final ticket = next.value;
    if (ticket == null || !widget.autoSettle || _autoSettleConsumed) return;
    _autoSettleConsumed = true;
    if (!ticket.isOpen) return;
    // The listener may fire during initState; the dialog needs a frame
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _settle(ticket);
    });
  }

  void _leave() {
    if (_leaving) return;
    _leaving = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) context.go(widget.backTo);
    });
  }

  Future<void> _settle(
    TicketDetail ticket, {
    List<Order> waiting = const [],
    Stay? activeSession,
    List<StayMember> members = const [],
  }) async {
    // The guards and the settle page are the order screen's too (sale/bill_actions)
    final outcome =
        await settleBill(context, ref, ticket, waiting: waiting, activeSession: activeSession, members: members);
    // Paid, the bill is done: Done (or the way back) from the settled page goes on to the open bills, not
    // back to a closed bill with nothing left to do on it. Left unpaid, the cashier is back on the bill
    if (outcome != null && mounted) context.go('/');
  }

  // Same rule for Void, server-enforced too: time that has not landed yet
  // is money, and a void would write it off unseen
  Future<void> _voidGuarded(Stay? activeSession) async {
    if (activeSession == null) return _void();
    final l10n = AppLocalizations.of(context)!;
    final end = await showConfirmDialog(
      context,
      title: l10n.voidWithSessionTitle,
      cancelLabel: l10n.goBack,
      actionLabel: l10n.endSessionButton,
      destructive: true,
    );
    if (end && mounted) await StayActions(ref, context).endStay(activeSession.id);
  }

  Future<void> _discard() async {
    final discarded = await showDiscardDialog(context, widget.ticketId);
    if (discarded && mounted) context.go('/');
  }

  Future<void> _void() async {
    // The orders on the bill took their ingredients when they were confirmed
    final lines = ref.read(ticketProvider(widget.ticketId)).value?.lines ?? const [];
    final orderIds = {for (final line in lines) ?line.orderId}.toList();
    final voided = await showVoidDialog(context, widget.ticketId, orderIds: orderIds);
    if (voided && mounted) context.go('/');
  }

  Future<void> _discount(TicketDetail ticket) async {
    await showDiscountDialog(context, ticket);
  }

  Future<void> _refund(TicketDetail ticket) async {
    await showRefundDialog(context, ticket);
  }

  // Money a guest paid from their phone goes back through the provider,
  // while the bill is still open
  Future<void> _refundOnline(OnlinePaymentView payment) async {
    final l10n = AppLocalizations.of(context)!;
    final name = (payment.payerName ?? '').trim().isNotEmpty ? payment.payerName!.trim() : l10n.guest;
    final sure = await showConfirmDialog(
      context,
      title: l10n.refundOnlineTitle(money(context, payment.amount + payment.fee), name),
      description: l10n.refundOnlineHint,
      cancelLabel: l10n.goBack,
      actionLabel: l10n.refundOnline,
      destructive: true,
    );
    if (!sure || !mounted) return;
    setState(() => _busy = true);
    try {
      final done = await ref.read(onlinePaymentsRepositoryProvider).refund(payment.key);
      ref.invalidate(onlinePaymentsProvider(widget.ticketId));
      ref.invalidate(ticketProvider(widget.ticketId));
      if (mounted) {
        showPosToast(
          context,
          done ? PosToastType.success : PosToastType.info,
          done ? l10n.onlineRefundedToast : l10n.onlineRefundPendingToast,
        );
      }
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describeError(e, l10n));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  // A guest who left the checkout without paying holds their share for a
  // while; the till lets it go so the share can be paid again
  Future<void> _releaseOnline(OnlinePaymentView payment) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _busy = true);
    try {
      await ref.read(onlinePaymentsRepositoryProvider).cancel(payment.key);
      ref.invalidate(onlinePaymentsProvider(widget.ticketId));
      if (mounted) showPosToast(context, PosToastType.success, l10n.onlineReleasedToast);
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describeError(e, l10n));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _print(TicketDetail ticket) async {
    final l10n = AppLocalizations.of(context)!;
    try {
      await ref.read(printServiceProvider).printReceipt(ticket, l10n: l10n, locale: Localizations.localeOf(context));
      if (mounted) showPosToast(context, PosToastType.success, l10n.printed);
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describePrintError(e, l10n));
    }
  }

  void _toggleSelecting() => setState(() {
        _selecting = !_selecting;
        _selected.clear();
      });

  void _toggleLine(int id) => setState(() {
        if (!_selected.remove(id)) _selected.add(id);
      });

  void _setBusy(bool busy) {
    if (mounted) setState(() => _busy = busy);
  }

  void _stopSelecting() {
    if (!mounted) return;
    setState(() {
      _selecting = false;
      _selected.clear();
    });
  }

  /// The selected lines go to another bill (one list of every place they
  /// can go), and the till follows them there. Shared with the order screen
  /// (sale/bill_lines)
  Future<void> _move(TicketDetail ticket) async {
    final to = await movePickedLines(context, ref, ticket, {..._selected}, onBusy: _setBusy);
    if (to == null || !mounted) return;
    _stopSelecting();
    context.go('/ticket/${to.ticketId}');
  }

  /// The selected lines are told whose they are: a whole order through
  /// Ordering, part of one as a snapshot on just those lines (sale/bill_lines)
  Future<void> _assign(TicketDetail ticket) async {
    final named = await assignPickedLines(context, ref, ticket, {..._selected}, onBusy: _setBusy);
    if (named) _stopSelecting();
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final async = ref.watch(ticketProvider(widget.ticketId));
    // Voiding and refunding are Owner-only (the server enforces the same rule)
    final isOwner = ref.watch(authServiceProvider.select((s) => s.isOwner));
    // Online payments: what guests paid, or are paying, from their phones
    final online = ref.watch(onlinePaymentsProvider(widget.ticketId)).value ?? const <OnlinePaymentView>[];
    // A payment that just landed may have settled the bill by itself
    ref.listen(onlinePaymentsProvider(widget.ticketId), (previous, next) {
      final before = previous?.value?.where((p) => p.isPaid).length ?? 0;
      final after = next.value?.where((p) => p.isPaid).length ?? 0;
      if (after != before) ref.invalidate(ticketProvider(widget.ticketId));
    });

    // Redirecting to the floor — don't flash the stale bill on the way out
    if (async.error is TicketNotFound || _leaving) return const SizedBox.shrink();

    // A refresh keeps the last bill on screen; only the first load is blank
    final ticket = async.value;
    if (ticket == null) {
      return async.isLoading ? const TicketSkeleton() : BillNotFound(l10n: l10n, backTo: widget.backTo);
    }

    final lines = ticket.lines;
    final sends = ticket.isOpen ? _sends(ref.watch(sendingProvider)) : const <Sending>[];
    _revealSends(sends.length);
    final onTheirWay = sends.where((s) => s.status != SendStatus.failed).toList();
    final landed = ref.watch(landedOrdersProvider);
    // App orders for this table or session that have not been accepted yet —
    // they are not on the bill until someone taps Confirm
    final waiting = ticket.isOpen
        ? pendingForTicket(ref.watch(pendingOrdersProvider).value ?? const [], sessionId: ticket.sessionId, placeId: ticket.placeId)
        : const <Order>[];
    // A room ticket's time only lands when its session ends, so the screen
    // shows the running clock and guards the settle until then. The session
    // is read by id, not off the active list: once it has ended the bill is
    // still open, and the people in the room are still its account holders
    final sessionAsync = ticket.isOpen && ticket.sessionId != null ? ref.watch(stayProvider(ticket.sessionId!)) : null;
    final session = sessionAsync?.value;
    // A room ticket whose session hasn't arrived yet: shimmer the room card in
    // its place rather than showing nothing until it lands.
    final sessionLoading = sessionAsync != null && !sessionAsync.hasValue;
    final activeSession = session != null && session.isRunning ? session : null;
    // Ended, bill still open: the time has landed and the roster stays
    // editable so every share can find its tab
    final endedSession = session != null && !session.isRunning ? session : null;
    final groups = groupLinesByCustomer(lines);
    final shared = !(groups.length == 1 && groups.single.unattributed);
    // Selecting moves individual lines to another ticket, so the rounds
    // come back apart the moment the cashier is choosing between them
    final selecting = _selecting && !ticket.isSettled;
    List<TicketLineView> shown(List<TicketLineView> source) => selecting ? source : mergeIdenticalLines(source);

    // The place is the headline: a cashier arrives here from a tile that
    // said "Table 1" and is standing in front of that table. The kind of
    // place is only spelled out when the name does not already say it —
    // the fallback for a counter ticket, which has no name of its own.
    final typeLabel = ticketTypeLabel(l10n, ticket.type);
    final placeName = ticket.locationName?.localized(context) ?? '';
    final location = placeName.isNotEmpty ? placeName : typeLabel;
    final title = placeName.isNotEmpty ? placeName : (ticket.label ?? typeLabel);

    // Nothing on the ticket yet means nothing to audit, so any cashier can
    // discard it. A room ticket is discardable too, but only once its
    // session has ended with nothing on it — while it runs, there is time
    // still to come. Once a line lands, only an owner's void (with its
    // reason) takes it off the floor.
    final canDiscard = lines.isEmpty && sends.isEmpty && (ticket.sessionId == null || ticket.sessionEndedAt != null);
    final canVoid = !canDiscard && isOwner;

    // The bill on the start side, the panel on the end side, ruled off like
    // the sale pad: the room (its clock, rate, people, the way to end it)
    // and the money with what is done with it stay in view however long
    // the bill grows. A narrow screen stacks the room over the bill and
    // keeps the money at the foot.
    final size = MediaQuery.sizeOf(context);
    final wide = size.width >= 900;
    final rule = BorderSide(color: theme.colors.border);

    final header = Container(
      height: Sizes.header,
      padding: const EdgeInsets.symmetric(horizontal: Sizes.gap, vertical: Sizes.gapSm),
      decoration: BoxDecoration(border: Border(bottom: rule)),
      child: TicketHeader(
        ticket: ticket,
        title: title,
        backTo: widget.backTo,
        selecting: _selecting,
        canSelect: lines.isNotEmpty,
        canDiscard: canDiscard,
        canVoid: canVoid,
        onToggleSelecting: _toggleSelecting,
        onDiscard: _discard,
        onVoid: () => _voidGuarded(activeSession),
        onDiscount: () => _discount(ticket),
      ),
    );

    // The room, while there is one: running, its whole card; ended with the
    // bill still open, the time it came to where the clock stood (its money
    // is a line on the bill now), and the people, still editable so every
    // share finds its tab
    final room = <Widget>[
      if (sessionLoading) const StayPanelSkeleton(),
      if (activeSession != null) StayBar(session: activeSession, panel: true),
      if (endedSession != null) ...[
        EndedTimeCard(session: endedSession),
        const SizedBox(height: Sizes.gapXl),
        TypeLabel(l10n.inTheRoom),
        const SizedBox(height: Sizes.gapSm),
        StayMembers(session: endedSession),
      ],
    ];

    final bill = <Widget>[
      // Who took it, only when another branch did (a phone order sent here):
      // why a bill nobody here rang up is on the floor, and whom to ask.
      // Taken here, everyone on shift knows, and the line was noise
      if ((ticket.takenBy ?? '').isNotEmpty && ticket.takenAtBranchId != null)
        Padding(
          padding: const EdgeInsets.only(bottom: Sizes.gap),
          child: Text(
            l10n.takenByAt(ticket.takenBy!, branchNameOf(ref.watch(allBranchesProvider).value, ticket.takenAtBranchId, context)),
            style: theme.type.detail.copyWith(color: theme.colors.mutedForeground),
          ),
        ),
      // Confirmed here, they land on this bill — which is why the guard
      // stops a settle while any are still waiting
      if (waiting.isNotEmpty) ...[
        Container(
          padding: const EdgeInsets.all(Sizes.gap),
          decoration: BoxDecoration(
            color: AppColors.amber500.withValues(alpha: 0.1),
            border: Border.all(color: AppColors.amber500.withValues(alpha: 0.5)),
            borderRadius: BorderRadius.circular(Sizes.radiusCard),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Icon(FIcons.clock, size: Sizes.icon, color: AppColors.amber(theme.colors.brightness)),
                  const SizedBox(width: Sizes.gapSm),
                  Expanded(
                    child: Text(l10n.ticketPendingOrders(waiting.length),
                        style: theme.type.heading),
                  ),
                ],
              ),
              const SizedBox(height: Sizes.gapSm),
              PendingOrders(orders: waiting),
            ],
          ),
        ),
        const SizedBox(height: Sizes.gapLg),
      ],
      if (lines.isEmpty)
        // Nothing to say while a session runs: the clock in the panel is the
        // bill so far; nor while lines are on their way
        if (activeSession == null && sends.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 64),
            child: Text(l10n.emptyTicket,
                textAlign: TextAlign.center, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
          )
        else
          const SizedBox.shrink()
      else if (!shared)
        BillLineList(lines: shown(lines), selecting: selecting, selected: _selected, onToggle: _toggleLine, landed: landed)
      else
        // Shared bill: one heading per person, each with its own subtotal,
        // so the cashier can read (and split) who owes what. Lines nobody
        // was named for stay together under the table's own heading.
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (final (index, group) in groups.indexed) ...[
              if (index > 0) const SizedBox(height: Sizes.gapLg),
              BillGroupHeading(
                name: group.name ?? (group.unattributed ? location : l10n.guest),
                total: group.total,
                customerId: group.lines.isNotEmpty ? group.lines.first.customerId : null,
              ),
              BillLineList(
                lines: shown(group.lines),
                selecting: selecting,
                selected: _selected,
                onToggle: _toggleLine,
                landed: landed,
              ),
            ],
          ],
        ),
      KeyedSubtree(key: _sendingKey, child: SendingLines(sends: sends)),
      if (online.isNotEmpty && !ticket.isVoided) ...[
        const SizedBox(height: Sizes.gapLg),
        OnlinePaymentsCard(
          ticket: ticket,
          payments: online,
          onRefund: _busy ? null : _refundOnline,
          onRelease: _busy ? null : _releaseOnline,
        ),
      ],
      if (ticket.isVoided) ...[
        const SizedBox(height: Sizes.gapLg),
        VoidTombstone(ticket: ticket),
      ],
      // What it was paid with; a Cash, Card or InstaPay payment recorded
      // under the wrong one can be put right, until a refund leans on it
      if (ticket.isSettled && ticket.payments.isNotEmpty) ...[
        const SizedBox(height: Sizes.gapLg),
        TypeLabel(l10n.payments),
        for (final payment in ticket.payments) ...[
          const SizedBox(height: Sizes.gapSm),
          PaidPaymentCard(
            payment: payment,
            onChangeTender: ticket.refunds.isEmpty && payment.canChangeTender
                ? () => showChangeTenderDialog(context, ticket, payment)
                : null,
          ),
        ],
      ],
      if (ticket.refunds.isNotEmpty) ...[
        const SizedBox(height: Sizes.gapLg),
        TypeLabel(l10n.refundsTitle),
        for (final refund in ticket.refunds) ...[
          const SizedBox(height: Sizes.gapSm),
          RefundCard(refund: refund),
        ],
      ],
    ];

    // Every bill is laid out the same: the header across the top, the money
    // and what is done with it in the bar across the foot, so Settle, the
    // Select actions and Print are always in the same place. A room adds
    // only its panel (the clock, the rate, the people, the way to end it)
    // beside the lines; a narrow screen puts it over them.
    final withPanel = wide && room.isNotEmpty;

    final foot = TicketActionBar(
      ticket: ticket,
      activeSession: activeSession,
      selecting: selecting,
      selectedCount: _selected.length,
      busy: _busy,
      canRefund: isOwner && ticket.refundedTotal < ticket.total,
      paidOnline: online.paidOnline,
      total: onTheirWay.isEmpty ? ticket.total : totalWith(ticket, onTheirWay.fold(0, (sum, s) => sum + s.total)),
      confirming: onTheirWay.isNotEmpty,
      // Not while a guest is at the provider's checkout, nor before every
      // line charged here is in: the money is never taken against a bill the
      // server has not got all of
      onSettle: lines.isEmpty || online.anyPending || sends.isNotEmpty
          ? null
          : () => _settle(ticket, waiting: waiting, activeSession: activeSession, members: session?.members ?? const []),
      onPrint: () => _print(ticket),
      onRefund: () => _refund(ticket),
      onAssign: () => _assign(ticket),
      onMove: () => _move(ticket),
    );

    Widget scroll(List<Widget> children) => SingleChildScrollView(
          padding: const EdgeInsets.all(Sizes.gapLg),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        header,
        Expanded(
          child: withPanel
              ? Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(child: scroll(bill)),
                    Container(
                      width: size.width >= 1280 ? 380 : 340,
                      // A light tint: the room's own surface beside the bill, not more of its list
                      decoration: BoxDecoration(
                        color: theme.colors.muted.withValues(alpha: 0.4),
                        border: BorderDirectional(start: rule),
                      ),
                      child: scroll(room),
                    ),
                  ],
                )
              : scroll([...room, if (room.isNotEmpty) const SizedBox(height: Sizes.gapXl), ...bill]),
        ),
        foot,
      ],
    );
  }
}
