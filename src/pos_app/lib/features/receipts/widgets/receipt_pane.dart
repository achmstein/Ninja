import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:uuid/uuid.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/models/dates.dart';
import '../../../core/models/friendly_day.dart';
import '../../../core/models/money.dart';
import '../../../core/network/api_errors.dart';
import '../../../core/printing/print_service.dart';
import '../../../core/services/branch_names.dart';
import '../../../core/theme/type_roles.dart';
import '../../../core/utils/bidi.dart';
import '../../../core/widgets/count_column.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../core/widgets/skeleton.dart';
import '../../../l10n/app_localizations.dart';
import '../../shifts/providers/shifts_provider.dart';
import '../../ticket/dialogs/change_tender_dialog.dart';
import '../../ticket/refund_math.dart';
import '../../ticket/tenders.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/refund.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../tickets/providers/tickets_provider.dart';
import '../../tickets/data/tickets_repository.dart';

part 'receipt_pane_receipt.dart';
part 'receipt_pane_band.dart';

/// One closed bill, worked on where it is picked: beside the receipts list.
/// Its head says whose it is and, quietly, its number, when it closed and who
/// closed it. Under the head one band holds the money: what it came to, once,
/// and how it was paid, the way it was paid being a button that puts it right
/// (Cash pressed, InstaPay sent). Then what was on it, and what went back
/// since. Nothing is said twice: no second total, no list of payments
/// repeating the amount. And what is done to a closed bill is done here: it
/// is printed again, and an owner gives money back, the same pane turning to
/// the refund and back. The web till's ReceiptPreview is the same.
class ReceiptPane extends ConsumerStatefulWidget {
  final int ticketId;

  /// The row's own title: the place, or the name on the bill
  final String title;

  /// Called once a refund is made, so the list can say what went back
  final VoidCallback? onChanged;

  const ReceiptPane({super.key, required this.ticketId, required this.title, this.onChanged});

  @override
  ConsumerState<ReceiptPane> createState() => _ReceiptPaneState();
}

class _ReceiptPaneState extends ConsumerState<ReceiptPane> {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  // The pane is the receipt, or the refund being made against it
  bool _refunding = false;
  final Map<int, double> _picked = {};
  final _reason = TextEditingController();
  PaymentTender _tender = PaymentTender.cash;
  String? _holderId;
  bool _pending = false;
  bool _printing = false;
  // One per refund being made: a retry on a poor line is the same refund
  String _requestId = const Uuid().v4();

