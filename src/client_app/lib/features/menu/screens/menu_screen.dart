import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scrollable_positioned_list/scrollable_positioned_list.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/brand/styles.dart';
import '../../../core/motion/motion.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/shell/deck_compact.dart';
import '../../../core/shell/item_layer.dart';
import '../../../core/shell/tuck.dart';
import '../../../core/ui/gesture_hint.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/notice_card.dart';
import '../../../l10n/app_localizations.dart';
import '../../cart/widgets/tray.dart' show orderOpenProvider;
import '../../cart/widgets/tray_model.dart' show DockMetrics;
import '../models/menu_item.dart';
import '../paired_items.dart';
import '../providers/menu_providers.dart';
import '../widgets/deck.dart';
import '../widgets/menu_skeleton.dart';
import '../widgets/pinch.dart';
import '../widgets/zoom_flight.dart';
import '../../promotions/promotion.dart';
import '../widgets/menu_screen_parts.dart';

part 'menu_screen_view.dart';

part 'menu_screen_zoom.dart';
part 'menu_screen_hints.dart';

/// One of the menu's sections: a category and its items
typedef MenuSection = ({String label, List<MenuItem> items});

/// The menu's sections: each category with anything in it, in the business's
/// order. The most popular are not repeated here: each of them is an item in
/// its category (client_web's list shows the categories alone).
List<MenuSection> menuSections(Map<MenuCategory, List<MenuItem>> grouped, Locale locale) => [
  for (final MapEntry(key: category, value: items) in grouped.entries)
    if (category.id >= 0 && items.isNotEmpty) (label: category.name.getText(locale), items: items),
];

/// How long the deck must sit idle before a first-visit cue shows
const _cueAfter = Duration(milliseconds: 1400);

/// The menu tab as client_web draws it (components/menu/menu-screen.tsx), in
/// the style the business chose. A list, or the tiles, is one scrolling page
/// under the tab's large title, each category a heading over its items
/// (list/menu-grid.tsx). The deck is big cards, one column a category
/// (deck/deck.tsx); two fingers closing on it, a tap on the category in
/// view, or the grid button, zooms out to the whole menu as small tiles, the
/// photos of the cards in view flying to their tiles; two fingers opening
/// there, or the button, goes back to the cards the same way. Past the
/// deck's first card the chrome makes room for the cards. The categories are
/// chips above the dock, in the thumb's reach: on the cards they turn the
/// deck, on the page they follow the one in view and jump to one. A tap on a
/// item opens its options; its plus, or a held press, puts it straight in the
/// tray. A first visit is shown the deck's gestures, once each.
class MenuScreen extends ConsumerStatefulWidget {
  const MenuScreen({super.key});

  @override
  ConsumerState<MenuScreen> createState() => _MenuScreenState();
}

class _MenuScreenState extends ConsumerState<MenuScreen> with TickerProviderStateMixin {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  final _scroll = ItemScrollController();
  final _positions = ItemPositionsListener.create();
  final _section = ValueNotifier(0);
  int _sections = 0;

  /// The whole menu's height and how much of its bottom the categories and the whole dock cover: the
  /// list runs on under them, so what is read is the part above
  double _listHeight = 0;
  double _listCover = 0;

  /// The deck's column in view, and whether the deck is zoomed out to the whole menu
  int _column = 0;
  bool _grid = false;
  bool _deckLayout = false;
  bool _staged = false;
  List<DeckColumn> _columns = const [];

  /// The card each column of the deck rests on, so zooming out finds it and back in lands on it
  final Map<int, int> _rows = {};

  /// The deck past its first card, and whether the last card swiped was back up one (the tabs asked back)
  bool _pastFirst = false;
  bool _tabsAsked = false;

  /// Between the deck and the whole menu both are on screen for the move: the one left fades out as
  /// the one arrived fades in, and the photos of the cards in view fly to their tiles (or back from
  /// them), all on the one spring. [_leaving] is the view being left, gone once it settles
  final _stage = GlobalKey();
  ZoomView? _leaving;
  List<ZoomFlight> _flights = const [];
  late final AnimationController _zoom;
  late final Animation<double> _zoomed;

