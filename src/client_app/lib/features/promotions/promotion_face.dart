part of 'promotion.dart';

/// One promotion in the deck's frame: its picture whole, sitting a little
/// down from the top, over the same picture blown up and blurred to fill the
/// frame; on the dark foot, its headline and, for an item the app has, what
/// it is and what it costs
class _PromotionFace extends ConsumerWidget {
  final Promotion promotion;

  const _PromotionFace({super.key, required this.promotion});

  /// The item it promotes, when the menu the app has loaded has it
  MenuItem? _item(WidgetRef ref) {
    final id = promotion.linkId;
    final branchId = ref.watch(selectedBranchIdProvider);
    if (promotion.link != PromotionLink.item || id == null || branchId == null) return null;
    final menu = ref.watch(groupedMenuItemsProvider((ref.watch(localeProvider), branchId))).value;
    return menu?.values.expand((items) => items).where((item) => item.id == id).firstOrNull;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final c = theme.colors;
    final url = promotion.pictureAt(1280) ?? '';
    final item = _item(ref);
    final money = ref.watch(moneyProvider);
    final description = item?.description.localized(context).trim() ?? '';
    final onOffer = item != null && item.isOnOffer && item.offerPrice != null;
    final headline = promotion.headline.localized(context);
    return Semantics(
      label: headline,
      image: true,
      child: LayoutBuilder(
        builder: (context, box) => Stack(
          fit: StackFit.expand,
          children: [
            // The picture's own colours, blurred, fill the frame
            Transform.scale(
              scale: 1.25,
              child: Opacity(
                opacity: 0.8,
                child: ImageFiltered(
                  imageFilter: ImageFilter.blur(sigmaX: 28, sigmaY: 28, tileMode: TileMode.decal),
                  child: CachedNetworkImage(
                    imageUrl: url,
                    fit: BoxFit.cover,
                    placeholder: (context, _) => ColoredBox(color: c.muted),
                    errorWidget: (context, _, _) => ColoredBox(color: c.muted),
                  ),
                ),
              ),
            ),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x1A000000), Color(0x00000000), Color(0xB3000000)],
                  stops: [0, 0.45, 1],
                ),
              ),
            ),
            // The picture whole, as the business designed it
            Positioned(
              top: box.maxHeight * 0.14,
              left: 0,
              right: 0,
              child: CachedNetworkImage(
                imageUrl: url,
                fit: BoxFit.contain,
                width: box.maxWidth,
                errorWidget: (context, _, _) => const SizedBox.shrink(),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (headline.isNotEmpty)
                      Text(
                        headline,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.title.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
                      ),
                    if (description.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.note.copyWith(color: Colors.white.withValues(alpha: 0.85))),
                      ),
                    ],
                    if (item != null) ...[
                      const SizedBox(height: 8),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          if (onOffer) ...[
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                              decoration: ShapeDecoration(color: c.primary, shape: const StadiumBorder()),
                              child: Text(
                                money(item.offerPrice!),
                                style: context.localeText(
                                  theme.typography.name.copyWith(color: c.primaryForeground, fontWeight: FontWeight.w800, fontSize: 17),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              money(item.price),
                              style: context.localeText(
                                theme.typography.note.copyWith(
                                  color: Colors.white.withValues(alpha: 0.7),
                                  decoration: TextDecoration.lineThrough,
                                  decorationColor: Colors.white.withValues(alpha: 0.7),
                                ),
                              ),
                            ),
                          ] else
                            Text(
                              money(item.price),
                              style: context.localeText(theme.typography.name.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