  @override
  void initState() {
    super.initState();
    _reason.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  void _leave() => setState(() {
        _refunding = false;
        _picked.clear();
        _reason.clear();
        _tender = PaymentTender.cash;
        _holderId = null;
        _requestId = const Uuid().v4();
      });

  Future<void> _print(TicketDetail ticket) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _printing = true);
    try {
      await ref.read(printServiceProvider).printReceipt(ticket, l10n: l10n, locale: Localizations.localeOf(context));
      if (mounted) showPosToast(context, PosToastType.success, l10n.printed);
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describePrintError(e, l10n));
    } finally {
      if (mounted) setState(() => _printing = false);
    }
  }

  Future<void> _submit(TicketDetail ticket, List<RefundEntry> entries, RefundHolder? holder) async {
    final l10n = AppLocalizations.of(context)!;
    final onAccount = _tender == PaymentTender.account;
    setState(() => _pending = true);
    try {
      final result = await ref.read(ticketsRepositoryProvider).refund(
            ticket.id,
            RefundRequest(
              lines: [
                for (final entry in entries)
                  if ((_picked[entry.line.id] ?? 0) > 0)
                    RefundLineRequest(lineId: entry.line.id, qty: _picked[entry.line.id]!),
              ],
              reason: _reason.text.trim(),
              tender: onAccount ? PaymentTender.account : PaymentTender.cash,
              customerId: onAccount ? holder?.id : null,
              customerName: onAccount ? holder?.name : null,
            ),
            requestId: _requestId,
          );
      ref.invalidate(ticketProvider(ticket.id));
      unawaited(ref.read(openTicketsProvider.notifier).refresh());
      unawaited(ref.read(currentShiftProvider.notifier).refresh());
      widget.onChanged?.call();
      if (!mounted) return;
      showPosToast(context, PosToastType.success, l10n.ticketRefunded(money(context, result.amount), result.number));
      setState(() => _pending = false);
      _leave();
    } catch (e) {
      if (!mounted) return;
      setState(() => _pending = false);
      showPosToast(context, PosToastType.error, describeError(e, l10n));
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final ticket = ref.watch(ticketProvider(widget.ticketId));
    final rule = BorderSide(color: theme.colors.border);

    return ticket.when(
      skipLoadingOnReload: true,
      skipLoadingOnRefresh: true,
      loading: () => Skeleton(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < 6; i++) ...[
                skeletonBar(context, widthFactor: i.isEven ? 0.6 : 0.4, height: 16),
                const SizedBox(height: 16),
              ],
            ],
          ),
        ),
      ),
      error: (e, _) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(describeError(e, l10n),
              textAlign: TextAlign.center, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
        ),
      ),
      data: (ticket) => _receipt(context, ticket, rule),
    );
  }



  List<Widget> _refundBody(BuildContext context, TicketDetail ticket, List<RefundEntry> entries,
      List<RefundHolder> holders, RefundHolder? holder, double preview) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final divider = Container(height: 1, color: theme.colors.border);
    // Back to a tab only where the business runs tabs, or a tab paid this bill (it can still be paid back)
    final offerAccount = ref.watch(featuresProvider.select((f) => f.tabs)) || holders.isNotEmpty;
    final all = everythingPicked(entries, _picked);
    final quick = [l10n.refundReasonWrongOrder, l10n.refundReasonUnhappy, l10n.refundReasonUnavailable];

    Widget choice(String text, {required bool picked, required VoidCallback? onPress, IconData? icon}) => SizedBox(
          height: Sizes.control,
          child: FButton(
            variant: picked ? null : FButtonVariant.outline,
            mainAxisSize: MainAxisSize.min,
            onPress: onPress,
            prefix: icon == null ? null : Icon(icon, size: Sizes.icon),
            child: Text(text, maxLines: 1, style: theme.type.button),
          ),
        );

    return [
      ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 56),
        child: Row(
          children: [
            Expanded(
              child: Text(l10n.refundHint(money(context, refundRemainder(ticket))),
                  style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
            ),
            SizedBox(
              height: Sizes.controlSmall,
              child: FButton(
                variant: FButtonVariant.outline,
                mainAxisSize: MainAxisSize.min,
                onPress: all || entries.isEmpty
                    ? null
                    : () => setState(() {
                          for (final entry in entries) {
                            _picked[entry.line.id] = entry.left;
                          }
                        }),
                child: Text(l10n.refundEverything, style: theme.type.buttonSmall),
              ),
            ),
          ],
        ),
      ),
      divider,
      if (entries.isEmpty)
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 40),
          child: Text(l10n.nothingLeftToRefund, textAlign: TextAlign.center, style: muted),
        )
      else
        // Picked as lines are picked on an order: a tap ticks the row, and all that is left of it
        // comes back. A row with more than one shows its count once ticked, to give back fewer
        for (final entry in entries) ...[
          Builder(builder: (context) {
            final count = _picked[entry.line.id] ?? 0;
            final picked = count > 0;
            final several = entry.left > 1 || entry.left != entry.left.roundToDouble();
            void set(double value) => setState(() => _picked[entry.line.id] = value.clamp(0, entry.left).toDouble());
            return Container(
              constraints: const BoxConstraints(minHeight: 64),
              color: picked ? theme.colors.secondary : null,
              child: Row(
                children: [
                  Expanded(
                    child: Semantics(
                      checked: picked,
                      child: FTappable(
                        onPress: _pending ? null : () => set(picked ? 0 : entry.left),
                        child: Padding(
                          padding: const EdgeInsets.all(8),
                          child: Row(
                            children: [
                              Container(
                                width: 24,
                                height: 24,
                                decoration: BoxDecoration(
                                  color: picked ? theme.colors.primary : null,
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(
                                    color: picked
                                        ? theme.colors.primary
                                        : theme.colors.mutedForeground.withValues(alpha: 0.5),
                                  ),
                                ),
                                child: picked
                                    ? Icon(FIcons.check, size: Sizes.iconSmall, color: theme.colors.primaryForeground)
                                    : null,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(entry.line.description?.localized(context) ?? '',
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
                                    Text(
                                        '${l10n.leftToRefund(entry.left.round())} · ${money(context, entry.line.unitPrice)}',
                                        style: muted.copyWith(fontFeatures: tabular)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  if (picked && several) ...[
                    SizedBox.square(
                      dimension: 44,
                      child: FButton.icon(
                        variant: FButtonVariant.outline,
                        onPress: _pending ? null : () => set(count - refundStep(entry)),
                        child: const Icon(FIcons.minus, size: Sizes.iconSmall),
                      ),
                    ),
                    SizedBox(
                      width: 44,
                      child: Text(_qty(count),
                          textAlign: TextAlign.center, style: theme.type.body.copyWith(fontWeight: FontWeight.w600, fontFeatures: tabular)),
                    ),
                    SizedBox.square(
                      dimension: 44,
                      child: FButton.icon(
                        variant: FButtonVariant.outline,
                        onPress: _pending || count >= entry.left ? null : () => set(count + refundStep(entry)),
                        child: const Icon(FIcons.plus, size: Sizes.iconSmall),
                      ),
                    ),
                    const SizedBox(width: 8),
                  ],
                ],
              ),
            );
          }),
          divider,
        ],

      // Why: mandatory, it is the audit trail. The usual ones are a tap; any other is typed
      _label(l10n.reason),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final why in quick)
            choice(why, picked: _reason.text == why, onPress: () => _reason.text = why),
        ],
      ),
      const SizedBox(height: 8),
      FTextField(
        control: FTextFieldControl.managed(controller: _reason),
        hint: l10n.refundReasonOther,
        maxLines: 1,
      ),

      // Where the money goes back: the drawer, or a tab that paid
      _label(l10n.refundGoesTo),
      Row(
        children: [
          Expanded(
            child: choice(l10n.cash,
                icon: FIcons.banknote,
                picked: _tender == PaymentTender.cash,
                onPress: () => setState(() => _tender = PaymentTender.cash)),
          ),
          if (offerAccount) ...[
            const SizedBox(width: 8),
            Expanded(
              child: choice(l10n.account,
                  icon: FIcons.user,
                  picked: _tender == PaymentTender.account,
                  onPress: holders.isEmpty ? null : () => setState(() => _tender = PaymentTender.account)),
            ),
          ],
        ],
      ),
      if (_tender == PaymentTender.account && holders.length > 1) ...[
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final h in holders)
              choice(h.name.isEmpty ? h.id : h.name,
                  picked: holder?.id == h.id, onPress: () => setState(() => _holderId = h.id)),
          ],
        ),
      ],
    ];
  }
}

String _qty(double qty) => qty == qty.roundToDouble() ? qty.toStringAsFixed(0) : qty.toString();

/// The day in words and the time: "Today 1:25 AM", never a full date on every line
String _when(BuildContext context, DateTime at) => '${friendlyDay(context, at)} ${formatTime(context, at)}';
