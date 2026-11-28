import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import '../../../core/theme/theme_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/services/location_service.dart';
import 'package:ninja_app_core/models/branch.dart';
import '../models/place.dart';
import 'all_branches_sheet.dart';

/// A branch's heading over its places, when booking spans branches: its name,
/// how many are free and how far, and the way there
/// Where there is room, across the business's branches, at a glance (client_web's branch-dial.tsx):
/// one chip a branch, nearest first, each with a meter lit for every free place; the chosen branch's
/// places are listed under it. A row that swipes when the branches do not fit
typedef DialBranch = ({Branch branch, List<Place> places, double? meters});

/// A chip's width and the gap after it: the step the dial snaps to
const _chipWidth = 160.0;

const _chipGap = 10.0;

/// More branches than this and the dial shows the nearest few, then All branches
const _dialMax = 6;

/// How many branches the dial shows before All branches, past [_dialMax]
const _dialShown = 5;

class BranchDial extends StatelessWidget {
  final List<DialBranch> branches;
  final int? selectedId;
  final ValueChanged<int> onSelect;

  const BranchDial({super.key, required this.branches, required this.selectedId, required this.onSelect});

  @override
  Widget build(BuildContext context) {
    // Many branches: the nearest few and the chosen one, then the way to every one of them, searched by name
    final many = branches.length > _dialMax;
    final shown = !many
        ? branches
        : [
            ...branches.take(_dialShown),
            ...branches.skip(_dialShown).where((b) => b.branch.id == selectedId),
          ];
    final chips = [
      for (final b in shown) _DialChip(dial: b, selected: b.branch.id == selectedId, onSelect: onSelect),
      if (many)
        _AllBranchesChip(
          more: branches.length - shown.length,
          onTap: () => showAllBranches(context, branches: branches, selectedId: selectedId, onSelect: onSelect),
        ),
    ];
    return LayoutBuilder(
      builder: (context, constraints) {
        // Room for them all: every branch in view, wrapped into rows, nothing to swipe for
        if (constraints.maxWidth >= 600) return Wrap(spacing: _chipGap, runSpacing: _chipGap, children: chips);
        return SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          // A swipe always comes to rest on a whole chip, never one cut at the edge
          physics: const _ChipSnapPhysics(step: _chipWidth + _chipGap),
          // The chips swipe out to the screen's edges, starting where the page does
          clipBehavior: Clip.none,
          child: Row(spacing: _chipGap, children: chips),
        );
      },
    );
  }
}

/// Comes to rest on a chip's edge: the fling carries on as it would, and lands on the nearest step
class _ChipSnapPhysics extends ScrollPhysics {
  final double step;

  const _ChipSnapPhysics({required this.step, super.parent});

  @override
  _ChipSnapPhysics applyTo(ScrollPhysics? ancestor) => _ChipSnapPhysics(step: step, parent: buildParent(ancestor));

  @override
  Simulation? createBallisticSimulation(ScrollMetrics position, double velocity) {
    // Past either end the parent brings it back
    if (position.outOfRange) return super.createBallisticSimulation(position, velocity);
    final tolerance = toleranceFor(position);
    // Where the fling would carry it, a little ahead, rounded to a chip
    final ahead = position.pixels + velocity * 0.3;
    final target = ((ahead / step).round() * step).clamp(position.minScrollExtent, position.maxScrollExtent).toDouble();
    if ((target - position.pixels).abs() < tolerance.distance) return null;
    return ScrollSpringSimulation(spring, position.pixels, target, velocity, tolerance: tolerance);
  }

  @override
  bool get allowImplicitScrolling => false;
}

/// The dial's last chip, with many branches: every one of them, as a list to search
class _AllBranchesChip extends StatelessWidget {
  /// How many branches the dial is not showing
  final int more;
  final VoidCallback onTap;

