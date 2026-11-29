import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/ui/ui.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/brand/brand_style.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../l10n/app_localizations.dart';
import '../models/place.dart';
import '../providers/place_providers.dart';
import 'active_stay.dart';

/// The room the customer is in, leading the Book tab: its own card made the
/// hero, on the slab with its kind drawn big behind it, the clock running
/// large under its name beside a live green dot, and the way into the room
/// (the same sheet as the dock's row opens)
class YourRoomCard extends StatefulWidget {
  final Stay stay;
  final Place place;

  const YourRoomCard({super.key, required this.stay, required this.place});

  @override
  State<YourRoomCard> createState() => _YourRoomCardState();
}

class _YourRoomCardState extends State<YourRoomCard> {
  late final Timer _tick;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final stay = widget.stay;
    return Pressable(
      onTap: () => showRoomSheet(context, stay),
      scale: 0.98,
      child: Container(
        clipBehavior: Clip.antiAlias,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(color: theme.colors.slab, borderRadius: BorderRadius.circular(Ninja.cardRadius), boxShadow: Ninja.slabShadow),
        child: SlabInk(
          child: Builder(builder: (context) {
            final c = context.theme.colors;
            final caption = context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w700, color: c.foreground));
            return Stack(
              clipBehavior: Clip.none,
              children: [
                PositionedDirectional(
                  end: -24,
                  bottom: -32,
                  child: Transform.rotate(angle: -0.21, child: Icon(widget.place.kind.icon, size: 176, color: c.foreground.withValues(alpha: 0.12))),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        // Running now: the live dot and the words for it
                        Container(
                          padding: const EdgeInsetsDirectional.fromSTEB(10, 4, 10, 4),
                          decoration: ShapeDecoration(color: NinjaColors.success.withValues(alpha: 0.2), shape: const StadiumBorder()),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const LiveDot(size: 6),
                              const SizedBox(width: 6),
                              Text(l10n.bookClockRunning, style: caption.copyWith(color: NinjaColors.success)),
                            ],
                          ),
                        ),
                        const Spacer(),
                        // The way in, worded as the dock's row is
                        Container(
                          height: 36,
                          padding: const EdgeInsetsDirectional.only(start: 14, end: 10),
                          decoration: ShapeDecoration(color: c.foreground.withValues(alpha: 0.12), shape: const StadiumBorder()),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(l10n.ninjaRoomOpen, style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: c.foreground))),
                              const SizedBox(width: 4),
                              Icon(LucideIcons.chevronUp, size: 16, color: c.foreground),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    BrandHeading(widget.place.name.localized(context), style: theme.typography.title.copyWith(color: c.foreground)),
                    const SizedBox(height: 4),
                    // A clock reads hours first in either language
                    Text(
                      stay.formattedDuration,
                      textDirection: TextDirection.ltr,
                      style: TextStyle(
                        fontFamily: theme.typography.display.fontFamily,
                        fontSize: 40,
                        height: 1.1,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.5,
                        color: c.foreground,
                        fontFeatures: NinjaTypography.tabular,
                      ),
                    ),
                    if (stay.hasOptions && stay.currentOptionName != null) ...[
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: ShapeDecoration(color: c.foreground.withValues(alpha: 0.12), shape: const StadiumBorder()),
                        child: Text(stay.currentOptionName!.localized(context), style: caption.copyWith(fontWeight: FontWeight.w600)),
                      ),
                    ],
                  ],
                ),
              ],
            );
          }),
        ),
      ),
    );
  }
}

/// The Book tab while the customer's clock runs (client_web's stay-banner.tsx):
/// a slim card on the slab over the places, saying where they are and for how
/// long. A tap opens the room, the same sheet the dock's row opens.
class StayBanner extends StatefulWidget {
  final Stay stay;

  const StayBanner({super.key, required this.stay});

  @override
  State<StayBanner> createState() => _StayBannerState();
}

class _StayBannerState extends State<StayBanner> {
  // The clock ticks once a second while the card is up
  late final Timer _tick;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    return Pressable(
      onTap: () => showRoomSheet(context, widget.stay),
      scale: 0.98,
      child: Container(
        padding: const EdgeInsetsDirectional.fromSTEB(16, 12, 16, 12),
        decoration: BoxDecoration(color: c.slab, borderRadius: BorderRadius.circular(Ninja.panelRadius), boxShadow: Ninja.slabShadow),
        child: SlabInk(
          child: Builder(
            builder: (context) {
              final ink = context.theme.colors.foreground;
              return Row(
                children: [
                  SizedBox(
                    width: 44,
                    height: 44,
                    child: Stack(
                      children: [
                        Container(
                          decoration: BoxDecoration(color: ink.withValues(alpha: 0.12), shape: BoxShape.circle),
                          child: Center(child: Icon(widget.stay.placeKind.icon, size: 20, color: ink)),
                        ),
                        PositionedDirectional(
                          end: 3,
                          top: 3,
                          child: Container(width: 6, height: 6, decoration: const BoxDecoration(color: NinjaColors.success, shape: BoxShape.circle)),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          l10n.ninjaYoureIn(widget.stay.placeName.localized(context)),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.localeText(theme.typography.caption.copyWith(color: ink.withValues(alpha: 0.7))),
                        ),
                        Text(
                          widget.stay.formattedDuration,
                          textDirection: TextDirection.ltr,
                          style: theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: ink, fontFeatures: NinjaTypography.tabular),
                        ),
                      ],
                    ),
                  ),
                  Icon(LucideIcons.chevronUp, size: 20, color: ink.withValues(alpha: 0.7)),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

/// The room the customer is in, on the slab sheet: its clock, what can be
/// asked for there, and the way out. The dock's row and the Book tab's
/// card both open it, so the room lives in one place.
Future<void> showRoomSheet(BuildContext context, Stay stay) => showNinjaSheet(
      context: context,
      builder: (context) => Consumer(
        builder: (context, ref, _) {
          // The stay as it is now, while the sheet is open
          final live = ref.watch(myStaysProvider).value?.where((s) => s.id == stay.id).firstOrNull ?? stay;
          return ActiveStayView(session: live);
        },
      ),
    );
