import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../l10n/app_localizations.dart';
import '../models/menu_item.dart';
import 'hold.dart';
import 'item.dart';
import 'item_view.dart';
import 'zoom_flight.dart';
import 'deck.dart';

/// What a card shows
class CardFace extends ConsumerWidget {
  final MenuItem item;
  final bool usual;

  const CardFace({super.key, required this.item, this.usual = false});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final money = ref.watch(moneyProvider);
    final locale = Localizations.localeOf(context);
    final style = BrandStyle.of(context);
    final offer = item.isOnOffer && item.offerPrice != null && item.offerPrice! < item.price;
    final soldOut = !item.isAvailable;
    final description = item.description.getText(locale);

    Widget chip(String text, Color fill, Color ink, {IconData? icon}) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: ShapeDecoration(color: fill, shape: const StadiumBorder()),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[Icon(icon, size: 14, color: ink), const SizedBox(width: 6)],
          Text(
            text,
            style: context.localeText(theme.typography.caption.copyWith(color: ink, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
    final badges = PositionedDirectional(
      top: 16,
      start: 16,
      end: 16,
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        // On the photo, so light and dark whatever the theme
        children: [
          if (usual) chip(l10n.yourUsuals, Colors.white.withValues(alpha: 0.9), Colors.black, icon: LucideIcons.repeat2),
          if (soldOut) chip(l10n.unavailable, Colors.black.withValues(alpha: 0.7), Colors.white),
        ],
      ),
    );

    Widget price(Color ink) => Row(
      crossAxisAlignment: CrossAxisAlignment.baseline,
      textBaseline: TextBaseline.alphabetic,
      children: [
        Text(
          money(offer ? item.offerPrice! : item.price),
          style: context.localeText(TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: ink, fontFeatures: NinjaTypography.tabular)),
        ),
        if (offer) ...[
          const SizedBox(width: 8),
          Text(
            money(item.price),
            style: context.localeText(
              theme.typography.note.copyWith(
                color: ink.withValues(alpha: 0.6),
                decoration: TextDecoration.lineThrough,
                decorationColor: ink.withValues(alpha: 0.6),
              ),
            ),
          ),
        ],
      ],
    );

    Widget grey(Widget child) => soldOut
        ? ColorFiltered(
            colorFilter: const ColorFilter.matrix([0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0, 0, 0, 1, 0]),
            child: child,
          )
        : child;

    // Without a photo: the name set big on the business's colour
    if (item.pictureUri == null) {
      final ink = c.primaryForeground;
      return grey(
        ColoredBox(
          color: c.primary,
          child: Stack(
            children: [
              badges,
              Positioned.fill(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.end,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(item.name.getText(locale), style: style.heading(context, TextStyle(fontSize: 44, height: 0.95, color: ink))),
                      if (description.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        Text(
                          description,
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: context.localeText(theme.typography.note.copyWith(color: ink.withValues(alpha: 0.8))),
                        ),
                      ],
                      const SizedBox(height: 16),
                      price(ink),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Stack(
      fit: StackFit.expand,
      children: [
        grey(
          CachedNetworkImage(
            imageUrl: item.pictureUri!,
            fit: BoxFit.cover,
            placeholder: (_, _) => ColoredBox(color: c.muted),
            errorWidget: (_, _, _) => ColoredBox(color: c.primary),
          ),
        ),
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.bottomCenter,
              end: Alignment.topCenter,
              colors: [Color(0xCC000000), Color(0x26000000), Color(0x00000000)],
            ),
          ),
        ),
        badges,
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name.getText(locale),
                  style: style.heading(
                    context,
                    const TextStyle(
                      fontSize: 32,
                      height: 1.05,
                      color: Colors.white,
                      shadows: [Shadow(color: Color(0x59000000), blurRadius: 8, offset: Offset(0, 1))],
                    ),
                  ),
                ),
                if (description.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: context.localeText(theme.typography.note.copyWith(color: Colors.white.withValues(alpha: 0.8))),
                  ),
                ],
                const SizedBox(height: 12),
                price(Colors.white),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// The card after a category's last item: the next category's name on its
/// colour and a few of its items. Resting on it, or tapping it, carries on
/// into that category.
class UpNextCard extends StatelessWidget {
  final DeckColumn column;
  final VoidCallback onGo;

  const UpNextCard({super.key, required this.column, required this.onGo});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final (fill, ink) = toneColors(theme.colors, column.tone);
    final faces = column.items.where((i) => i.pictureUri != null).take(3).toList();
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return Pressable(
      onTap: onGo,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(cardRadius)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              l10n.ninjaUpNext,
              style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: ink.withValues(alpha: 0.7))),
            ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Text(column.label, style: BrandStyle.of(context).heading(context, TextStyle(fontSize: 36, height: 1, color: ink))),
                ),
                const SizedBox(width: 16),
                Container(
                  width: 48,
                  height: 48,
                  decoration: const BoxDecoration(color: Color(0x26000000), shape: BoxShape.circle),
                  child: Icon(rtl ? LucideIcons.arrowLeft : LucideIcons.arrowRight, color: ink),
                ),
              ],
            ),
            if (faces.isNotEmpty)
              SizedBox(
                height: 48,
                child: Stack(
                  children: [
                    for (var i = faces.length - 1; i >= 0; i--)
                      PositionedDirectional(
                        start: i * 36.0,
                        // The ring, then the photo clipped to the circle inside it
                        child: Container(
                          width: 48,
                          height: 48,
                          padding: const EdgeInsets.all(2),
                          decoration: BoxDecoration(shape: BoxShape.circle, color: ink.withValues(alpha: 0.2)),
                          child: ClipOval(
                            child: CachedNetworkImage(imageUrl: faces[i].pictureUri!, fit: BoxFit.cover, width: 44, height: 44),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// An item on the whole menu: a small photo tile, the name and price under it.
/// Its photo is what a card's flies to as the deck zooms out ([ZoomPhotoAnchor]).
class ZoomTile extends ConsumerWidget {
  final MenuItem item;

  const ZoomTile({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final c = theme.colors;
    final money = ref.watch(moneyProvider);
    final locale = Localizations.localeOf(context);
    final offer = item.isOnOffer && item.offerPrice != null && item.offerPrice! < item.price;
    final name = item.name.getText(locale);
    return HoldPress(
      scale: 0.95,
      onTap: () => openItem(context, item),
      onLongPress: () => quickAdd(context, ref, item),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Opacity(
            opacity: item.isAvailable ? 1 : 0.5,
            child: AspectRatio(
              aspectRatio: 4 / 5,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  _zoomPhoto(context, item, name),
                  // Held, the deck's ring fills in the corner
                  if (item.isAvailable) const PositionedDirectional(top: 6, end: 6, child: HoldRing(size: 36)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: c.foreground)),
          ),
          Text(
            money(offer ? item.offerPrice! : item.price),
            style: context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground, fontFeatures: NinjaTypography.tabular)),
          ),
        ],
      ),
    );
  }

  /// What a card's photo flies to as the deck zooms out, and back from as it zooms in
  Widget _zoomPhoto(BuildContext context, MenuItem item, String name) {
    final c = context.theme.colors;
    return ZoomPhotoAnchor(
      view: ZoomView.grid,
      item: item,
      radius: 18,
      child: item.pictureUri == null
          ? ItemPhotoAnchor(
              id: item.id,
              radius: 18,
              child: Container(
                padding: const EdgeInsets.all(10),
                alignment: AlignmentDirectional.bottomStart,
                decoration: BoxDecoration(color: c.primary, borderRadius: BorderRadius.circular(18)),
                child: Text(
                  name,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: BrandStyle.of(context).heading(context, TextStyle(fontSize: 16, height: 1.05, color: c.primaryForeground)),
                ),
              ),
            )
          : ItemPhotoBox(item: item, radius: 18, ring: false),
    );
  }
}
