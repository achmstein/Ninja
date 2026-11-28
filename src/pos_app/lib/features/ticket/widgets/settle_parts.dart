import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/motion/motion.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../../l10n/app_localizations.dart';
import '../../customers/providers/customer_providers.dart';
import '../../tickets/models/enums.dart';
import '../../../core/theme/type_roles.dart';
import '../application/settle_service.dart';

/// Someone on this bill with an account, and what their share comes to.
/// One tab the bill can go on: the person, what they already owe (so the
/// cashier is never adding to a tab blind), and their share of this bill.
class HolderButton extends ConsumerWidget {
  final SettleHolder holder;
  final bool chosen;
  final bool showBalance;
  final VoidCallback onChoose;

  const HolderButton({super.key, required this.holder, required this.chosen, required this.showBalance, required this.onChoose});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final tab = showBalance ? ref.watch(tabAccountProvider(holder.id)) : null;
    final owed = tab?.value?.balance ?? 0;
    final owedText = tab?.when(
      loading: () => '…',
      error: (_, _) => null,
      data: (account) => account == null ? l10n.noTab : l10n.owesAmount(money(context, owed > 0 ? owed : 0)),
    );
    final small = theme.type.buttonSmall.copyWith(fontFeatures: tabular);

    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: Sizes.control),
      child: FButton(
        variant: chosen ? null : FButtonVariant.outline,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        onPress: onChoose,
        suffix: Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (owedText != null) Text(owedText, style: small.copyWith(color: !chosen && owed > 0 ? theme.colors.destructive : null)),
            if (holder.subtotal > 0) Text(l10n.thisBill(money(context, holder.subtotal)), style: small),
          ],
        ),
        // The name gives way to the figures beside it: on a phone a long one
        // is wider than what they leave, and only as part of the button's row
        // does it shorten instead of pushing them off the edge
        child: Flexible(
          child: Text(
            holder.name.isNotEmpty ? holder.name : l10n.guest,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: theme.type.button,
          ),
        ),
      ),
    );
  }
}

class SettleTotalsRow extends StatelessWidget {
  final String label;
  final String value;
  final double amount;
  final Color color;

  const SettleTotalsRow({super.key, required this.label, required this.value, required this.amount, required this.color});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Text(label, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
          const Spacer(),
          // Rolls as tenders come and go; the colour eases red to green
          TweenAnimationBuilder<Color?>(
            tween: ColorTween(end: color),
            duration: Motion.base,
            builder: (context, ink, _) => RollingNumber(
              value,
              value: amount,
              style: theme.type.heading.copyWith(color: ink),
            ),
          ),
        ],
      ),
    );
  }
}

/// The settled view: receipt number, change due, and a way out or to paper.
class SettledView extends StatelessWidget {
  final SettleOutcome result;
  final VoidCallback onPrint;
  final VoidCallback onDone;
  const SettledView({super.key, required this.result, required this.onPrint, required this.onDone});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final accountAmount = result.payments.where((p) => p.tender == PaymentTender.account).fold<double>(0, (sum, p) => sum + p.amount);

    Widget box(String label, String value, TextStyle valueStyle) => Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: theme.colors.secondary, borderRadius: BorderRadius.circular(Sizes.radiusCard)),
      child: Column(
        children: [
          Text(label, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
          Text(value, style: valueStyle),
        ],
      ),
    );

    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 448),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(FIcons.circleCheck, size: Sizes.iconHero, color: AppColors.emerald500),
            const SizedBox(height: 12),
            Text(
              l10n.ticketSettled,
              textAlign: TextAlign.center,
              style: theme.type.title,
            ),
            const SizedBox(height: 12),
            Text(
              result.provisionalReceiptNumber != null
                  ? l10n.provisionalReceipt(result.provisionalReceiptNumber!)
                  : l10n.receiptNumber(result.receiptNumber),
              textAlign: TextAlign.center,
              style: theme.type.figure,
            ),
            if (result.provisionalReceiptNumber != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.amber500.withValues(alpha: 0.1),
                  border: Border.all(color: AppColors.amber500.withValues(alpha: 0.5)),
                  borderRadius: BorderRadius.circular(Sizes.radius),
                ),
                child: Column(
                  children: [
                    Text(l10n.savedOffline, style: theme.type.heading),
                  ],
                ),
              ),
            ],
            if (result.change > 0) ...[
              const SizedBox(height: 12),
              box(
                l10n.changeDue,
                money(context, result.change),
                theme.type.figure,
              ),
            ],
            if (accountAmount > 0) ...[
              const SizedBox(height: 12),
              box(
                l10n.onCustomerTab,
                money(context, accountAmount),
                theme.type.figure,
              ),
            ],
            const SizedBox(height: 20),
            Row(
              children: [
                Expanded(
                  child: SizedBox(
                    height: Sizes.controlLarge,
                    child: FButton(
                      variant: FButtonVariant.outline,
                      onPress: onDone,
                      child: Text(l10n.done, style: theme.type.button),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: SizedBox(
                    height: Sizes.controlLarge,
                    child: FButton(
                      onPress: onPrint,
                      prefix: const Icon(FIcons.printer, size: Sizes.icon),
                      child: Text(l10n.print, style: theme.type.button),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
