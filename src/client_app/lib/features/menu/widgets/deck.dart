import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/material.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import '../models/menu_item.dart';
import 'deck_card.dart';
import 'card_face.dart';
export 'deck_card.dart';
export 'card_face.dart';

/// The colour a card without a photo is painted in, round and round the categories
enum PosterTone { primary, secondary, deep }

PosterTone posterTone(int index) => PosterTone.values[index % PosterTone.values.length];

/// One column of the deck: the customer's usuals, or a category
class DeckColumn {
  final String id;
  final String label;
  final bool usuals;
  final PosterTone tone;
  final List<MenuItem> items;

  const DeckColumn({required this.id, required this.label, required this.usuals, required this.tone, required this.items});
}

/// The deck's columns (client_web's deck-model.ts buildDeck): a returning
/// customer's usuals lead as a column of their own, then each category
List<DeckColumn> buildDeck({required String usualsLabel, required List<MenuItem> usuals, required List<({String label, List<MenuItem> items})> categories}) {
  final available = usuals.where((i) => i.isAvailable).toList();
  return [
    if (available.isNotEmpty) DeckColumn(id: 'usuals', label: usualsLabel, usuals: true, tone: PosterTone.primary, items: available),
    for (final (i, c) in categories.indexed) DeckColumn(id: 'c$i', label: c.label, usuals: false, tone: posterTone(i), items: c.items),
  ];
}

(Color, Color) toneColors(NinjaColors c, PosterTone tone) => switch (tone) {
  PosterTone.primary => (c.primary, c.primaryForeground),
  PosterTone.secondary => (c.secondary, c.secondaryForeground),
  PosterTone.deep => (c.slab, c.slabInk),
};

/// A card's corner in the deck
const cardRadius = 28.0;

/// How much of the next card shows under the one in view
const _peek = 44.0;

/// The gap over each card, and the room at the top of a column
const _gap = 12.0;

/// How long the deck rests on the "up next" card before it moves on
const _advanceAfter = Duration(milliseconds: 60);

/// The deck (client_web's deck/deck.tsx): one column of big cards per
/// category, side by side; up and down within a category, sideways between
/// them, each a snap. In Arabic the columns run right to left. Resting on a
/// column's last card, "up next", carries on into the next category, and
/// the column left behind goes back to its last item.
class Deck extends StatefulWidget {
  final List<DeckColumn> columns;
  final int column;
  final ValueChanged<int> onColumnChange;

  /// The card each column opens on (a column not in it, its first); read as a column comes into view
  final Map<int, int> rows;

  /// A column came to rest on a card (the "up next" counts as its last item)
  final void Function(int column, int row)? onRowChange;

  /// The card that carries the one-time "hold to add" cue, if any
  final int? holdHintId;

  /// A card held until it went into the tray
  final ValueChanged<MenuItem>? onQuickAdd;

  const Deck({
    super.key,
    required this.columns,
    required this.column,
    required this.onColumnChange,
    this.rows = const {},
    this.onRowChange,
    this.holdHintId,
    this.onQuickAdd,
  });

  @override
  State<Deck> createState() => _DeckState();
}

class _DeckState extends State<Deck> {
  late final PageController _pager = PageController(initialPage: widget.column);
  late final Map<int, int> _rowAt = {...widget.rows};
  final Map<int, _DeckColumnState> _shown = {};
  bool _steering = false;
  Timer? _advance;
  Timer? _rewind;

  @override
  void didUpdateWidget(Deck old) {
    super.didUpdateWidget(old);
    // A chip picked: glide there, and ignore the page changes that makes
    if (widget.column != old.column && _pager.hasClients && (_pager.page?.round() ?? widget.column) != widget.column) {
      _steering = true;
      final far = ((_pager.page ?? 0) - widget.column).abs() > 1;
      final go = far || reduceMotion(context)
          ? Future<void>.sync(() => _pager.jumpToPage(widget.column))
          : _pager.animateToPage(widget.column, duration: Motion.slow, curve: Motion.move);
      go.whenComplete(() => _steering = false);
    }
  }

  @override
  void dispose() {
    _advance?.cancel();
    _rewind?.cancel();
    _pager.dispose();
    super.dispose();
  }

