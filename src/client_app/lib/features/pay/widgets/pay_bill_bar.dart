import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/ui/ui.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/utils/money.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../bills/providers/bills_providers.dart';
import '../models/pay.dart';
import '../providers/pay_providers.dart';
import 'pay_sheet.dart';
import 'pay_sheet_parts.dart';

/// Under an open bill, when the business takes payments at the table: what the
/// table has paid online so far and what is left, and the two ways to pay
/// it from the phone. Nothing at all when the business does not.
class PayBillBar extends ConsumerWidget {
  final int ticketId;

  const PayBillBar({super.key, required this.ticketId});

  Future<void> _open(BuildContext context, WidgetRef ref, {required bool split}) async {
    final source = PaySource.ticket(ticketId);
    await showPaySheet(context, source, split: split);
    ref.invalidate(payViewProvider(source));
    unawaited(ref.read(myBillsProvider.notifier).refresh());
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(featuresProvider).onlinePayments) return const SizedBox.shrink();
    final view = ref.watch(payViewProvider(PaySource.ticket(ticketId))).value;
    if (view == null || view.why == 'closed') return const SizedBox.shrink();

    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final money = MoneyFormat(view.options.currency, ref.watch(localeProvider));
    final why = payWhyText(l10n, view.why);
    const tabular = [FontFeature.tabularFigures()];

    Widget row(String label, String value, {Color? color, bool strong = false}) => Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          children: [
            Expanded(child: AppText(label, style: TextStyle(fontSize: 13, color: colors.mutedForeground))),
            AppText(
              value,
              style: TextStyle(
                fontSize: strong ? 15 : 13,
                fontWeight: strong ? FontWeight.bold : FontWeight.normal,
                color: color ?? colors.foreground,
                fontFeatures: tabular,
              ),
            ),
          ],
        );

    return Padding(
      // Under the bill's slab on a page; on a sheet, where the bill stands flat, in line with it
      padding: EdgeInsetsDirectional.only(start: SlabCard.on(context) ? 0 : 18, top: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (view.paid > 0) row(l10n.payPaidSoFar, money(view.paid), color: NinjaColors.success),
          if (view.paid > 0 || view.held > 0) row(l10n.payRemaining, money(view.remaining), strong: true),
          if (!view.canPay && why != null) ...[
            const SizedBox(height: 4),
            AppText(why, style: TextStyle(fontSize: 12, color: colors.mutedForeground)),
          ],
          if (view.canPay) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: NinjaButton(
                    onPress: () => _open(context, ref, split: false),
                    prefix: const Icon(LucideIcons.creditCard),
                    child: Text(l10n.payFully),
                  ),
                ),
                if (view.options.canSplit) ...[
                  const SizedBox(width: 8),
                  Expanded(
                    child: NinjaButton(
                      variant: NinjaButtonVariant.outline,
                      onPress: () => _open(context, ref, split: true),
                      prefix: const Icon(LucideIcons.split),
                      child: Text(l10n.paySplitBill),
                    ),
                  ),
                ],
              ],
            ),
          ],
        ],
      ),
    );
  }
}
