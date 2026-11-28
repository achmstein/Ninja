import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:uuid/uuid.dart';
import '../../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/motion/motion.dart';
import '../../../core/offline/offline_sale.dart';
import '../../../core/widgets/numeric_keypad.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../l10n/app_localizations.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/settle.dart';
import '../../places/models/place.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../tickets/data/tickets_repository.dart';
import '../settle_action.dart';
import '../tenders.dart';
import '../widgets/tender_grid.dart';
import '../../../core/theme/type_roles.dart';
import '../settle_paper.dart';
import '../widgets/settle_parts.dart';
import '../widgets/settle_frame.dart';
import '../widgets/settle_sections.dart';
import '../application/settle_service.dart';

export '../application/settle_service.dart' show SettleOutcome, settleDue, receiptPayments;

/// Take one or more payments against the ticket total, then settle: a page of
/// its own over the bill, framed as the bill is (the header across the top,
/// the money and the Settle across the foot), with what is being paid beside
/// how it is paid on a wide screen. The keypad is the only way to type
/// amounts (no OS keyboard on the till).
/// When cash exceeds the remainder, the change due is shown live; the
/// server recomputes it authoritatively on settle.
///
/// With `offline`, the ticket is the pad's own pricing of the sale and the
/// money goes into the offline queue instead of to Sales: cash, card and
/// InstaPay only (an account needs the server), a provisional receipt
/// number on the print, and the real settle when the network is back.
///
/// `members` are the people in the room, for a room ticket: each is a tab
/// the bill can go on, whether or not they ordered anything themselves.
///
/// `onlinePaid` is what guests already paid from their phones (pay at
/// table): the server adds those as Online tenders at settle by itself, so
/// the till only takes what is left.
///
/// `title` names the bill in the header (the place, or the bill's label).
Future<SettleOutcome?> showSettle(
  BuildContext context,
  TicketDetail ticket, {
  String? title,
  OfflineSaleDraft? offline,
  List<StayMember> members = const [],
  double onlinePaid = 0,
}) {
  return Navigator.of(context, rootNavigator: true).push<SettleOutcome>(
    PageRouteBuilder(
      // Over the bill it settles: it rises a little as it fades in, and goes the same way
      transitionDuration: Motion.slow,
      reverseTransitionDuration: Motion.base,
      pageBuilder: (context, _, _) =>
          _SettleScreen(ticket: ticket, title: title, offline: offline, members: members, onlinePaid: onlinePaid),
      transitionsBuilder: (context, animation, _, child) {
        final t = CurvedAnimation(parent: animation, curve: Motion.enter, reverseCurve: Motion.exit);
        return FadeTransition(
          opacity: t,
          child: SlideTransition(position: Tween(begin: const Offset(0, 0.03), end: Offset.zero).animate(t), child: child),
        );
      },
    ),
  );
}

class _SettleScreen extends ConsumerStatefulWidget {
  final TicketDetail ticket;
  final String? title;
  final OfflineSaleDraft? offline;
  final List<StayMember> members;
  final double onlinePaid;
  const _SettleScreen({required this.ticket, this.title, this.offline, this.members = const [], this.onlinePaid = 0});

  @override
  ConsumerState<_SettleScreen> createState() => _SettleScreenState();
}

class _SettleScreenState extends ConsumerState<_SettleScreen> with SettleButtonMotion {
  final List<SettlePayment> _payments = [];
  SettleHolder? _accountHolder;

  // Lines this dialog named, by line id: the ticket it was given is a
  // snapshot, so the holders' shares and the unnamed list follow from here
  final Map<int, SettleHolder> _named = {};
  bool _naming = false;
  PaymentTender _tender = PaymentTender.cash;
  String _amountStr = '';
  bool _settling = false;
  SettleOutcome? _result;
  // One idempotency key per dialog: a retried settle is the same settle
  final String _requestId = const Uuid().v4();

  SettleService get _service => ref.read(settleServiceProvider);
  SettlePaper get _paper => SettlePaper(ref, context, widget.ticket);

  double get _total => widget.ticket.total;
  // What the till takes: the total less what guests paid online, and less
  // what the till itself took earlier, in parts, while the bill stayed open
  double get _due => settleDue(_total, onlinePaid: widget.onlinePaid, partPaid: widget.ticket.partPaid);
  double get _paid => _payments.fold(0, (sum, p) => sum + p.amount);
  double get _remaining => round2(math.max(0, _due - _paid));
  double get _entered => double.tryParse(_amountStr.isEmpty ? '0' : _amountStr) ?? 0;

  // What the one button does now. Nothing typed is all that is left: the
  // one-payment happy path is open, tap. Never for a tab, whose share is typed
  SettleAction get _action => settleActionFor(_tender, _amountStr.isEmpty ? null : _entered, _remaining);
  // Live preview: the payments taken plus whatever the tap would take
  double get _changeDue => round2(math.max(0, _paid + _action.amount - _due));

