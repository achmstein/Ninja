import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import 'hold_form.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/brand/brand_style.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/utils/money.dart';
import '../models/place.dart';
import 'place_row.dart';

/// Place list item - minimal design like menu items
class PlaceListItem extends ConsumerWidget {
  final Place room;
  final bool canReserve;

  /// The booking is open beneath the card's face
  final bool open;
  final VoidCallback? onToggle;

  /// The booking under the card went through (true) or was turned down
  final ValueChanged<bool>? onDone;

  const PlaceListItem({
    super.key,
    required this.room,
    this.canReserve = true,
    this.open = false,
    this.onToggle,
    this.onDone,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final free = room.canBookNow;
    final tappable = free && canReserve;
    final rate = tariffLine(context, ref.watch(moneyProvider), room.options);

    // One bookable place as a big card, the way the deck shows an item: a free one on the dock's slab
    // with its name set large and its kind drawn big behind it, a busy one quiet on a light card
    final face = Builder(
      builder: (context) {
        final theme = context.theme;
        final c = theme.colors;
        final statusColor = free ? NinjaColors.success : placeStatusColor(room, canReserve, c);
        return Stack(
          clipBehavior: Clip.none,
          children: [
            PositionedDirectional(
              end: -24,
              bottom: -32,
              child: Transform.rotate(
                angle: -0.21,
                child: Icon(room.kind.icon, size: 176, color: c.foreground.withValues(alpha: free ? 0.12 : 0.06)),
              ),
            ),
            ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 136),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: ShapeDecoration(
                          color: free ? NinjaColors.success.withValues(alpha: 0.2) : c.muted,
                          shape: const StadiumBorder(),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(width: 6, height: 6, decoration: BoxDecoration(color: free ? NinjaColors.success : statusColor, shape: BoxShape.circle)),
                            const SizedBox(width: 6),
                            Text(
                              placeStatusLabel(context, room.displayStatus),
                              style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w700, color: statusColor)),
                            ),
                          ],
                        ),
                      ),
                      const Spacer(),
                      // Open, the plus turns to a cross that folds it away
                      if (tappable)
                        AnimatedRotation(
                          turns: open ? 0.125 : 0,
                          duration: Motion.base,
                          curve: Motion.enter,
                          child: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(color: c.foreground, shape: BoxShape.circle),
                            child: Icon(LucideIcons.plus, size: 20, color: c.background),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  BrandHeading(room.name.localized(context), style: theme.typography.title.copyWith(color: c.foreground)),
                  if (room.description != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      room.description!.localized(context),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.localeText(theme.typography.note.copyWith(color: free ? c.foreground.withValues(alpha: 0.8) : c.mutedForeground)),
                    ),
                  ],
                  if (rate.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: ShapeDecoration(color: free ? c.foreground.withValues(alpha: 0.12) : c.muted, shape: const StadiumBorder()),
                      child: Text(
                        rate,
                        style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: c.foreground, fontFeatures: NinjaTypography.tabular)),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        );
      },
    );

    final theme = context.theme;
    final top = Pressable(
      onTap: tappable ? onToggle : null,
      scale: open ? 1 : 0.98,
      child: Padding(padding: const EdgeInsets.all(20), child: free ? SlabInk(child: face) : face),
    );
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: free
          ? BoxDecoration(color: theme.colors.slab, borderRadius: BorderRadius.circular(Ninja.cardRadius), boxShadow: Ninja.slabShadow)
          : theme.surface(radius: Ninja.cardRadius),
      child: AnimatedSize(
        duration: Motion.slow,
        curve: Motion.enter,
        alignment: Alignment.topCenter,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            top,
            // The booking, beneath the card's face, on the page's own colour
            if (open)
              Reveal(
                child: Container(
                  margin: const EdgeInsets.fromLTRB(6, 0, 6, 6),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(color: theme.colors.background, borderRadius: BorderRadius.circular(22)),
                  child: HoldForm(place: room, onDone: (booked) => onDone?.call(booked)),
                ),
              ),
          ],
        ),
      ),
    );
  }

}

/// The colour a place's status is said in, as its pill has it
Color placeStatusColor(Place room, bool canReserve, NinjaColors colors) => switch (room.displayStatus) {
      PlaceStatus.available => canReserve ? NinjaColors.success : colors.mutedForeground,
      PlaceStatus.occupied => colors.destructive,
      PlaceStatus.reserved => NinjaColors.warning,
      PlaceStatus.maintenance => colors.mutedForeground,
    };

/// A place's status in words
String placeStatusLabel(BuildContext context, PlaceStatus status) {
  final l10n = AppLocalizations.of(context)!;
  return switch (status) {
    PlaceStatus.available => l10n.available,
    PlaceStatus.occupied => l10n.occupied,
    PlaceStatus.reserved => l10n.reserved,
    PlaceStatus.maintenance => l10n.maintenance,
  };
}