  /// The chips' own height, measured: the deck runs under them while they are over its peek
  final _chips = GlobalKey();
  double _chipsHeight = 48;

  /// First visit: each gesture shown once, one after another, while nothing else is going on
  final _swipeHint = Hint(HintKey.swipe);
  final _zoomHint = Hint(HintKey.zoom);
  final _holdHint = Hint(HintKey.holdAdd);
  late final AnimationController _demo;
  HintKey? _demoOf;
  Timer? _cueTimer;
  String? _cueTimerFor;

  /// The shell's chrome, which the deck moves
  late final DeckCompact _compactChrome;
  late final DockTuck _tuck;

  /// The category a chip was tapped for: lit while the scroll runs there and after it, until the
  /// customer scrolls themselves (near the end the list cannot bring its heading to the top, and
  /// the spy alone would light another)
  int? _held;

  /// The tapped chip's own scroll is running: its movement does not let go of the chip
  bool _jumping = false;

  @override
  void initState() {
    super.initState();
    _zoom = AnimationController(vsync: this, value: 1, duration: zoomSpring.duration);
    _zoomed = CurvedAnimation(parent: _zoom, curve: zoomSpring);
    _demo = AnimationController(vsync: this);
    _compactChrome = ref.read(deckCompactProvider.notifier);
    _tuck = ref.read(dockTuckProvider.notifier);
    _positions.itemPositions.addListener(_spy);
    for (final hint in [_swipeHint, _zoomHint, _holdHint]) {
      hint.addListener(_onHints);
    }
    cueOnScreen.addListener(_onHints);
    itemOpen.addListener(_onHints);
    pendingCategory.addListener(_turnToCategory);
    ref.listenManual(livePromotionsProvider, (_, next) => _offerPromotions(next.value ?? const []), fireImmediately: true);
  }

  @override
  void dispose() {
    pendingCategory.removeListener(_turnToCategory);
    _promoTimer?.cancel();
    _positions.itemPositions.removeListener(_spy);
    _section.dispose();
    cueOnScreen.removeListener(_onHints);
    itemOpen.removeListener(_onHints);
    for (final hint in [_swipeHint, _zoomHint, _holdHint]) {
      hint.removeListener(_onHints);
      hint.dispose();
    }
    _cueTimer?.cancel();
    _demo.dispose();
    _zoom.dispose();
    // Off the menu the chrome is whole again (told once the tree is done changing)
    final compact = _compactChrome;
    final tuck = _tuck;
    final drove = _pastFirst;
    scheduleMicrotask(() {
      try {
        compact.set(null);
        if (drove) tuck.set(false);
      } catch (_) {
        // The app itself is closing
      }
    });
    super.dispose();
  }

  /// The deck past its first card: the chrome makes room for the cards. By where the customer is
  /// rather than which way they last swiped, so going back a card to compare two items keeps the
  /// room; the first card brings the chrome back. Held as it was while the deck is being left, so
  /// its cards do not change size under their flying photos
  bool get _compact => _cardsShown && _pastFirst;

  /// Asked back on the compact deck, the dock's tabs come up over the next card's peek rather than
  /// taking the cards' room: the categories and the dock rise over the deck's bottom, the cards unmoved
  bool get _tabsOver => _compact && _tabsAsked;

  /// The deck's cards are on screen (or being left), so the chrome is theirs to move
  bool get _cardsShown => _deckLayout && _columns.isNotEmpty && (!_grid || _leaving == ZoomView.deck);

  /// Tells the shell how the chrome stands: compact (the top bar up), and the dock's tabs folded
  /// while the deck is past its first card and was not swiped back. With no cards on screen the
  /// page's scroll has the top bar again
  void _syncChrome() {
    void tell() {
      if (!mounted) return;
      _compactChrome.set(_cardsShown ? _compact : null);
      if (_deckLayout && !_grid) _tuck.set(_compact && !_tabsAsked);
    }

    if (SchedulerBinding.instance.schedulerPhase == SchedulerPhase.persistentCallbacks) {
      WidgetsBinding.instance.addPostFrameCallback((_) => tell());
    } else {
      tell();
    }
  }

