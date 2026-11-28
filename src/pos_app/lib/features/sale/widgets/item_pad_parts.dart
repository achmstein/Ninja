import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/utils/bidi.dart';
import '../../../core/theme/type_roles.dart';

/// One entry in the compact till's category list
typedef RailEntry = ({int id, String name, int count, IconData? icon});

/// The compact till's categories down the start side, however many there
/// are, scrolling on their own: each one's name (two lines at most, a Latin
/// one laid out as it is written from the line's start) and how many items it
/// holds, the open one filled in. The web till's is the same.
class CategoryRail extends StatelessWidget {
  final List<RailEntry> entries;

  /// The open category; none while a search is shown
  final int? active;
  final void Function(int id) onPick;

  const CategoryRail({super.key, required this.entries, required this.active, required this.onPick});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Container(
      width: 208,
      decoration: BoxDecoration(border: BorderDirectional(end: BorderSide(color: theme.colors.border))),
      child: ListView(
        padding: const EdgeInsets.all(8),
        children: [
          for (final entry in entries)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: RailCategory(entry: entry, active: entry.id == active, onTap: () => onPick(entry.id)),
            ),
        ],
      ),
    );
  }
}

class RailCategory extends StatelessWidget {
  final RailEntry entry;
  final bool active;
  final VoidCallback onTap;

  const RailCategory({super.key, required this.entry, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final ink = active ? theme.colors.primaryForeground : theme.colors.foreground;
    return Semantics(
      button: true,
      selected: active,
      child: FTappable(
        onPress: onTap,
        builder: (context, states, child) => Container(
          constraints: const BoxConstraints(minHeight: Sizes.control),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: active
                ? theme.colors.primary
                : states.contains(FTappableVariant.hovered) || states.contains(FTappableVariant.pressed)
                    ? theme.colors.secondary
                    : null,
            borderRadius: BorderRadius.circular(Sizes.radius),
          ),
          child: child,
        ),
        child: Row(
          children: [
            if (entry.icon != null) ...[
              Icon(entry.icon, size: Sizes.iconSmall, color: ink),
              const SizedBox(width: 8),
            ],
            Expanded(
              child: Text(
                entry.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textDirection: textDirectionFor(entry.name),
                textAlign: textAlignFor(context),
                style: theme.type.detail.copyWith(fontWeight: FontWeight.w500, color: ink),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              '${entry.count}',
              style: theme.type.caption.copyWith(
                color: active ? theme.colors.primaryForeground.withValues(alpha: 0.8) : theme.colors.mutedForeground,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
