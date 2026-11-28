import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:uuid/uuid.dart';
import '../../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/motion/motion.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import '../../../core/offline/offline_sale.dart';
import '../../../core/printing/print_service.dart';
import '../../../core/printing/printer_settings.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../../core/widgets/count_column.dart';
import '../../../core/widgets/numeric_keypad.dart';
import '../../../core/widgets/paid_tag.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../l10n/app_localizations.dart';
import '../../receipt/receipt_sheet.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/settle.dart';
import '../../places/models/place.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../tickets/data/tickets_repository.dart';
import '../settle_action.dart';
import '../tenders.dart';
import '../widgets/tender_grid.dart';
import '../../../core/theme/type_roles.dart';
import '../widgets/settle_parts.dart';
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

class _SettleScreenState extends ConsumerState<_SettleScreen> {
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
  // The settle button's shape: in flight, ticked, the receipt chip
  MorphPhase _phase = MorphPhase.idle;
  String? _doneLabel;
  // One idempotency key per dialog: a retried settle is the same settle
  final String _requestId = const Uuid().v4();

  SettleService get _service => ref.read(settleServiceProvider);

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

  Future<void> _print(SettleOutcome outcome, {bool auto = false}) async {
    final l10n = AppLocalizations.of(context)!;
    try {
      await ref
          .read(printServiceProvider)
          .printReceipt(
            widget.ticket,
            l10n: l10n,
            locale: Localizations.localeOf(context),
            paymentsOverride: [for (final p in outcome.payments) ReceiptPayment(tender: p.tender, amount: p.amount)],
            receiptNumberOverride: outcome.receiptNumber == 0 ? null : outcome.receiptNumber,
            provisionalReceiptNumber: outcome.provisionalReceiptNumber,
            kickDrawer: auto && outcome.payments.any((p) => p.tender == PaymentTender.cash),
          );
      if (mounted && !auto) showPosToast(context, PosToastType.success, l10n.printed);
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describePrintError(e, l10n));
    }
  }

  // The money is taken; the sale waits on the till for the network. The
  // receipt, with a number of the till's own, prints at once (opening the
  // drawer for cash), and so does a chit for the kitchen: the server's
  // kitchen tickets cannot reach the shop until the network is back.
  Future<void> _settleOffline(OfflineSaleDraft draft) async {
    setState(() {
      _settling = true;
      _phase = MorphPhase.busy;
    });
    try {
      final (outcome, sale) = await _service.keepOffline(draft, widget.ticket, List.of(_payments));
      if (!mounted) return;
      final number = outcome.provisionalReceiptNumber!;
      // The sale is safe in the queue: paper that fails only says so
      unawaited(_printOffline(outcome, sale));
      await _land(outcome, AppLocalizations.of(context)!.provisionalReceipt(number));
    } catch (_) {
      if (mounted) _shakeBack();
      rethrow;
    } finally {
      if (mounted) setState(() => _settling = false);
    }
  }

  // One after the other: the two may share a printer, which takes one job at a time
  Future<void> _printOffline(SettleOutcome outcome, OfflineSale sale) async {
    final l10n = AppLocalizations.of(context)!;
    final locale = Localizations.localeOf(context);
    final service = ref.read(printServiceProvider);
    if (service.isConfigured) {
      await _print(outcome, auto: true);
    }
    if (ref.read(printerSettingsProvider).offlineKitchenPrinter == null) return;
    try {
      await service.printOfflineKitchenChit(sale, l10n: l10n, locale: locale);
    } catch (_) {
      if (mounted) showPosToast(context, PosToastType.error, l10n.offlineKitchenChitFailed);
    }
  }

  // The button tells the story before the settled view takes over: a tick,
  // then the receipt number as a chip. The drawer has already opened.
  Future<void> _land(SettleOutcome outcome, String receipt) async {
    setState(() {
      _phase = MorphPhase.success;
      _doneLabel = receipt;
    });
    await Future<void>.delayed(const Duration(milliseconds: 420));
    if (!mounted) return;
    setState(() => _phase = MorphPhase.done);
    await Future<void>.delayed(const Duration(milliseconds: 650));
    if (!mounted) return;
    setState(() => _result = outcome);
  }

  // A refusal: one small shake and the button is a button again
  void _shakeBack() {
    setState(() => _phase = MorphPhase.error);
    Future<void>.delayed(Motion.slow, () {
      if (mounted && _phase == MorphPhase.error) setState(() => _phase = MorphPhase.idle);
    });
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
    setState(() {
      _settling = true;
      _phase = MorphPhase.busy;
    });
    try {
      final outcome = await _service.settle(widget.ticket, List.of(_payments),
          requestId: _requestId, onlinePaid: widget.onlinePaid);
      if (!mounted) return;
      await _land(outcome, AppLocalizations.of(context)!.receiptNumber(outcome.receiptNumber));
    } catch (e) {
      if (!mounted) return;
      final l10n = AppLocalizations.of(context)!;
      _shakeBack();
      showPosToast(context, PosToastType.error, e is SalesException ? e.message : l10n.failedToSettle);
    } finally {
      if (mounted) setState(() => _settling = false);
    }
  }

  void _close() => Navigator.of(context, rootNavigator: true).pop(_result);

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final result = _result;
    final rule = BorderSide(color: theme.colors.border);
    const tabular = [FontFeature.tabularFigures()];

    // The bill's frame: the way back, what is settled and its total
    final header = Container(
      height: Sizes.header,
      padding: const EdgeInsets.symmetric(horizontal: Sizes.gap, vertical: Sizes.gapSm),
      decoration: BoxDecoration(border: Border(bottom: rule)),
      child: Row(
        children: [
          SizedBox.square(
            dimension: Sizes.control,
            child: FButton.icon(
              variant: FButtonVariant.ghost,
              // Not while the money is on its way: the settle finishes first
              onPress: _settling ? null : _close,
              child: Icon(result != null ? FIcons.x : FIcons.arrowLeft, size: Sizes.iconNav),
            ),
          ),
          const SizedBox(width: Sizes.gapSm),
          Expanded(
            child: Text.rich(
              TextSpan(
                text: l10n.settleTitle,
                style: theme.type.title,
                children: [
                  if ((widget.title ?? '').isNotEmpty)
                    TextSpan(
                      text: ' · ${widget.title}',
                      style: theme.type.body.copyWith(color: theme.colors.mutedForeground),
                    ),
                ],
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(width: Sizes.gap),
          Text(money(context, _total),
              style: theme.type.title.copyWith(fontFeatures: tabular)),
        ],
      ),
    );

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
              header,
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
                              child: SettledView(result: result, onPrint: () => _print(result), onDone: _close),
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
    const tabular = [FontFeature.tabularFigures()];
    final amountEnd =
        Directionality.of(context) == TextDirection.rtl ? Alignment.centerLeft : Alignment.centerRight;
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
      // The amount being typed. Its figures always read left to right; it sits at the end of
      // its box in the screen's own direction (right in English, left in Arabic), where every
      // other amount on the page sits. Pinned to the right in both, it was at the start in Arabic
      Directionality(
        textDirection: TextDirection.ltr,
        child: Container(
          height: Sizes.controlLarge,
          alignment: amountEnd,
          padding: const EdgeInsets.symmetric(horizontal: Sizes.gapLg),
          decoration: BoxDecoration(color: theme.colors.muted, borderRadius: BorderRadius.circular(Sizes.radius)),
          // Shrinks to fit rather than clip: a phone's larger font setting overflows the box
          child: FittedBox(
            fit: BoxFit.scaleDown,
            alignment: amountEnd,
            // Nothing typed is all that is left, shown quietly until an amount takes its place
            child: Text(
              _amountStr.isNotEmpty
                  ? _amountStr
                  : (_tender != PaymentTender.account && _remaining > 0 ? amountText(_remaining) : '0'),
              maxLines: 1,
              // The figures sit in the middle of their line: the font keeps more room over them than
              // under, which read as a gap above the amount
              style: theme.typography.xl3.copyWith(
                fontWeight: FontWeight.w700,
                fontFeatures: tabular,
                height: 1,
                leadingDistribution: TextLeadingDistribution.even,
                color: _amountStr.isEmpty ? theme.colors.mutedForeground.withValues(alpha: 0.6) : null,
              ),
              textHeightBehavior: const TextHeightBehavior(leadingDistribution: TextLeadingDistribution.even),
            ),
          ),
        ),
      ),
      // Cash handed over, one tap: the note it was paid with. Exactly what is left needs no
      // button: it is what is taken with nothing typed. Four to a row whatever there are,
      // so each is the same width
      if (_tender == PaymentTender.cash && settleCashNotes(_remaining).isNotEmpty) ...[
        const SizedBox(height: Sizes.gap),
        Row(
          children: [
            for (final (index, note) in settleCashNotes(_remaining).indexed) ...[
              if (index > 0) const SizedBox(width: 8),
              Expanded(
                child: SizedBox(
                  height: Sizes.control,
                  child: FButton(
                    variant: _amountStr.isNotEmpty && _entered == note ? null : FButtonVariant.outline,
                    // A second tap on the note picked takes it back: all that is left again
                    onPress: _settling
                        ? null
                        : () => setState(
                            () => _amountStr = _amountStr.isNotEmpty && _entered == note ? '' : amountText(note)),
                    child: Flexible(
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(amountText(note),
                            maxLines: 1, style: theme.type.button.copyWith(fontFeatures: tabular)),
                      ),
                    ),
                  ),
                ),
              ),
            ],
            for (var blank = settleCashNotes(_remaining).length; blank < 4; blank++) ...[
              const SizedBox(width: 8),
              const Expanded(child: SizedBox.shrink()),
            ],
          ],
        ),
      ],
      const SizedBox(height: Sizes.gap),
      NumericKeypad(value: _amountStr, onChange: (v) => setState(() => _amountStr = v)),
    ];
  }

  /// What is being paid: the bill's lines, what guests paid online, whose
  /// rounds, and the payments taken so far
  List<Widget> _whatPaid(BuildContext context, {required bool withLines}) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final brightness = Theme.of(context).brightness;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final lines = widget.ticket.lines;
    String count(TicketLineView line) =>
        line.qty == line.qty.roundToDouble() ? '${line.qty.toInt()}×' : '${line.qty}×';
    final countStyle = theme.type.body.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular);
    // One column for the whole list, as wide as its widest count with a gap after it: a room's
    // hours (1.25) are wider than a whole count, and the names still start in one line
    final countWidth =
        withLines ? countColumnWidth(context, [for (final line in lines) count(line)], countStyle, min: 32) + 8 : 40.0;
    return [
      if (withLines && lines.isNotEmpty) ...[
        for (final (index, line) in lines.indexed) ...[
          if (index > 0) Container(height: 1, color: theme.colors.border),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: Sizes.gapSm),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: countWidth,
                  child: PaidDim(
                    paid: line.paid,
                    child: Text(count(line), maxLines: 1, softWrap: false, style: countStyle),
                  ),
                ),
                Expanded(
                  child: PaidDim(
                    paid: line.paid,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(line.description?.localized(context) ?? '',
                            maxLines: 2, overflow: TextOverflow.ellipsis, style: theme.type.body),
                        if ((line.customerName ?? '').isNotEmpty)
                          Text(line.customerName!, maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: Sizes.gap),
                // Taken earlier as a part payment: on the bill, not in what is due now
                if (line.paid) ...[
                  const Padding(padding: EdgeInsets.only(top: 2), child: PaidTag()),
                  const SizedBox(width: 8),
                ],
                PaidDim(
                  paid: line.paid,
                  child: Text(money(context, line.total), style: theme.type.body.copyWith(fontFeatures: tabular)),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: Sizes.gapLg),
      ],
      // Guests paid part from their phones: the server adds it, the till takes the rest
      if (widget.onlinePaid > 0) ...[
        Container(
          padding: const EdgeInsets.all(Sizes.gap),
          decoration: BoxDecoration(
            color: AppColors.emerald(brightness).withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(Sizes.radius),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(child: Text(l10n.paidOnline, style: theme.type.body)),
                  Text('−${money(context, widget.onlinePaid)}',
                      style: theme.type.body
                          .copyWith(fontWeight: FontWeight.w600, color: AppColors.emerald(brightness), fontFeatures: tabular)),
                ],
              ),
              Text(l10n.settleRemainingOnly, style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
            ],
          ),
        ),
        const SizedBox(height: Sizes.gapLg),
      ],
      // A round the till named nobody for, on a bill with more than one tab:
      // whose is it? A tap names it; ignoring it is fine, the bill settles
      // either way.
      if (widget.offline == null && _holders.length > 1 && _unnamed.isNotEmpty) ...[
        Container(
          padding: const EdgeInsets.all(Sizes.gap),
          decoration: BoxDecoration(
            border: Border.all(color: theme.colors.border),
            borderRadius: BorderRadius.circular(Sizes.radius),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(l10n.whoseRounds, style: muted),
              for (final line in _unnamed) ...[
                const SizedBox(height: Sizes.gapSm),
                Text(
                  '${line.description?.localized(context) ?? ''} · ${money(context, line.total)}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.type.detail,
                ),
                const SizedBox(height: Sizes.gapXs),
                Wrap(
                  spacing: Sizes.gapSm,
                  runSpacing: Sizes.gapSm,
                  children: [
                    for (final holder in _holders)
                      SizedBox(
                        height: Sizes.controlSmall,
                        child: FButton(
                          variant: FButtonVariant.outline,
                          mainAxisSize: MainAxisSize.min,
                          onPress: _naming ? null : () => _nameLine(line, holder),
                          child: Text(holder.name.isEmpty ? l10n.guest : holder.name, style: theme.type.buttonSmall),
                        ),
                      ),
                  ],
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: Sizes.gapLg),
      ],
      TypeLabel(l10n.payments),
      const SizedBox(height: Sizes.gapSm),
      if (_payments.isEmpty)
        Padding(
          padding: const EdgeInsets.symmetric(vertical: Sizes.gap),
          child: Text(l10n.noPaymentsYet, style: muted),
        )
      else
        // A payment slides in from the reading edge; one taken off folds
        // away and the others close up
        Presence(
          exitDuration: Motion.base,
          enter: (context, key, child) => SlideInItem(distance: 16, child: child),
          exit: (context, key, child, exit) => AnimatedBuilder(
            animation: exit,
            child: child,
            builder: (context, child) => Opacity(
              opacity: 1 - Motion.exit.transform(exit.value),
              child: Transform.scale(scale: 1 - 0.06 * exit.value, child: child),
            ),
          ),
          builder: (context, children) => ReflowScope(
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
          ),
          children: [
            for (final (index, payment) in _payments.indexed)
              Padding(
                key: ObjectKey(payment),
                padding: const EdgeInsets.only(bottom: Sizes.gapSm),
                child: Container(
                  constraints: const BoxConstraints(minHeight: Sizes.control),
                  padding: const EdgeInsetsDirectional.fromSTEB(Sizes.gap, 4, 4, 4),
                  decoration: BoxDecoration(
                    color: theme.colors.secondary.withValues(alpha: 0.5),
                    borderRadius: BorderRadius.circular(Sizes.radius),
                  ),
                  child: Row(
                    children: [
                      // Takes the leading space and ellipsizes a long account
                      // label (the tab and its holder) so it never pushes the
                      // amount onto a new line
                      Expanded(
                        child: Text(
                          payment.customerName != null
                              ? '${tenderLabel(l10n, payment.tender)} · ${payment.customerName}'
                              : tenderLabel(l10n, payment.tender),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.type.body,
                        ),
                      ),
                      const SizedBox(width: Sizes.gapSm),
                      Text(
                        money(context, payment.amount),
                        maxLines: 1,
                        softWrap: false,
                        style: theme.type.heading.copyWith(fontFeatures: tabular),
                      ),
                      const SizedBox(width: 4),
                      SizedBox.square(
                        dimension: Sizes.controlSmall,
                        child: FButton.icon(
                          variant: FButtonVariant.ghost,
                          onPress: _settling
                              ? null
                              : () => setState(() {
                                    _payments.removeAt(index);
                                    _amountStr = '';
                                  }),
                          child: const Icon(FIcons.x, size: Sizes.iconSmall),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
    ];
  }

  Widget _form(BuildContext context) {
    final theme = context.theme;
    final width = MediaQuery.sizeOf(context).width;
    Widget scroll(List<Widget> children) => SingleChildScrollView(
          padding: const EdgeInsets.all(Sizes.gapLg),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        );
    // Wide: what is paid beside how, as the bill's lines sit beside the room's
    // panel. Narrow: how first (the keypad is what the hand is after), then
    // the payments taken; the lines are on the bill behind
    if (width < 900) {
      return scroll([..._howPaid(context), const SizedBox(height: Sizes.gapXl), ..._whatPaid(context, withLines: false)]);
    }
    return Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(child: scroll(_whatPaid(context, withLines: true))),
        Container(
          width: width >= 1280 ? 440 : 400,
          decoration: BoxDecoration(
            color: theme.colors.muted.withValues(alpha: 0.4),
            border: BorderDirectional(start: BorderSide(color: theme.colors.border)),
          ),
          child: scroll(_howPaid(context)),
        ),
      ],
    );
  }

  /// The bar across the foot, as on the bill: what is left (and the change)
  /// at the start, the one button at the end. It says what the tap does: the
  /// way picked, and the money it takes
  Widget _foot(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final brightness = Theme.of(context).brightness;
    final phone = MediaQuery.sizeOf(context).width < 600;

    final action = _action;
    final way = tenderLabel(l10n, _tender);
    final settleLabel = switch (action.kind) {
      SettleActionKind.settle => l10n.settleAction,
      SettleActionKind.add => l10n.settleAddPayment(way),
      _ => l10n.settleTake(way),
    };
    final settleAmount = action.kind == SettleActionKind.settle
        ? ''
        : ' · ${money(context, action.kind == SettleActionKind.add ? action.amount : _remaining)}';
    // What the button says, whole: its width follows it where 300 is not enough
    final settleWords = '$settleLabel$settleAmount';
    final settle = MorphButton(
      phase: _phase,
      solid: _canAct || _phase != MorphPhase.idle,
      // Online payments alone may cover the bill: nothing to take here then
      onPressed: _canAct ? _act : null,
      doneLabel: _doneLabel,
      doneIcon: FIcons.receipt,
      color: theme.colors.primary,
      onColor: theme.colors.primaryForeground,
      successColor: AppColors.emerald(brightness),
      labelStyle: theme.type.mainAction,
      semanticsLabel: l10n.confirmSettle,
      label: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Flexible(child: Text(settleLabel, overflow: TextOverflow.ellipsis)),
          if (settleAmount.isNotEmpty) Text(settleAmount),
        ],
      ),
    );

    final figures = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SettleTotalsRow(
          label: l10n.remaining,
          value: money(context, _remaining),
          amount: _remaining,
          color: _remaining > 0 ? theme.colors.destructive : AppColors.emerald(brightness),
        ),
        AnimatedSize(
          duration: Motion.base,
          curve: Motion.enter,
          child: _changeDue > 0
              ? SettleTotalsRow(
                  label: l10n.changeDue,
                  value: money(context, _changeDue),
                  amount: _changeDue,
                  color: AppColors.emerald(brightness))
              : const SizedBox(width: double.infinity),
        ),
      ],
    );

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.gapLg, vertical: Sizes.gap),
      decoration: BoxDecoration(border: Border(top: BorderSide(color: theme.colors.border))),
      // A phone stacks the figures over the button; wider, one row
      child: phone
          ? Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                figures,
                const SizedBox(height: Sizes.gap),
                settle,
              ],
            )
          // The button is 300 wide, and wider only by what its words need (a tab's: Take On
          // account, with the money, ran past the edges of 300). Never a share of the bar: stretched
          // across it, the button was far wider than anything it said
          : LayoutBuilder(
              builder: (context, constraints) {
                final words = countColumnWidth(context, [settleWords], theme.type.mainAction, min: 0) + 48;
                final most = (constraints.maxWidth - Sizes.gapLg - 200).clamp(300.0, double.infinity);
                return Row(
                  children: [
                    Expanded(
                      child: Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 360), child: figures),
                      ),
                    ),
                    const SizedBox(width: Sizes.gapLg),
                    AnimatedContainer(
                      duration: Motion.base,
                      curve: Motion.enter,
                      width: words.clamp(300.0, most),
                      child: settle,
                    ),
                  ],
                );
              },
            ),
    );
  }
}
