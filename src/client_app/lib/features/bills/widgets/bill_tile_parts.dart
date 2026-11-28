import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/utils/money.dart';
import '../models/bill.dart';
import 'bill_slip.dart';

/// What the till did with the bill: paid (and on which receipt), on the customer's tab, voided, or still open
class BillStatusChip extends StatelessWidget {
  final Bill bill;

  const BillStatusChip({super.key, required this.bill});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final (Color fill, Color ink, String label, bool dot) = bill.isVoided
        ? (c.muted, c.mutedForeground, l10n.voided, false)
        : !bill.isSettled
            ? (NinjaColors.warning.withValues(alpha: 0.15), NinjaColors.warningSolid, l10n.unpaid, true)
            : (
                NinjaColors.success.withValues(alpha: 0.12),
                c.brightness == Brightness.dark ? NinjaColors.success : NinjaColors.successInk,
                '${bill.paidWith == 'Account' ? l10n.onYourTab : l10n.paid}${bill.receiptNumber != null ? ' ${l10n.receiptShort(bill.receiptNumber!)}' : ''}',
                false,
              );
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: ShapeDecoration(color: fill, shape: const StadiumBorder()),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (dot) ...[Container(width: 6, height: 6, decoration: BoxDecoration(color: ink, shape: BoxShape.circle)), const SizedBox(width: 6)],
          Text(label, style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w700, color: ink, fontFeatures: NinjaTypography.tabular))),
        ],
      ),
    );
  }
}

/// One of the customer's own lines, or the place's time, whole. A round the
/// till named nobody for is muted: on the bill, but not read as theirs.
class BillLineRow extends ConsumerWidget {
  final BillLine line;

  const BillLineRow({super.key, required this.line});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final money = ref.watch(moneyProvider);
    final details = line.details?.localized(context);
    final ink = line.isUnassigned ? colors.mutedForeground : colors.foreground;

    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              if (line.isTime)
                Icon(LucideIcons.timer, size: 14, color: colors.mutedForeground)
              else
                AppText('${hoursOf(line.qty)}x', style: TextStyle(fontSize: 14, color: colors.mutedForeground)),
              const SizedBox(width: 4),
              Expanded(
                child: Opacity(
                  opacity: line.paid ? 0.5 : 1,
                  child: AppText(line.description.localized(context), style: TextStyle(fontSize: 14, color: ink)),
                ),
              ),
              // Paid for at the till already, the bill still open: said on the item, which steps back
              if (line.paid) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
                  decoration: BoxDecoration(
                    color: NinjaColors.success.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: AppText(
                    AppLocalizations.of(context)!.paid,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: colors.brightness == Brightness.dark ? NinjaColors.success : NinjaColors.successInk,
                    ),
                  ),
                ),
              ],
              const SizedBox(width: 8),
              Opacity(
                opacity: line.paid ? 0.5 : 1,
                child: AppText(
                  money(line.total),
                  style: TextStyle(fontSize: 14, color: ink, fontFeatures: const [FontFeature.tabularFigures()]),
                ),
              ),
            ],
          ),
          if (line.isTime)
            Padding(
              padding: const EdgeInsetsDirectional.only(start: 24),
              child: AppText(
                '${l10n.hoursShort(tidyHours(line.qty))} × ${money(line.unitPrice)}${l10n.perHourShort}',
                style: TextStyle(
                    fontSize: 12, color: colors.mutedForeground, fontFeatures: const [FontFeature.tabularFigures()]),
              ),
            )
          else if (details != null && details.isNotEmpty)
            Padding(
              padding: const EdgeInsetsDirectional.only(start: 24),
              child: AppText(details, style: TextStyle(fontSize: 12, color: colors.mutedForeground)),
            ),
        ],
      ),
    );
  }
}
