import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/motion/motion.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/models/money.dart';
import '../../../core/theme/type_roles.dart';
import '../../../core/widgets/count_column.dart';
import '../../../core/widgets/paid_tag.dart';
import '../../../l10n/app_localizations.dart';
import '../../tickets/models/settle.dart';
import '../../tickets/models/ticket_detail.dart';
import '../application/settle_service.dart';
import 'settle_parts.dart';
import '../tenders.dart';

const _tabular = [FontFeature.tabularFigures()];

/// The bill's lines as the settle page lists them: the count in one column
/// as wide as its widest (a room's hours, 1.25, are wider than a whole count),
/// the item and whose it was, and a line taken earlier as a part payment
/// dimmed and tagged: on the bill, not in what is due now
class SettleLineList extends StatelessWidget {
  final List<TicketLineView> lines;

  const SettleLineList({super.key, required this.lines});

  static String _count(TicketLineView line) =>
      line.qty == line.qty.roundToDouble() ? '${line.qty.toInt()}×' : '${line.qty}×';

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final countStyle = theme.type.body.copyWith(color: theme.colors.mutedForeground, fontFeatures: _tabular);
    final countWidth = countColumnWidth(context, [for (final line in lines) _count(line)], countStyle, min: 32) + 8;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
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
                    child: Text(_count(line), maxLines: 1, softWrap: false, style: countStyle),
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
                if (line.paid) ...[
                  const Padding(padding: EdgeInsets.only(top: 2), child: PaidTag()),
                  const SizedBox(width: 8),
                ],
                PaidDim(
                  paid: line.paid,
                  child: Text(money(context, line.total), style: theme.type.body.copyWith(fontFeatures: _tabular)),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

/// Guests paid part from their phones: the server adds it, the till takes the rest
class OnlinePaidNote extends StatelessWidget {
  final double amount;

  const OnlinePaidNote({super.key, required this.amount});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final brightness = Theme.of(context).brightness;
    return Container(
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
              Text('−${money(context, amount)}',
                  style: theme.type.body
                      .copyWith(fontWeight: FontWeight.w600, color: AppColors.emerald(brightness), fontFeatures: _tabular)),
            ],
          ),
          Text(l10n.settleRemainingOnly, style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
        ],
      ),
    );
  }
}

/// A round the till named nobody for, on a bill with more than one tab:
/// whose is it? A tap names it; ignoring it is fine, the bill settles either way.
class WhoseRoundsCard extends StatelessWidget {
  final List<TicketLineView> unnamed;
  final List<SettleHolder> holders;

  /// Null while a round is being named
  final void Function(TicketLineView line, SettleHolder holder)? onName;

  const WhoseRoundsCard({super.key, required this.unnamed, required this.holders, required this.onName});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final onName = this.onName;
    return Container(
      padding: const EdgeInsets.all(Sizes.gap),
      decoration: BoxDecoration(
        border: Border.all(color: theme.colors.border),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.whoseRounds, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
          for (final line in unnamed) ...[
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
                for (final holder in holders)
                  SizedBox(
                    height: Sizes.controlSmall,
                    child: FButton(
                      variant: FButtonVariant.outline,
                      mainAxisSize: MainAxisSize.min,
                      onPress: onName == null ? null : () => onName(line, holder),
                      child: Text(holder.name.isEmpty ? l10n.guest : holder.name, style: theme.type.buttonSmall),
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

/// The payments taken so far. A payment slides in from the reading edge; one
/// taken off folds away and the others close up
class PaymentsTaken extends StatelessWidget {
  final List<SettlePayment> payments;

  /// Null while the settle is on its way
  final void Function(int index)? onRemove;

  const PaymentsTaken({super.key, required this.payments, required this.onRemove});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final onRemove = this.onRemove;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TypeLabel(l10n.payments),
        const SizedBox(height: Sizes.gapSm),
        if (payments.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: Sizes.gap),
            child: Text(l10n.noPaymentsYet, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
          )
        else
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
              for (final (index, payment) in payments.indexed)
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
                        // Takes the leading space and ellipsizes a long account label (the tab
                        // and its holder) so it never pushes the amount onto a new line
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
                          style: theme.type.heading.copyWith(fontFeatures: _tabular),
                        ),
                        const SizedBox(width: 4),
                        SizedBox.square(
                          dimension: Sizes.controlSmall,
                          child: FButton.icon(
                            variant: FButtonVariant.ghost,
                            onPress: onRemove == null ? null : () => onRemove(index),
                            child: const Icon(FIcons.x, size: Sizes.iconSmall),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
      ],
    );
  }
}

/// The amount being typed. Its figures always read left to right; it sits at
/// the end of its box in the screen's own direction (right in English, left
/// in Arabic), where every other amount on the page sits. Nothing typed shows
/// [placeholder] quietly until an amount takes its place.
class SettleAmount extends StatelessWidget {
  final String typed;
  final String placeholder;

  const SettleAmount({super.key, required this.typed, required this.placeholder});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final amountEnd = Directionality.of(context) == TextDirection.rtl ? Alignment.centerLeft : Alignment.centerRight;
    return Directionality(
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
          child: Text(
            typed.isNotEmpty ? typed : placeholder,
            maxLines: 1,
            // The figures sit in the middle of their line: the font keeps more room over them
            // than under, which read as a gap above the amount
            style: theme.typography.xl3.copyWith(
              fontWeight: FontWeight.w700,
              fontFeatures: _tabular,
              height: 1,
              leadingDistribution: TextLeadingDistribution.even,
              color: typed.isEmpty ? theme.colors.mutedForeground.withValues(alpha: 0.6) : null,
            ),
            textHeightBehavior: const TextHeightBehavior(leadingDistribution: TextLeadingDistribution.even),
          ),
        ),
      ),
    );
  }
}

/// Cash handed over, one tap: the note it was paid with. Four to a row
/// whatever there are, so each is the same width. A second tap on the note
/// picked takes it back.
class CashNotes extends StatelessWidget {
  final List<double> notes;

