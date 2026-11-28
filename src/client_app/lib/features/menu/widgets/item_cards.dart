import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../models/menu_item.dart';
import 'hold.dart';
import 'item.dart';

/// The classic menu's item: its photo, its name in the heading's voice and a
/// line of what it is, the price its pill, and a round button at the end
class ItemRow extends StatelessWidget {
  final MenuItem item;

  const ItemRow({super.key, required this.item});

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final short = MediaQuery.sizeOf(context).height < 740;
    final description = item.description.getText(locale);
    return Opacity(
      opacity: item.isAvailable ? 1 : 0.5,
      child: Row(
        children: [
          Expanded(
            child: ItemPress(
              item: item,
              child: Row(
                children: [
                  SizedBox.square(
                    dimension: short ? 72 : 80,
                    child: ItemPhotoBox(item: item, radius: Ninja.tileRadius, small: true),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(item.name.getText(locale), style: itemName(context)),
                        if (description.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(description, maxLines: 2, overflow: TextOverflow.ellipsis, style: itemNote(context)),
                        ],
                        const SizedBox(height: 6),
                        ItemPrice(item: item),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (item.isAvailable) ...[const SizedBox(width: 12), ItemAction(item: item, small: true)],
        ],
      ),
    );
  }
}

/// Photo grid: two big photo tiles a row, the name and price under each, the button on the photo's corner
class ItemPhotoTile extends StatelessWidget {
  final MenuItem item;

  const ItemPhotoTile({super.key, required this.item});

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    return Opacity(
      opacity: item.isAvailable ? 1 : 0.5,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Stack(
            children: [
              ItemPress(
                item: item,
                scale: 0.96,
                child: AspectRatio(
                  aspectRatio: 4 / 5,
                  child: ItemPhotoBox(item: item, radius: 24),
                ),
              ),
              if (item.isAvailable) PositionedDirectional(end: 8, bottom: 8, child: ItemAction(item: item)),
            ],
          ),
          const SizedBox(height: 8),
          GestureDetector(
            onTap: () => openItem(context, item),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.name.getText(locale), maxLines: 2, overflow: TextOverflow.ellipsis, style: itemName(context)),
                  const SizedBox(height: 6),
                  ItemPrice(item: item),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Compact: the name, a line of what it is, the price, the button; no photo, many to a screen
class ItemCompactRow extends ConsumerWidget {
  final MenuItem item;

  const ItemCompactRow({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final theme = context.theme;
    final c = theme.colors;
    final money = ref.watch(moneyProvider);
    final offer = onOffer(item);
    final description = item.description.getText(locale);
    final strong = context.localeText(theme.typography.body.copyWith(color: c.foreground));
    // The press is on the words and its ring on the button: one scope round both
    return HoldScope(
      child: Opacity(
        opacity: item.isAvailable ? 1 : 0.5,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Row(
            children: [
              Expanded(
                child: ItemPress(
                  item: item,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.baseline,
                        textBaseline: TextBaseline.alphabetic,
                        children: [
                          Expanded(
                            child: Text(item.name.getText(locale), style: strong.copyWith(fontWeight: FontWeight.w600, height: 1.3)),
                          ),
                          const SizedBox(width: 12),
                          if (offer) ...[
                            Text(
                              money(item.price),
                              style: context.localeText(
                                theme.typography.caption.copyWith(
                                  color: c.mutedForeground,
                                  decoration: TextDecoration.lineThrough,
                                  fontFeatures: NinjaTypography.tabular,
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                          ],
                          Text(
                            money(offer ? item.offerPrice! : item.price),
                            style: strong.copyWith(fontWeight: FontWeight.w700, fontFeatures: NinjaTypography.tabular),
                          ),
                        ],
                      ),
                      if (description.isNotEmpty) Text(description, maxLines: 1, overflow: TextOverflow.ellipsis, style: itemNote(context)),
                    ],
                  ),
                ),
              ),
              if (item.isAvailable) ...[
                const SizedBox(width: 12),
                // No photo to fill a ring on: held, the deck's ring covers the button
                Stack(
                  alignment: Alignment.center,
                  children: [ItemAction(item: item), const HoldRing()],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Magazine: one wide photo an item, the name and price set on it under a shade, the button on its corner
class ItemHeroCard extends ConsumerWidget {
  final MenuItem item;

  const ItemHeroCard({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final theme = context.theme;
    final money = ref.watch(moneyProvider);
    final offer = onOffer(item);
    final description = item.description.getText(locale);
    // The words sit on the photo's shade: white whatever the theme
    final heading = BrandStyle.of(context).heading(context, theme.typography.title.copyWith(color: Colors.white, height: 1.15));
    return Opacity(
      opacity: item.isAvailable ? 1 : 0.5,
      child: Stack(
        children: [
          ItemPress(
            item: item,
            scale: 0.97,
            child: AspectRatio(
              aspectRatio: 16 / 11,
              child: ItemPhotoBox(
                item: item,
                radius: Ninja.cardRadius,
                overlay: DecoratedBox(
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: [Color(0xBF000000), Color(0x59000000), Color(0x00000000)],
                      stops: [0, 0.35, 0.7],
                    ),
                  ),
                  child: Align(
                    alignment: AlignmentDirectional.bottomStart,
                    child: Padding(
                      padding: const EdgeInsetsDirectional.fromSTEB(20, 64, 80, 20),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.name.getText(locale), style: heading),
                          if (description.isNotEmpty)
                            Text(
                              description,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: itemNote(context).copyWith(color: Colors.white.withValues(alpha: 0.8)),
                            ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              Text(
                                money(offer ? item.offerPrice! : item.price),
                                style: context.localeText(
                                  theme.typography.body.copyWith(color: Colors.white, fontWeight: FontWeight.w700, fontFeatures: NinjaTypography.tabular),
                                ),
                              ),
                              if (offer) ...[
                                const SizedBox(width: 8),
                                Text(
                                  money(item.price),
                                  style: context.localeText(
                                    theme.typography.caption.copyWith(
                                      color: Colors.white.withValues(alpha: 0.7),
                                      decoration: TextDecoration.lineThrough,
                                      decorationColor: Colors.white70,
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (item.isAvailable) PositionedDirectional(end: 16, bottom: 16, child: ItemAction(item: item)),
        ],
      ),
    );
  }
}