  /// Which category is in view: the last one whose heading has reached the
  /// top of the page; at the end of the page the last one, however short
  void _spy() {
    if (_sections == 0) return;
    // A tapped chip stays lit until the customer scrolls themselves
    final held = _held;
    if (held != null) {
      if (_section.value != held) _section.value = held;
      return;
    }
    final positions = _positions.itemPositions.value;
    if (positions.isEmpty) return;
    // The line a heading must reach to light its chip: near the top, until the last half-screen of the
    // list, over which it slides down to the bottom. The last categories, whose headings can never reach
    // the top, each light in turn as the list's end comes up, the last one at the end itself. In the
    // list's fractions of the part above the categories (seen), the rest being under them and the dock
    final seen = _listHeight > 0 ? ((_listHeight - _listCover) / _listHeight).clamp(0.1, 1.0) : 1.0;
    final last = positions.where((p) => p.index == _sections).firstOrNull;
    final left = last == null ? double.infinity : ((last.itemTrailingEdge - seen) / seen).clamp(0.0, double.infinity);
    final ramp = (1 - left / 0.5).clamp(0.0, 1.0);
    final line = (0.08 + (0.92 - 0.08) * ramp) * seen;
    var index = 0;
    for (final p in positions) {
      // Item 0 is the title; the sections follow it
      if (p.index > 0 && p.itemLeadingEdge <= line && p.index - 1 > index) index = p.index - 1;
    }
    if (_section.value != index) _section.value = index;
  }

  /// The menu's sections as last built, for a promotion's button to turn to one
  List<MenuSection> _sectionList = const [];

  /// A promotion's button asked for a category: the deck turns to it, the whole menu scrolls to it
  void _turnToCategory() {
    final id = pendingCategory.value;
    if (id == null || !mounted || _sectionList.isEmpty) return;
    pendingCategory.value = null;
    bool holds(List<MenuItem> items) => items.any((i) => i.catalogTypeId == id);
    if (_deckLayout && !_grid && _columns.isNotEmpty) {
      final index = _columns.indexWhere((c) => !c.usuals && holds(c.items));
      if (index >= 0) _selectColumn(index);
    } else {
      final index = _sectionList.indexWhere((s) => holds(s.items));
      if (index >= 0) _jump(index);
    }
  }

  /// The promotions running at the branch: their deck opens once on its own as the menu settles while any
  /// is new to this device, with nothing open over it and no cue on screen; after that the gift in the top
  /// bar opens it again. Opening it marks every one in it seen
  Timer? _promoTimer;
  void _offerPromotions(List<Promotion> promotions) {
    _promoTimer?.cancel();
    if (!anyUnseen(promotions, ref.read(seenPromotionsProvider))) return;
    _promoTimer = Timer(const Duration(milliseconds: 900), () {
      // Seen asked again now: the device's list comes in from storage a moment after a launch
      final seen = ref.read(seenPromotionsProvider);
      if (!mounted || !(ModalRoute.of(context)?.isCurrent ?? true) || !anyUnseen(promotions, seen)) return;
      // Something open over the menu: asked again a moment later
      if (itemOpen.value || ref.read(orderOpenProvider) || cueOnScreen.value != null) return _offerPromotions(promotions);
      // It opens on the first one not seen yet
      showPromotions(context, promotions, start: promotions.indexWhere((p) => !seen.contains(p.seenKey)));
    });
  }

  void _onHints() {
    if (!mounted) return;
    // The deck acts the swipe or the pinch out with the fingertip, twice
    final showing = _swipeHint.showing
        ? HintKey.swipe
        : _zoomHint.showing
        ? HintKey.zoom
        : null;
    if (showing != _demoOf) {
      _demoOf = showing;
      if (showing != null && !reduceMotion(context)) {
        _demo.duration = gestureRun(showing == HintKey.swipe ? GestureKind.swipe : GestureKind.pinch);
        _demo.forward(from: 0);
      } else {
        _demo.value = 0;
      }
    }
    setState(() {});
  }

  @override
  Widget build(BuildContext context) => _screen(context);
}
