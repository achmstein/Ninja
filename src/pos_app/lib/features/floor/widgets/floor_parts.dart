import '../../../core/widgets/skeleton.dart';
import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/motion/motion.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../../l10n/app_localizations.dart';
import '../../places/models/place.dart';
import '../../places/status.dart';
import '../../../core/theme/type_roles.dart';

/// Reservations about to arrive: the place, who for, and the minutes left
/// before the reservation lapses (or, for one due later, when). A tap
/// opens the place to seat or cancel it.
class HoldsRow extends StatelessWidget {
  final List<Reservation> reserved;
  final List<Place> places;
  final DateTime now;
  final ValueChanged<Reservation> onPick;

  const HoldsRow({super.key, required this.reserved, required this.places, required this.now, required this.onPick});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final amber = AppColors.amber(theme.colors.brightness);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TypeLabel(l10n.statusReserved),
        const SizedBox(height: 8),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.only(bottom: 4),
          child: Row(
            children: [
              for (final (index, session) in reserved.indexed) ...[
                if (index > 0) const SizedBox(width: 12),
                FTappable(
                  onPress: () => onPick(session),
                  child: Container(
                    width: 240,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: theme.colors.background,
                      border: Border.all(color: theme.colors.border),
                      borderRadius: BorderRadius.circular(Sizes.radiusCard),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(color: AppColors.amber500.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(Sizes.radius)),
                          child: Icon(session.startOnConfirm ? FIcons.timerReset : FIcons.clock, size: Sizes.icon, color: amber),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                (places.where((r) => r.id == session.placeId).firstOrNull?.name ?? session.placeName).localized(context),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.type.heading,
                              ),
                              Text(
                                (session.customerName ?? '').isNotEmpty ? session.customerName! : l10n.statusReserved,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.type.detail.copyWith(color: theme.colors.mutedForeground),
                              ),
                            ],
                          ),
                        ),
                        if (session.isHolding ? session.secondsUntilExpiry(now) : null case final left?) ...[
                          const SizedBox(width: 8),
                          Text(formatCountdown(left),
                              style: theme.type.detail.copyWith(color: amber, fontFeatures: const [FontFeature.tabularFigures()])),
                        ] else if (!session.isHolding && session.forTime != null) ...[
                          const SizedBox(width: 8),
                          Text(TimeOfDay.fromDateTime(session.forTime!.toLocal()).format(context),
                              style: theme.type.detail
                                  .copyWith(color: theme.colors.mutedForeground, fontFeatures: const [FontFeature.tabularFigures()])),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 16),
      ],
    );
  }
}

class FloorFilterPill extends StatelessWidget {
  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  const FloorFilterPill({super.key, required this.label, required this.count, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: Sizes.controlSmall),
      child: FButton(
        variant: selected ? null : FButtonVariant.outline,
        mainAxisSize: MainAxisSize.min,
        onPress: onTap,
        suffix: FBadge(
          variant: FBadgeVariant.secondary,
          child: Text('$count', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()])),
        ),
        child: Text(label, style: theme.type.button),
      ),
    );
  }
}

class EmptyFloor extends StatelessWidget {
  final AppLocalizations l10n;
  const EmptyFloor({super.key, required this.l10n});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 80),
      child: Column(
        children: [
          Text(l10n.noOpenBills,
              style: theme.type.body.copyWith(fontWeight: FontWeight.w500, color: theme.colors.mutedForeground)),
        ],
      ),
    );
  }
}

/// A settled bill leaving the floor: it folds down from its top edge as it
/// fades, then gives up its place
class FoldAway extends StatelessWidget {
  final Animation<double> animation;
  final Widget child;
  const FoldAway({super.key, required this.animation, required this.child});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      child: child,
      builder: (context, child) {
        final t = Motion.exit.transform(animation.value);
        return Opacity(
          opacity: 1 - t,
          child: Transform(
            alignment: Alignment.topCenter,
            transform: Matrix4.identity()
              ..setEntry(3, 2, 0.0015)
              ..rotateX(-t * 0.9)
              ..scaleByDouble(1 - 0.06 * t, 1 - 0.06 * t, 1, 1),
            child: child,
          ),
        );
      },
    );
  }
}

/// The open-places column while rooms and tables load: rows shaped like the
/// place cards (an icon, a name, a status)
class PlacesSkeleton extends StatelessWidget {
  const PlacesSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Skeleton(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < 6; i++) ...[
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(border: Border.all(color: theme.colors.border), borderRadius: BorderRadius.circular(Sizes.radiusCard)),
              child: Row(
                children: [
                  skeletonBox(context, width: 36, height: 36),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        skeletonBar(context, widthFactor: 0.5, height: 13),
                        const SizedBox(height: 8),
                        skeletonBar(context, widthFactor: 0.3, height: 11),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
          ],
        ],
      ),
    );
  }
}
