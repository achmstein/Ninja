import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import '../../../core/models/dates.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import '../../../core/utils/bidi.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../l10n/app_localizations.dart';
import '../../floor/widgets/bill_card.dart' show ticketTypeLabel;
import '../../tickets/models/settled_ticket_summary.dart';
import '../../../core/theme/type_roles.dart';

/// The day over its receipts: a quiet band that stays at the top of the list while they pass
class DayHeading extends SliverPersistentHeaderDelegate {
  final String day;
  final FThemeData theme;

  const DayHeading(this.day, this.theme);

  static const double _height = 36;

  @override
  double get minExtent => _height;

  @override
  double get maxExtent => _height;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    return Container(
      height: _height,
      alignment: AlignmentDirectional.bottomStart,
      padding: const EdgeInsetsDirectional.only(start: 16, end: 16, bottom: 4),
      decoration: BoxDecoration(
        color: theme.colors.muted,
        border: Border(bottom: BorderSide(color: theme.colors.border)),
      ),
      child: TypeLabel(day),
    );
  }

  @override
  bool shouldRebuild(DayHeading oldDelegate) => oldDelegate.day != day || oldDelegate.theme != theme;
}

class ReceiptRow extends StatelessWidget {
  final SettledTicketSummary bill;
  final VoidCallback onTap;

  /// The receipt showing beside the list
  final bool reading;

  /// A tap opens the receipt over the list (a narrow screen): the arrow says so
  final bool opensOver;

  const ReceiptRow({super.key, required this.bill, required this.onTap, this.reading = false, this.opensOver = true});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final placeName = bill.locationName?.localized(context) ?? '';
    final title = placeName.isNotEmpty ? placeName : (bill.label ?? ticketTypeLabel(l10n, bill.type));
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular);
    final meta = [
      hashNumber(bill.receiptNumber),
      if (bill.settledAt != null) formatTime(context, bill.settledAt!),
    ].join(' · ');

    return FTappable(
      onPress: onTap,
      builder: (context, states, child) => Container(
        constraints: const BoxConstraints(minHeight: Sizes.header),
        padding: const EdgeInsetsDirectional.only(start: 13, end: 16, top: 8, bottom: 8),
        // The one being read: tinted, and marked down its start edge
        decoration: BoxDecoration(
          color: reading
              ? theme.colors.secondary
              : states.contains(FTappableVariant.pressed)
                  ? theme.colors.secondary.withValues(alpha: 0.5)
                  : null,
          border: BorderDirectional(
            start: BorderSide(color: reading ? theme.colors.primary : Colors.transparent, width: 3),
            bottom: BorderSide(color: theme.colors.border),
          ),
        ),
        child: child,
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // The name first and whole: it wraps, it is never cut
                Text(billTitleText(title), style: theme.type.heading),
                Text.rich(
                  TextSpan(
                    text: meta,
                    children: [
                      if (bill.refundedTotal > 0)
                        TextSpan(
                          text: ' · ${l10n.refundedSoFar} −${money(context, bill.refundedTotal)}',
                          style: TextStyle(color: theme.colors.destructive),
                        ),
                    ],
                  ),
                  style: muted,
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Text(money(context, bill.total), style: theme.type.heading.copyWith(fontFeatures: tabular)),
          if (opensOver) ...[
            const SizedBox(width: 8),
            Icon(FIcons.chevronRight, size: Sizes.icon, color: theme.colors.mutedForeground),
          ],
        ],
      ),
    );
  }
}
