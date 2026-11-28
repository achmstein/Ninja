import '../screens/menu_screen.dart' show MenuSection;
import 'package:flutter/material.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/brand/styles.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/notice_card.dart';
import '../../../l10n/app_localizations.dart';
import 'item.dart';

/// The page's large title, and a word over the whole menu while ordering is paused
class MenuHead extends StatelessWidget {
  final String title;
  final bool paused;

  /// A way back before the title (the deck zoomed out: back to its cards)
  final VoidCallback? onBack;

  const MenuHead({super.key, required this.title, required this.paused, this.onBack});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (onBack != null)
            Row(
              children: [
                NinjaIconButton(
                  onPress: onBack,
                  semanticLabel: l10n.ninjaBackToCards,
                  child: Icon(Directionality.of(context) == TextDirection.rtl ? LucideIcons.arrowRight : LucideIcons.arrowLeft),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: BrandHeading(title, style: theme.typography.headline.copyWith(color: theme.colors.foreground)),
                ),
              ],
            )
          else
            BrandHeading(title, style: theme.typography.title.copyWith(color: theme.colors.foreground)),
          if (paused) ...[const SizedBox(height: 20), PausedNotice(title: l10n.orderingPausedTitle, margin: EdgeInsets.zero)],
        ],
      ),
    );
  }
}

/// A category: its heading, then its items as the style lays them out
class MenuSectionView extends StatelessWidget {
  final MenuSection section;
  final MenuItemLayout layout;

  const MenuSectionView({super.key, required this.section, required this.layout});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final items = section.items;
    final Widget itemList = switch (layout) {
      // Small tiles, three a row: the tiles, and the deck zoomed out
      MenuItemLayout.deck || MenuItemLayout.tiles => Column(
        children: [
          for (var i = 0; i < items.length; i += 3) ...[
            if (i > 0) const SizedBox(height: 10),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (var j = i; j < i + 3; j++) ...[
                  if (j > i) const SizedBox(width: 10),
                  Expanded(child: j < items.length ? Rise(child: itemFor(layout, items[j])) : const SizedBox()),
                ],
              ],
            ),
          ],
        ],
      ),
      MenuItemLayout.card => Column(
        children: [
          for (var i = 0; i < items.length; i += 2) ...[
            if (i > 0) const SizedBox(height: 20),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: Rise(child: itemFor(layout, items[i]))),
                const SizedBox(width: 12),
                Expanded(child: i + 1 < items.length ? Rise(child: itemFor(layout, items[i + 1])) : const SizedBox()),
              ],
            ),
          ],
        ],
      ),
      MenuItemLayout.compact => Column(
        children: [
          for (final (i, item) in items.indexed) ...[
            if (i > 0) Divider(height: 1, thickness: 1, color: theme.colors.border.withValues(alpha: 0.6)),
            Rise(child: itemFor(layout, item)),
          ],
        ],
      ),
      _ => Column(
        children: [
          for (final (i, item) in items.indexed) ...[if (i > 0) const SizedBox(height: 16), Rise(child: itemFor(layout, item))],
        ],
      ),
    };
    return Padding(
      padding: const EdgeInsets.only(bottom: 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          BrandHeading(section.label, style: theme.typography.headline.copyWith(color: theme.colors.foreground)),
          const SizedBox(height: 12),
          itemList,
        ],
      ),
    );
  }
}
