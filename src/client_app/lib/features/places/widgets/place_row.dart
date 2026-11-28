import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import 'hold_form.dart';
import '../../../core/theme/theme_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/utils/money.dart';
import '../models/place.dart';
import 'place_list_item.dart';
import 'places_laid_out.dart';

/// A status dot, then the status and the rate on one line ("● Free · 60/hour")
class PlaceMeta extends ConsumerWidget {
  final Place room;
  final bool canReserve;

  const PlaceMeta({super.key, required this.room, required this.canReserve});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final c = theme.colors;
    final free = room.canBookNow;
    final rate = tariffLine(context, ref.watch(moneyProvider), room.options);
    final color = free ? NinjaColors.success : placeStatusColor(room, canReserve, c);
    final caption = context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground, fontFeatures: NinjaTypography.tabular));
    return Text.rich(
      TextSpan(children: [
        WidgetSpan(
          alignment: PlaceholderAlignment.middle,
          child: Padding(
            padding: const EdgeInsetsDirectional.only(end: 6),
            child: Container(width: 6, height: 6, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          ),
        ),
        TextSpan(text: placeStatusLabel(context, room.displayStatus), style: TextStyle(fontWeight: FontWeight.w600, color: color)),
        if (rate.isNotEmpty) TextSpan(text: ' · $rate'),
      ]),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: caption,
    );
  }
}

/// One place as a line of the list's panel: where it stands as a dot, its
/// name over its rate, and the plus when it can be booked (its status in
/// words when it cannot). No card of its own: the panel is the card, so a
/// long list reads as one. A tap opens the booking beneath the line.
class PlaceRow extends ConsumerWidget {
  final Place room;
  final bool canReserve;
  final bool open;
  final VoidCallback? onToggle;
  final ValueChanged<bool>? onDone;

  const PlaceRow({super.key, required this.room, this.canReserve = true, this.open = false, this.onToggle, this.onDone});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final c = theme.colors;
    final free = room.canBookNow;
    final tappable = free && canReserve;
    final ink = free ? c.foreground : c.mutedForeground;
    final rate = tariffLine(context, ref.watch(moneyProvider), room.options);
    final statusColor = free ? NinjaColors.success : placeStatusColor(room, canReserve, c);
    final top = Pressable(
      onTap: tappable ? onToggle : null,
      scale: open ? 1 : 0.99,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 60),
        child: Padding(
          // Flat on the page: the row starts and ends at the page's own edges
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Row(
            children: [
              Container(width: 8, height: 8, decoration: BoxDecoration(color: statusColor, shape: BoxShape.circle)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      room.name.localized(context),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.localeText(theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: ink)),
                    ),
                    if (rate.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        rate,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground, fontFeatures: NinjaTypography.tabular)),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 12),
              if (tappable)
                BookToggle(open: open, size: 32, fill: c.slab, ink: c.slabInk)
              else
                Text(
                  placeStatusLabel(context, room.displayStatus),
                  style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: statusColor)),
                ),
            ],
          ),
        ),
      ),
    );
    return AnimatedSize(
      duration: Motion.slow,
      curve: Motion.enter,
      alignment: Alignment.topCenter,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          top,
          if (open)
            Reveal(
              // Boxed under the row so the booking reads apart from the list; on the page's own colour,
              // as its fields are filled with the muted one
              child: Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: c.background,
                  border: Border.all(color: c.border),
                  borderRadius: BorderRadius.circular(Ninja.panelRadius),
                ),
                child: HoldForm(place: room, onDone: (booked) => onDone?.call(booked)),
              ),
            ),
        ],
      ),
    );
  }
}

/// One place as a small light tile, two a row: its kind in a circle and the
/// plus on top, its name over where it stands and its rate at the foot. All
/// the tiles on the same light surface, a free one told by its green dot and
/// its plus, so a handful of places read calm side by side. Open, it takes
/// the row to itself, the booking beneath.
class PlaceTile extends StatelessWidget {
  final Place room;
  final bool canReserve;
  final bool open;
  final VoidCallback? onToggle;
  final ValueChanged<bool>? onDone;

  const PlaceTile({super.key, required this.room, this.canReserve = true, this.open = false, this.onToggle, this.onDone});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final free = room.canBookNow;
    final tappable = free && canReserve;
    final ink = free ? c.foreground : c.mutedForeground;
    final top = Pressable(
      onTap: tappable ? onToggle : null,
      scale: open ? 1 : 0.97,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 116),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: c.muted, shape: BoxShape.circle),
                    child: Icon(room.kind.icon, size: 18, color: ink),
                  ),
                  const Spacer(),
                  if (tappable) BookToggle(open: open, size: 32, fill: c.slab, ink: c.slabInk),
                ],
              ),
              const SizedBox(height: 16),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    room.name.localized(context),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: context.localeText(theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: ink)),
                  ),
                  const SizedBox(height: 2),
                  PlaceMeta(room: room, canReserve: canReserve),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    return WithBooking(room: room, top: top, open: open, decoration: theme.surface(radius: 24), radius: 24, onDone: onDone);
  }
}

/// The rate as the tariff has it: one figure for a one-rate place, one per
/// option when there is a choice ("Single 50 EGP · Multi 80 EGP /hr").
String tariffLine(BuildContext context, MoneyFormat money, List<RateOption> options) {
  final l10n = AppLocalizations.of(context)!;
  if (options.isEmpty) return '';
  if (options.length == 1) return l10n.hourlyRateFormat(money.whole(options.first.hourlyRate));
  final parts = options
      .map((o) => l10n.optionRateFormat(o.name.localized(context), money.whole(o.hourlyRate)))
      .join(' · ');
  return '$parts ${l10n.perHourShort}';
}
