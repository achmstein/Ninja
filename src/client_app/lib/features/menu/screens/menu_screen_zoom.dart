part of 'menu_screen.dart';

/// The menu's moves between the cards and the grid, and the jumps to a category, drawn from the menu screen's state
extension _ZoomPart on _MenuScreenState {
  /// A category turned to on the deck (a swipe sideways, a chip, the "up next" card)
  void _selectColumn(int column) {
    _update(() => _column = column);
    if (_swipeHint.pending) _swipeHint.done();
  }

  /// A column of the deck came to rest on a card. Only a swipe through the cards moves the chrome:
  /// turning to another category (which opens where it was) keeps it as it was
  void _onRowChange(int column, int row) {
    final was = _rows[column] ?? 0;
    _rows[column] = row;
    if (column != _column || row == was) return;
    _update(() {
      _pastFirst = row > 0;
      _tabsAsked = row < was;
    });
    if (row > 0 && _swipeHint.pending) _swipeHint.done();
    _syncChrome();
  }

  /// Starts a move away from [from]; false while one is still under way (they go one at a time).
  /// Under reduced motion the other view is simply there
  bool _beginZoom(ZoomView from) {
    if (_leaving != null) return false;
    if (!reduceMotion(context)) {
      _leaving = from;
      _flights = const [];
      // Held at the start until the flights are planned: the one arriving is not seen yet
      _zoom.value = 0;
      // Planned once the view arrived is laid out (and the whole menu has scrolled to where the deck
      // was): the photos of the deck's cards in view, each with its tile, measured where both are now
      WidgetsBinding.instance.addPostFrameCallback((_) {
        WidgetsBinding.instance.addPostFrameCallback((_) => _fly(from));
        WidgetsBinding.instance.scheduleFrame();
      });
    }
    return true;
  }

  void _fly(ZoomView from) {
    if (!mounted || _leaving != from) return;
    final room = _stage.currentContext?.findRenderObject() as RenderBox?;
    _update(() => _flights = room == null ? const [] : ZoomPhotos.plan(from, room));
    _zoom.forward(from: 0).whenCompleteOrCancel(() {
      if (!mounted) return;
      _update(() {
        _leaving = null;
        _flights = const [];
      });
      _syncChrome();
    });
  }

  /// The deck zoomed out: the whole menu, at the category the deck was on
  void _zoomOut() {
    if (_grid || !_beginZoom(ZoomView.deck)) return;
    final col = _columns.elementAtOrNull(_column);
    final category = col == null || col.usuals ? 0 : _column - (_columns.first.usuals ? 1 : 0);
    _update(() => _grid = true);
    _section.value = category;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.isAttached && category > 0) _scroll.jumpTo(index: category + 1);
    });
    if (_zoomHint.pending) _zoomHint.done();
    // The whole menu is a page of its own, its scroll tucking the dock
    _tuck.set(false);
    _syncChrome();
  }

  /// Back to the cards, where the deck was: [column] and [row] for elsewhere
  void _zoomIn({int? column, int? row}) {
    if (!_grid || _columns.isEmpty || !_beginZoom(ZoomView.grid)) return;
    final c = (column ?? _column).clamp(0, _columns.length - 1);
    if (row != null) _rows[c] = row;
    final at = _rows[c] ?? 0;
    _update(() {
      _grid = false;
      _column = c;
      _pastFirst = at > 0;
      // Back from the whole menu is a page opened afresh, which starts with its tabs
      _tabsAsked = true;
    });
    _syncChrome();
  }

  /// Back to the cards at the category in view, or where the deck was if that is the one
  void _backToCards() {
    final offset = _columns.isNotEmpty && _columns.first.usuals ? 1 : 0;
    final shown = (_section.value + offset).clamp(0, _columns.length - 1);
    shown == _column ? _zoomIn() : _zoomIn(column: shown, row: 0);
  }

  /// A chip tapped: its category scrolled to the top (as far as the list goes) and its chip held lit
  Future<void> _jump(int index) async {
    _held = index;
    _section.value = index;
    _jumping = true;
    try {
      await _scroll.scrollTo(index: index + 1, duration: const Duration(milliseconds: 450), curve: Curves.easeInOutCubic);
      // The last frames of the scroll land after it says it is done
      await Future<void>.delayed(const Duration(milliseconds: 80));
    } finally {
      _jumping = false;
    }
  }
}
