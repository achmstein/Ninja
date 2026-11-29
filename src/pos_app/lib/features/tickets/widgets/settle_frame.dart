import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/motion/motion.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/models/money.dart';
import '../../../core/theme/type_roles.dart';
import '../../../core/widgets/count_column.dart';
import '../../../l10n/app_localizations.dart';
import 'settle_parts.dart';

const _tabular = [FontFeature.tabularFigures()];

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
