import 'package:flutter/gestures.dart' show kLongPressTimeout;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../l10n/app_localizations.dart';
import '../models/menu_item.dart';
import '../paired_items.dart';
import '../providers/menu_providers.dart';
import 'hold.dart';
import 'item.dart';
import 'item_view.dart';
import 'zoom_flight.dart';
import 'deck.dart';

/// One item's card: the photo under a scrim with its name, or without a
/// photo the name set big on the business's colour. A tap opens it grown out
/// of the card; holding one that needs no choosing fills a ring round a
/// plus, and at the full ring it is in the tray. Its photo is what flies to
/// its tile when the deck zooms out ([ZoomPhotoAnchor]).
class DeckCard extends ConsumerStatefulWidget {
  final MenuItem item;
  final bool usual;

  /// The one-time "hold to add" cue: the ring shown, with its words
  final bool hint;

  /// Held until it went into the tray
  final ValueChanged<MenuItem>? onQuickAdd;

  const DeckCard({super.key, required this.item, this.usual = false, this.hint = false, this.onQuickAdd});

  @override
  ConsumerState<DeckCard> createState() => _DeckCardState();
}

class _DeckCardState extends ConsumerState<DeckCard> with SingleTickerProviderStateMixin {
  late final AnimationController _ring;
  bool _pressing = false;

  @override
  void initState() {
    super.initState();
    _ring = AnimationController(vsync: this, duration: kLongPressTimeout);
  }

  @override
  void dispose() {
    _ring.dispose();
    super.dispose();
  }

  void _down() {
    setState(() => _pressing = true);
    if (widget.item.isAvailable) _ring.forward(from: 0);
  }

  void _up() {
    if (!mounted) return;
    setState(() => _pressing = false);
    _ring.reset();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    // Held, the ring fills on every item: at the full ring one with nothing to choose (or a saved
    // way) is in the tray, any other opens
    final quick = canQuickAdd(item, ref.watch(itemPreferenceProvider(item.id)));
    final hint = widget.hint && quick;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTapDown: (_) => _down(),
      onTapCancel: _up,
      onTapUp: (_) => _up(),
      onTap: () => openItem(context, item),
      onLongPressStart: (_) => _down(),
      onLongPress: () {
        _up();
        quickAdd(context, ref, item);
        if (quick) widget.onQuickAdd?.call(item);
      },
      onLongPressCancel: _up,
      child: AnimatedScale(
        scale: _pressing && !reduceMotion(context) ? 0.97 : 1,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
        child: ZoomPhotoAnchor(
          view: ZoomView.deck,
          item: item,
          radius: cardRadius,
          child: ItemPhotoAnchor(
            id: item.id,
            radius: cardRadius,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(cardRadius),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  CardFace(item: item, usual: widget.usual),
                  if (item.isAvailable)
                    PositionedDirectional(
                      top: 16,
                      end: 16,
                      child: AnimatedOpacity(
                        opacity: _pressing || hint ? 1 : 0,
                        duration: const Duration(milliseconds: 150),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (hint) ...[const DeckHoldWords(), const SizedBox(width: 8)],
                            PressRing(progress: _ring),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// The words of the one-time "hold to add" cue, beside the ring on the card
class DeckHoldWords extends StatelessWidget {
  const DeckHoldWords({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: const ShapeDecoration(color: Ninja.sheetScrim, shape: StadiumBorder()),
      child: Text(
        AppLocalizations.of(context)!.ninjaHintHoldAdd,
        style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: Colors.white)),
      ),
    );
  }
}
