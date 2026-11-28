part of 'menu_screen.dart';

/// The menu's first-visit cues and the demo's veil, drawn from the menu screen's state
extension _HintsPart on _MenuScreenState {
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
    _update(() {});
  }

  /// One timer for the cues: waiting for the deck to sit idle before one shows, or for one shown to
  /// run its course. Asked for on every build; a new ask replaces the old, the same one carries on
  void _cue(String? what, Duration after, VoidCallback run) {
    if (what == _cueTimerFor) return;
    _cueTimer?.cancel();
    _cueTimerFor = what;
    if (what != null) {
      _cueTimer = Timer(after, () {
        _cueTimerFor = null;
        if (mounted) run();
      });
    }
  }

  /// The cues, from where the deck is now: which one is next, whether it may show, and the card a
  /// "hold to add" sits on
  int? _hints({required bool ready}) {
    final current = _swipeHint.pending
        ? _swipeHint
        : _zoomHint.pending
        ? _zoomHint
        : _holdHint.pending
        ? _holdHint
        : null;
    if (current == null) {
      _cue(null, Duration.zero, () {});
      return null;
    }
    // An item or the order open over the menu, or another tab in front, is something going on. Only a
    // cue still to show asks: with none left, opening either does not rebuild the menu
    final covered =
        itemOpen.value || ref.watch(orderOpenProvider) || !(ModalRoute.of(context)?.isCurrent ?? true) || !TickerMode.valuesOf(context).enabled;
    final idle = ready && !_grid && _leaving == null && !covered;
    final col = _columns.elementAtOrNull(_column);
    final active = col?.items.elementAtOrNull(_rows[_column] ?? 0);
    // "Hold to add" waits for a card a long press would add straight away
    final fits = current != _holdHint || (active != null && canQuickAdd(active, ref.watch(itemPreferenceProvider(active.id))));
    final kind = current == _swipeHint
        ? GestureKind.swipe
        : current == _zoomHint
        ? GestureKind.pinch
        : GestureKind.hold;
    if (current.showing) {
      // One showing as an item opens (or the deck is left) is over, so nothing is left over what opened
      if (!idle) {
        _cue(null, Duration.zero, () {});
        WidgetsBinding.instance.addPostFrameCallback((_) => current.done());
      } else {
        _cue('done:${current.key.name}', gestureShown(kind), current.done);
      }
    } else if (idle && cueOnScreen.value == null && fits) {
      _cue('show:${current.key.name}', _cueAfter, current.show);
    } else {
      _cue(null, Duration.zero, () {});
    }
    return _holdHint.showing && active != null && canQuickAdd(active, ref.watch(itemPreferenceProvider(active.id))) ? active.id : null;
  }

  /// The deck's own demo of the cue showing: a nudge up for the swipe, a breath out for the pinch
  Widget _demoOver(Widget child) => AnimatedBuilder(
    animation: _demo,
    child: child,
    builder: (context, child) {
      final key = _demoOf;
      if (key == null || _demo.duration == null) return child!;
      final kind = key == HintKey.swipe ? GestureKind.swipe : GestureKind.pinch;
      final p = gesturePassAt(kind, _demo.duration! * _demo.value);
      return key == HintKey.swipe
          ? Transform.translate(offset: Offset(0, keyframes(const [0, -56, 0, -28, 0], const [0, 0.3, 0.55, 0.75, 1], p)), child: child)
          : Transform.scale(scale: keyframes(const [1, 0.9, 0.9, 1], const [0, 0.3, 0.7, 1], p), child: child);
    },
  );
}