  /// The note picked, if one is
  final double? picked;

  /// Null while the settle is on its way
  final ValueChanged<double>? onTap;

  const CashNotes({super.key, required this.notes, required this.picked, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final onTap = this.onTap;
    return Row(
      children: [
        for (final (index, note) in notes.indexed) ...[
          if (index > 0) const SizedBox(width: 8),
          Expanded(
            child: SizedBox(
              height: Sizes.control,
              child: FButton(
                variant: picked == note ? null : FButtonVariant.outline,
                onPress: onTap == null ? null : () => onTap(note),
                child: Flexible(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(amountText(note), maxLines: 1, style: theme.type.button.copyWith(fontFeatures: _tabular)),
                  ),
                ),
              ),
            ),
          ),
        ],
        for (var blank = notes.length; blank < 4; blank++) ...[
          const SizedBox(width: 8),
          const Expanded(child: SizedBox.shrink()),
        ],
      ],
    );
  }
}

/// The settle page's frame across the top: the way back (a close once it is
/// settled; null while the money is on its way), what is settled, its total
class SettleHeader extends StatelessWidget {
  final String? title;
  final double total;
  final bool settled;
  final VoidCallback? onBack;

  const SettleHeader({super.key, required this.title, required this.total, required this.settled, required this.onBack});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final title = this.title ?? '';
    return Container(
      height: Sizes.header,
      padding: const EdgeInsets.symmetric(horizontal: Sizes.gap, vertical: Sizes.gapSm),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: theme.colors.border))),
      child: Row(
        children: [
          SizedBox.square(
            dimension: Sizes.control,
            child: FButton.icon(
              variant: FButtonVariant.ghost,
              onPress: onBack,
              child: Icon(settled ? FIcons.x : FIcons.arrowLeft, size: Sizes.iconNav),
            ),
          ),
          const SizedBox(width: Sizes.gapSm),
          Expanded(
            child: Text.rich(
              TextSpan(
                text: l10n.settleTitle,
                style: theme.type.title,
                children: [
                  if (title.isNotEmpty)
                    TextSpan(text: ' · $title', style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
                ],
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(width: Sizes.gap),
          Text(money(context, total), style: theme.type.title.copyWith(fontFeatures: _tabular)),
        ],
      ),
    );
  }
}

/// The bar across the foot, as on the bill: what is left (and the change) at
/// the start, the one button at the end. It says what the tap does: the way
/// picked ([label]), and the money it takes ([amount]; none for a settle).
class SettleFoot extends StatelessWidget {
  final String label;
  final double? amount;
  final MorphPhase phase;
  final String? doneLabel;

  /// Null when the button can do nothing now
  final VoidCallback? onAct;
  final double remaining;
  final double changeDue;

  const SettleFoot({
    super.key,
    required this.label,
    required this.amount,
    required this.phase,
    required this.doneLabel,
    required this.onAct,
    required this.remaining,
    required this.changeDue,
  });

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final brightness = Theme.of(context).brightness;
    final phone = MediaQuery.sizeOf(context).width < 600;
    final amount = this.amount;
    final settleAmount = amount == null ? '' : ' · ${money(context, amount)}';
    // What the button says, whole: its width follows it where 300 is not enough
    final settleWords = '$label$settleAmount';
    final settle = MorphButton(
      phase: phase,
      solid: onAct != null || phase != MorphPhase.idle,
      onPressed: onAct,
      doneLabel: doneLabel,
      doneIcon: FIcons.receipt,
      color: theme.colors.primary,
      onColor: theme.colors.primaryForeground,
      successColor: AppColors.emerald(brightness),
      labelStyle: theme.type.mainAction,
      semanticsLabel: l10n.confirmSettle,
      label: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Flexible(child: Text(label, overflow: TextOverflow.ellipsis)),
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
          value: money(context, remaining),
          amount: remaining,
          color: remaining > 0 ? theme.colors.destructive : AppColors.emerald(brightness),
        ),
        AnimatedSize(
          duration: Motion.base,
          curve: Motion.enter,
          child: changeDue > 0
              ? SettleTotalsRow(
                  label: l10n.changeDue,
                  value: money(context, changeDue),
                  amount: changeDue,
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
              children: [figures, const SizedBox(height: Sizes.gap), settle],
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

/// How the settle page lays out. Wide: what is paid beside how, as the bill's
/// lines sit beside the room's panel. Narrow: how first (the keypad is what
/// the hand is after), then the payments taken; the lines are on the bill
/// behind. [whatPaid] is asked with or without the bill's lines.
class SettleForm extends StatelessWidget {
  final List<Widget> howPaid;
  final List<Widget> Function(bool withLines) whatPaid;

  const SettleForm({super.key, required this.howPaid, required this.whatPaid});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final width = MediaQuery.sizeOf(context).width;
    Widget scroll(List<Widget> children) => SingleChildScrollView(
          padding: const EdgeInsets.all(Sizes.gapLg),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        );
    if (width < 900) {
      return scroll([...howPaid, const SizedBox(height: Sizes.gapXl), ...whatPaid(false)]);
    }
    return Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(child: scroll(whatPaid(true))),
        Container(
          width: width >= 1280 ? 440 : 400,
          decoration: BoxDecoration(
            color: theme.colors.muted.withValues(alpha: 0.4),
            border: BorderDirectional(start: BorderSide(color: theme.colors.border)),
          ),
          child: scroll(howPaid),
        ),
      ],
    );
  }
}