  const _AllBranchesChip({required this.more, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final l10n = AppLocalizations.of(context)!;
    return Semantics(
      button: true,
      child: Pressable(
        onTap: onTap,
        scale: 0.97,
        child: Container(
          width: _chipWidth,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: c.background,
            border: Border.all(color: c.border),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              SizedBox(
                height: 32,
                child: Row(
                  children: [
                    Expanded(
                      child: AppText(
                        l10n.bookAllBranches,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: c.foreground)),
                      ),
                    ),
                    Container(
                      width: 32,
                      height: 32,
                      decoration: BoxDecoration(color: c.muted, shape: BoxShape.circle),
                      child: Icon(LucideIcons.search, size: 16, color: c.foreground),
                    ),
                  ],
                ),
              ),
              // Where the others' meters stand: kept so the chip stands as tall as its neighbours
              const SizedBox(height: 6),
              AppText(
                l10n.bookMoreBranches(more),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DialChip extends StatelessWidget {
  final DialBranch dial;
  final bool selected;
  final ValueChanged<int> onSelect;

  const _DialChip({required this.dial, required this.selected, required this.onSelect});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final l10n = AppLocalizations.of(context)!;
    // Not taking bookings: none of its places is free to book, and the chip says why
    final paused = !dial.branch.isReservationsEnabled;
    final free = paused ? 0 : dial.places.where((p) => p.canBookNow).length;
    final ink = selected ? c.primaryForeground : c.foreground;
    final muted = selected ? c.primaryForeground.withValues(alpha: 0.9) : c.mutedForeground;
    final caption = context.localeText(theme.typography.caption.copyWith(color: muted));
    return Semantics(
      selected: selected,
      button: true,
      child: Pressable(
        onTap: () => onSelect(dial.branch.id),
        scale: 0.97,
        // The chosen chip filled with the brand's colour, the others outlined on the page
        child: AnimatedContainer(
          duration: Motion.fast,
          curve: Motion.enter,
          width: _chipWidth,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: selected ? c.primary : c.background,
            border: Border.all(color: selected ? c.primary : c.border),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              // One height on every chip, the chosen one's way there or not
              SizedBox(
                height: 32,
                child: Row(
                  children: [
                    Expanded(
                      child: AppText(
                        dial.branch.name.localized(context),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: ink)),
                      ),
                    ),
                    // The way there, on the branch it leads to: the chosen one, when it is on the map
                    if (selected && dial.branch.point != null) ...[
                      const SizedBox(width: 6),
                      Semantics(
                        button: true,
                        label: l10n.directions,
                        child: Pressable(
                          onTap: () => launchUrl(directionsUri(dial.branch.point!), mode: LaunchMode.externalApplication),
                          child: Container(
                            width: 32,
                            height: 32,
                            decoration: BoxDecoration(color: c.primaryForeground.withValues(alpha: 0.18), shape: BoxShape.circle),
                            child: Icon(LucideIcons.navigation, size: 16, color: ink),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              _SeatMeter(free: free, total: dial.places.length, selected: selected),
              Row(
                children: [
                  Expanded(
                    child: AppText(
                      paused ? l10n.reservationsPausedTitle : l10n.bookFreeShort(free),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: caption,
                    ),
                  ),
                  if (dial.meters != null)
                    Text(distanceText(context, dial.meters!), textDirection: TextDirection.ltr, style: caption.copyWith(fontFeatures: NinjaTypography.tabular)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The branch's places as a row of segments, each lit while free; with more places than fit, a bar filled
/// by the share that is free
class _SeatMeter extends StatelessWidget {
  final int free;
  final int total;
  final bool selected;

  const _SeatMeter({required this.free, required this.total, required this.selected});

  /// More places than this and the meter shows a share instead of a segment each
  static const _maxSegments = 10;

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    final lit = selected ? c.primaryForeground : NinjaColors.success;
    final dim = selected ? c.primaryForeground.withValues(alpha: 0.25) : c.muted;
    Widget bar(Color color) => Container(height: 6, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)));
    if (total == 0) return bar(dim);
    if (total > _maxSegments) {
      return Stack(
        children: [
          bar(dim),
          FractionallySizedBox(alignment: AlignmentDirectional.centerStart, widthFactor: free / total, child: bar(lit)),
        ],
      );
    }
    return Row(
      spacing: 4,
      children: [for (var i = 0; i < total; i++) Expanded(child: bar(i < free ? lit : dim))],
    );
  }
}
