import 'item_view.dart';
import 'package:flutter/material.dart';
import '../../../core/motion/motion.dart';
import '../../../core/shell/item_layer.dart';
import '../models/menu_item.dart';

/// Where each item's photo is on screen, so an item opened from it grows out
/// of it and closes back into it; and which one is hidden while its copy is
/// in the air, so there are never two
abstract final class ItemPhotos {
  static final _anchors = <int, _ItemPhotoAnchorState>{};

  /// The item whose photo is out (its copy flying)
  static final hidden = ValueNotifier<int?>(null);

  /// The photo of [id] on screen now, where it is and its corners; null when it is not in view
  static ({Rect rect, double radius})? find(int id) {
    final anchor = _anchors[id];
    if (anchor == null || !anchor.mounted) return null;
    final box = anchor.context.findRenderObject() as RenderBox?;
    if (box == null || !box.attached || !box.hasSize) return null;
    final rect = box.localToGlobal(Offset.zero) & box.size;
    final screen = Offset.zero & MediaQuery.sizeOf(anchor.context);
    if (!screen.overlaps(rect)) return null;
    return (rect: rect, radius: anchor.widget.radius);
  }
}

/// An item's photo, known to [ItemPhotos] by its item
class ItemPhotoAnchor extends StatefulWidget {
  final int id;
  final double radius;
  final Widget child;

  const ItemPhotoAnchor({super.key, required this.id, required this.radius, required this.child});

  @override
  State<ItemPhotoAnchor> createState() => _ItemPhotoAnchorState();
}

class _ItemPhotoAnchorState extends State<ItemPhotoAnchor> {
  @override
  void initState() {
    super.initState();
    ItemPhotos._anchors[widget.id] = this;
  }

  @override
  void didUpdateWidget(ItemPhotoAnchor old) {
    super.didUpdateWidget(old);
    if (old.id != widget.id) {
      if (ItemPhotos._anchors[old.id] == this) ItemPhotos._anchors.remove(old.id);
      ItemPhotos._anchors[widget.id] = this;
    }
  }

  @override
  void dispose() {
    if (ItemPhotos._anchors[widget.id] == this) ItemPhotos._anchors.remove(widget.id);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<int?>(
    valueListenable: ItemPhotos.hidden,
    child: widget.child,
    builder: (context, hidden, child) => Opacity(opacity: hidden == widget.id ? 0 : 1, child: child),
  );
}

/// The spring an item opens and closes on (the web's springOpen)
final itemOpenSpring = SpringCurve(Motion.springOpen);

/// Opens [item] over the page (client_web's tune.tsx): its photo leaves the
/// item ([ItemPhotos]) and becomes the view's banner, the page coming up
/// round it, and closing takes it back. Added, the view fades instead: the
/// item is in the tray. [suggestion] says the item was suggested
/// ('Pairing'), which its line keeps saying. In the app's frame it opens
/// under the dock ([ItemLayer]), the tray in reach; out of it, over all.
Future<void> showItemView(BuildContext context, MenuItem item, {String? suggestion}) {
  final from = ItemPhotos.find(item.id);
  final navigator = ItemLayer.maybeOf(context) ?? Navigator.of(context, rootNavigator: true);
  return navigator.push(ItemRoute(item: item, from: from, suggestion: suggestion));
}

class ItemRoute extends PageRoute<void> {
  final MenuItem item;
  final ({Rect rect, double radius})? from;
  final String? suggestion;

  /// Leaving without going back into its item: added to the tray, or handing over to another item
  bool quiet = false;

  ItemRoute({required this.item, this.from, this.suggestion});

  @override
  bool get opaque => false;

  @override
  Color? get barrierColor => null;

  @override
  String? get barrierLabel => null;

  @override
  bool get maintainState => true;

  @override
  Duration get transitionDuration => itemOpenSpring.duration;

  @override
  Duration get reverseTransitionDuration => quiet ? const Duration(milliseconds: 180) : itemOpenSpring.duration;

  @override
  Widget buildPage(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) => ItemView(route: this);

  @override
  Widget buildTransitions(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) => child;
}