  /// A column came to rest on a card: told on, and on its "up next", on to the next category
  void _onRow(int column, int row) {
    _advance?.cancel();
    final col = widget.columns[column];
    final item = math.min(row, col.items.length - 1);
    _rowAt[column] = item;
    widget.onRowChange?.call(column, item);
    if (row < col.items.length || column + 1 >= widget.columns.length) return;
    _advance = Timer(_advanceAfter, () {
      widget.onColumnChange(column + 1);
      _rewind = Timer(const Duration(milliseconds: 700), () {
        _rowAt[column] = col.items.length - 1;
        _shown[column]?.jumpTo(col.items.length - 1);
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    // The cards go with a mouse's drag too, as a finger's: a deck is swiped, in a browser as on a phone
    return ScrollConfiguration(
      behavior: ScrollConfiguration.of(context).copyWith(dragDevices: PointerDeviceKind.values.toSet()),
      child: LayoutBuilder(
        builder: (context, box) {
          final height = box.maxHeight;
          final card = height - _gap - _peek;
          return PageView.builder(
            controller: _pager,
            itemCount: widget.columns.length,
            onPageChanged: (page) {
              if (!_steering) widget.onColumnChange(page);
            },
            itemBuilder: (context, c) {
              final col = widget.columns[c];
              final next = c + 1 < widget.columns.length ? widget.columns[c + 1] : null;
              return _DeckColumn(
                key: ValueKey('deck-${col.id}'),
                deck: this,
                index: c,
                height: height,
                count: col.items.length + (next != null ? 1 : 0),
                itemBuilder: (context, row) => Padding(
                  padding: const EdgeInsets.fromLTRB(16, _gap, 16, 0),
                  child: Align(
                    alignment: Alignment.topCenter,
                    child: row < col.items.length
                        ? SizedBox(
                            height: card,
                            child: DeckCard(
                              item: col.items[row],
                              usual: col.usuals && row == 0,
                              hint: col.items[row].id == widget.holdHintId,
                              onQuickAdd: widget.onQuickAdd,
                            ),
                          )
                        : SizedBox(
                            height: card * 0.5,
                            child: UpNextCard(column: next!, onGo: () => widget.onColumnChange(c + 1)),
                          ),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

/// One column of the deck, snapping card by card with the next one peeking
/// under. Its pages are a share of its height, so a new height (the chrome
/// coming or going) makes them afresh, on the card it was on.
class _DeckColumn extends StatefulWidget {
  final _DeckState deck;
  final int index;
  final double height;
  final int count;
  final IndexedWidgetBuilder itemBuilder;

  const _DeckColumn({super.key, required this.deck, required this.index, required this.height, required this.count, required this.itemBuilder});

  @override
  State<_DeckColumn> createState() => _DeckColumnState();
}

class _DeckColumnState extends State<_DeckColumn> {
  late PageController _rows = _controller(widget.deck._rowAt[widget.index] ?? 0);

  PageController _controller(int row) =>
      PageController(initialPage: row, keepPage: false, viewportFraction: ((widget.height - _peek) / widget.height).clamp(0.5, 1.0));

  @override
  void initState() {
    super.initState();
    widget.deck._shown[widget.index] = this;
  }

  @override
  void didUpdateWidget(_DeckColumn old) {
    super.didUpdateWidget(old);
    if (old.index != widget.index) {
      if (old.deck._shown[old.index] == this) old.deck._shown.remove(old.index);
      widget.deck._shown[widget.index] = this;
    }
    if (old.height != widget.height) {
      final was = _rows;
      final row = was.hasClients ? (was.page ?? 0).round() : widget.deck._rowAt[widget.index] ?? 0;
      _rows = _controller(row);
      WidgetsBinding.instance.addPostFrameCallback((_) => was.dispose());
    }
  }

  @override
  void dispose() {
    if (widget.deck._shown[widget.index] == this) widget.deck._shown.remove(widget.index);
    _rows.dispose();
    super.dispose();
  }

  void jumpTo(int row) {
    if (_rows.hasClients) _rows.jumpToPage(row);
  }

  @override
  Widget build(BuildContext context) => PageView.builder(
    controller: _rows,
    scrollDirection: Axis.vertical,
    padEnds: false,
    itemCount: widget.count,
    onPageChanged: (row) => widget.deck._onRow(widget.index, row),
    itemBuilder: widget.itemBuilder,
  );
}
