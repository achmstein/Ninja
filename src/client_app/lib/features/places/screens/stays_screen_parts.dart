import 'package:flutter/material.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../l10n/app_localizations.dart';
import '../models/place.dart';

/// The rates a stay ran at: a bar split by how long each ran, drawn in from the start as the card
/// arrives, and each one under it with when it started and for how long
class RateBar extends StatelessWidget {
  final List<StaySegment> segments;
  final int Function(StaySegment) weight;
  final Color Function(String code) colorOf;
  final String Function(StaySegment) line;

  const RateBar({super.key, required this.segments, required this.weight, required this.colorOf, required this.line});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: Motion.slow * 2,
          curve: Motion.enter,
          builder: (context, t, child) => Align(alignment: AlignmentDirectional.centerStart, widthFactor: 1, child: FractionallySizedBox(widthFactor: t, child: child)),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: SizedBox(
              height: 8,
              child: Row(
                children: [
                  for (final (i, s) in segments.indexed) ...[
                    if (i > 0) const SizedBox(width: 2),
                    Expanded(
                      flex: weight(s),
                      child: DecoratedBox(decoration: BoxDecoration(color: colorOf(s.optionCode), borderRadius: BorderRadius.circular(999))),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        for (final s in segments)
          Padding(
            padding: const EdgeInsets.only(bottom: 2),
            child: Row(
              children: [
                Container(width: 8, height: 8, decoration: BoxDecoration(color: colorOf(s.optionCode), shape: BoxShape.circle)),
                const SizedBox(width: 8),
                Text(
                  s.optionName.localized(context),
                  style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: colorOf(s.optionCode))),
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(
                    line(s),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground, fontFeatures: NinjaTypography.tabular)),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// Paid (a tap opens the receipt), running, done or cancelled
class StatusChip extends StatelessWidget {
  final Stay stay;

  const StatusChip({super.key, required this.stay});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    Widget chip(String label, Color fill, Color ink, {bool dot = false}) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: ShapeDecoration(color: fill, shape: const StadiumBorder()),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (dot) ...[LiveDot(size: 6, color: ink), const SizedBox(width: 6)],
              Text(label, style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w700, color: ink, fontFeatures: NinjaTypography.tabular))),
            ],
          ),
        );
    final green = c.brightness == Brightness.dark ? NinjaColors.success : NinjaColors.successInk;
    if (stay.paidAt != null) {
      // Sales' receipt, projected onto the stay by Spaces
      final receipt = stay.receiptNumber != null ? ' ${l10n.receiptShort(stay.receiptNumber!)}' : '';
      return GestureDetector(
        onTap: stay.ticketId != null ? () => context.push('/receipts/${stay.ticketId}') : null,
        child: chip('${stay.paidWith == 'Account' ? l10n.onYourTab : l10n.paid}$receipt', NinjaColors.successSolid.withValues(alpha: 0.12), green),
      );
    }
    return switch (stay.status) {
      StayStatus.active => chip(l10n.statusActive, NinjaColors.successSolid.withValues(alpha: 0.15), NinjaColors.successSolid, dot: true),
      StayStatus.cancelled => chip(l10n.statusCancelled, c.destructive.withValues(alpha: 0.1), c.destructive),
      StayStatus.completed => chip(l10n.statusCompleted, c.muted, c.mutedForeground),
    };
  }
}
