part of 'item_view.dart';

/// The item photo in the air between its place on the menu and the open item, drawn from the item view state
extension _FlightPart on _ItemViewState {
  Widget _flight(BuildContext context, double p, MediaQueryData media) {
    final from = _flightFrom!;
    final banner = _bannerRect(media);
    final rect = Rect.lerp(from.rect, banner, p)!;
    final radius = from.radius * (1 - p).clamp(0.0, 1.0);
    return Positioned.fromRect(
      rect: rect,
      child: IgnorePointer(
        child: ClipRRect(
          borderRadius: BorderRadius.circular(radius),
          child: ItemViewPhoto(item: item, iconSize: 48),
        ),
      ),
    );
  }

  /// Where the banner is now: its own place when laid out, else where it opens
  Rect _bannerRect(MediaQueryData media) {
    final box = _banner.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.attached && box.hasSize) return box.localToGlobal(Offset.zero) & box.size;
    return Rect.fromLTWH(0, media.padding.top, media.size.width, (media.size.width * 7 / 16).clamp(0.0, 180.0));
  }

  /// A suggestion tapped: in with its defaults when nothing needs choosing, its photo flying from
  /// its card to the tray as every add's does; else it opens in this one's place, grown out of that photo
  void _suggest(MenuItem suggested, Rect? photo) {
    final preference = ref.read(itemPreferenceProvider(suggested.id));
    if (canQuickAdd(suggested, preference)) {
      HapticFeedback.selectionClick();
      final cart = ref.read(cartProvider.notifier);
      trayFlights.fly(
        from: photo,
        radius: Ninja.tileRadius,
        photo: suggested.pictureUri,
        reduced: reduceMotion(context),
        land: () => cart.addItem(suggestedLine(suggested, 'Pairing', preference)),
      );
      return;
    }
    widget.route.quiet = true;
    final from = photo == null || reduceMotion(context) ? null : (rect: photo, radius: Ninja.tileRadius);
    Navigator.of(context).pushReplacement(ItemRoute(item: suggested, from: from, suggestion: 'Pairing'));
  }
}