  // Account joins when someone on the bill has one — and the tenant runs tabs
  List<PaymentTender> get _tenders => _holders.isNotEmpty && widget.offline == null && ref.read(featuresProvider).tabs
      ? [...baseTenders, PaymentTender.account]
      : baseTenders;

  // One account holder needs no choosing
  SettleHolder? get _chosenHolder => _accountHolder ?? (_holders.length == 1 ? _holders.first : null);

  List<SettleHolder> get _holders => settleHolders(widget.ticket, widget.members, _named);

  List<TicketLineView> get _unnamed => unnamedLines(widget.ticket, _named);

  // The bill behind is read again; this page remembers
  Future<void> _nameLine(TicketLineView line, SettleHolder holder) async {
    if (_naming) return;
    setState(() => _naming = true);
    try {
      await _service.nameLine(widget.ticket.id, line.id, holder);
      if (mounted) setState(() => _named[line.id] = holder);
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, e.toString());
    } finally {
      if (mounted) setState(() => _naming = false);
    }
  }

  // The money is taken; the sale waits on the till for the network. The
  // receipt, with a number of the till's own, prints at once (opening the
  // drawer for cash), and so does a chit for the kitchen: the server's
  // kitchen tickets cannot reach the shop until the network is back.
  Future<void> _settleOffline(OfflineSaleDraft draft) async {
    _settling = true;
    showBusy();
    try {
      final (outcome, sale) = await _service.keepOffline(draft, widget.ticket, List.of(_payments));
      if (!mounted) return;
      final number = outcome.provisionalReceiptNumber!;
      // The sale is safe in the queue: paper that fails only says so
      unawaited(_paper.printOffline(outcome, sale));
      await showLanded(AppLocalizations.of(context)!.provisionalReceipt(number), () => _result = outcome);
    } catch (_) {
      if (mounted) showRefused();
      rethrow;
    } finally {
      if (mounted) setState(() => _settling = false);
    }
  }

  bool get _canSettle => (_payments.isNotEmpty || widget.onlinePaid > 0) && _remaining <= 0 && !_settling;

  // A person's own items, capped at what is still owed (holderShare)
  String _shareOf(SettleHolder? holder) => holderShare(holder, _remaining);

  void _chooseHolder(SettleHolder holder) {
    setState(() {
      _accountHolder = holder;
      _amountStr = _shareOf(holder);
    });
  }

  // Cash, card and InstaPay start from all that is left, with nothing typed;
  // a tab starts from the chosen person's items
  void _pickTender(PaymentTender tender) {
    setState(() {
      _tender = tender;
      _amountStr = tender == PaymentTender.account ? _shareOf(_chosenHolder) : '';
    });
  }

  // An account payment has to name the tab it charges
  bool get _needsHolder => _tender == PaymentTender.account && _chosenHolder == null;

  /// What the button can do now. Taking the rest closes the bill in the same tap
  bool get _canAct => switch (_action.kind) {
        SettleActionKind.settle => _canSettle,
        SettleActionKind.add => !_settling && !_needsHolder,
        SettleActionKind.take => !_settling && !_needsHolder,
        SettleActionKind.none => false,
      };

  /// The one button: it adds the payment typed, or takes the rest and closes
  /// the bill with it, or closes a bill that has nothing left to take
  void _act() {
    if (!_canAct) return;
    final action = _action;
    if (action.kind == SettleActionKind.settle) {
      _settle();
      return;
    }
    final holder = _tender == PaymentTender.account ? _chosenHolder : null;
    setState(() {
      _payments
          .add(SettlePayment(tender: _tender, amount: action.amount, customerId: holder?.id, customerName: holder?.name));
      _accountHolder = null;
      _amountStr = '';
    });
    if (action.kind == SettleActionKind.take) _settle();
  }

  Future<void> _settle() async {
    final draft = widget.offline;
    if (draft != null) return _settleOffline(draft);
    _settling = true;
    showBusy();
    try {
      final outcome = await _service.settle(widget.ticket, List.of(_payments),
          requestId: _requestId, onlinePaid: widget.onlinePaid);
      if (!mounted) return;
      await showLanded(AppLocalizations.of(context)!.receiptNumber(outcome.receiptNumber), () => _result = outcome);
    } catch (e) {
      if (!mounted) return;
      final l10n = AppLocalizations.of(context)!;
      showRefused();
      showPosToast(context, PosToastType.error, e is SalesException ? e.message : l10n.failedToSettle);
    } finally {
      if (mounted) setState(() => _settling = false);
    }
  }

  void _close() => Navigator.of(context, rootNavigator: true).pop(_result);

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final result = _result;

    return PopScope(
      // Back is the header's way back: never mid-settle, and once settled it
      // carries the outcome as Done does
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_settling) _close();
      },
      child: ColoredBox(
        color: theme.colors.background,
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // The bill's frame: the way back (not while the money is on its way), what is
              // settled and its total
              SettleHeader(
                title: widget.title,
                total: _total,
                settled: result != null,
                onBack: _settling ? null : _close,
              ),
              Expanded(
                // The form gives way to the settled view with a fade, not a cut
                child: AnimatedSwitcher(
                  duration: Motion.base,
                  switchInCurve: Motion.enter,
                  switchOutCurve: Motion.exit,
                  child: result != null
                      ? KeyedSubtree(
                          key: const ValueKey('settled'),
                          child: Center(
                            child: SingleChildScrollView(
                              child: SettledView(result: result, onPrint: () => _paper.print(result), onDone: _close),
                            ),
                          ),
                        )
                      : KeyedSubtree(key: const ValueKey('form'), child: _form(context)),
                ),
              ),
              if (result == null) _foot(context),
            ],
          ),
        ),
      ),
    );
  }

  /// How it is paid: the tender, whose tab, the amount, the keypad
  List<Widget> _howPaid(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final notes = _tender == PaymentTender.cash ? settleCashNotes(_remaining) : const <double>[];
    return [
      TenderGrid(tenders: _tenders, selected: _tender, onSelect: _pickTender),
      // Whose tab. Always in view, even when there is only one person to
      // choose: a charge must never land on a tab nobody saw.
      if (_tender == PaymentTender.account && _holders.isNotEmpty) ...[
        const SizedBox(height: Sizes.gap),
        Text(l10n.whoseAccount, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
        const SizedBox(height: Sizes.gapSm),
        for (final holder in _holders) ...[
          HolderButton(
            holder: holder,
            chosen: _chosenHolder?.id == holder.id,
            showBalance: widget.offline == null,
            onChoose: () => _chooseHolder(holder),
          ),
          const SizedBox(height: Sizes.gapSm),
        ],
      ],
      const SizedBox(height: Sizes.gap),
      // Nothing typed is all that is left
      SettleAmount(
        typed: _amountStr,
        placeholder: _tender != PaymentTender.account && _remaining > 0 ? amountText(_remaining) : '0',
      ),
      // Exactly what is left needs no note: it is what is taken with nothing typed
      if (notes.isNotEmpty) ...[
        const SizedBox(height: Sizes.gap),
        CashNotes(
          notes: notes,
          picked: _amountStr.isNotEmpty ? _entered : null,
          onTap: _settling
              ? null
              : (note) => setState(() => _amountStr = _amountStr.isNotEmpty && _entered == note ? '' : amountText(note)),
        ),
      ],
      const SizedBox(height: Sizes.gap),
      NumericKeypad(value: _amountStr, onChange: (v) => setState(() => _amountStr = v)),
    ];
  }

  /// What is being paid: the bill's lines, what guests paid online, whose
  /// rounds, and the payments taken so far
  List<Widget> _whatPaid(BuildContext context, {required bool withLines}) {
    final lines = widget.ticket.lines;
    return [
      if (withLines && lines.isNotEmpty) ...[
        SettleLineList(lines: lines),
        const SizedBox(height: Sizes.gapLg),
      ],
      if (widget.onlinePaid > 0) ...[
        OnlinePaidNote(amount: widget.onlinePaid),
        const SizedBox(height: Sizes.gapLg),
      ],
      if (widget.offline == null && _holders.length > 1 && _unnamed.isNotEmpty) ...[
        WhoseRoundsCard(unnamed: _unnamed, holders: _holders, onName: _naming ? null : _nameLine),
        const SizedBox(height: Sizes.gapLg),
      ],
      PaymentsTaken(
        payments: _payments,
        onRemove: _settling
            ? null
            : (index) => setState(() {
                  _payments.removeAt(index);
                  _amountStr = '';
                }),
      ),
    ];
  }

  Widget _form(BuildContext context) => SettleForm(
        howPaid: _howPaid(context),
        whatPaid: (withLines) => _whatPaid(context, withLines: withLines),
      );

  Widget _foot(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final action = _action;
    final way = tenderLabel(l10n, _tender);
    return SettleFoot(
      label: switch (action.kind) {
        SettleActionKind.settle => l10n.settleAction,
        SettleActionKind.add => l10n.settleAddPayment(way),
        _ => l10n.settleTake(way),
      },
      amount: action.kind == SettleActionKind.settle
          ? null
          : (action.kind == SettleActionKind.add ? action.amount : _remaining),
      phase: phase,
      doneLabel: doneLabel,
      // Online payments alone may cover the bill: nothing to take here then
      onAct: _canAct ? _act : null,
      remaining: _remaining,
      changeDue: _changeDue,
    );
  }
}
