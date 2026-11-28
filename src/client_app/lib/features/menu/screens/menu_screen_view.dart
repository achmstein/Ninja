part of 'menu_screen.dart';

/// The menu screen as drawn: the stage with the cards or the whole menu, the categories on the dock, and the cues
extension _ViewPart on _MenuScreenState {
  Widget _screen(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final locale = ref.watch(localeProvider);
    final branchId = ref.watch(selectedBranchIdProvider);
    final ordering = ref.watch(branchProvider).selectedBranch?.isOrderingEnabled ?? true;
    final layout = BrandStyle.of(context).layout.menuItem;
    final c = context.theme.colors;
    if (branchId == null) return MenuSkeleton(layout: layout);

    final grouped = ref.watch(groupedMenuItemsProvider((locale, branchId)));
    final sections = menuSections(grouped.value ?? const {}, locale);
    _sections = sections.length;
    _sectionList = sections;
    // A promotion's category asked for before the menu came in: turned to now it has
    if (pendingCategory.value != null && sections.isNotEmpty) WidgetsBinding.instance.addPostFrameCallback((_) => _turnToCategory());
    // The deck: the customer's usuals first, then each category
    final deck = layout == MenuItemLayout.deck;
    _deckLayout = deck;
    _columns = deck ? buildDeck(usualsLabel: l10n.yourUsuals, usuals: ref.watch(topMenuItemsProvider).value ?? const [], categories: sections) : const [];
    final staged = deck && _columns.isNotEmpty;
    // The cards come (or go, the menu changed under them): the chrome is theirs to move, or no longer
    if (staged != _staged) {
      _staged = staged;
      _syncChrome();
    }
    final cards = staged && !_grid;
    final showDeck = staged && (!_grid || _leaving == ZoomView.deck);
    final showGrid = !staged || _grid || _leaving == ZoomView.grid;
    final compact = _compact;
    final tabsOver = _tabsOver;
    final holdHintId = deck ? _hints(ready: staged && grouped.hasValue) : null;
    // The dock over the bottom of the page: the categories sit on it
    final dock = DockCover.of(context) ?? MediaQuery.paddingOf(context).bottom;
    // Over the cards' peek while the tabs are asked back on the compact deck; else the deck stops above them
    final under = sections.isEmpty ? 0.0 : (tabsOver ? _chipsHeight - DockMetrics.of(MediaQuery.sizeOf(context).height).tabs : _chipsHeight);
    // The whole menu runs on under the categories and the dock, its end clear of them with the dock
    // whole: its height never changes with the dock's tuck, which moved its end (the list's end kept at
    // the end on every frame of the dock coming back, fighting a fling or a finger, and shook)
    _listCover = MediaQuery.paddingOf(context).bottom + under;

    final body = grouped.when(
      skipLoadingOnRefresh: true,
      loading: () => MenuSkeleton(layout: layout),
      error: (error, _) => Center(
        child: EmptyState(
          icon: LucideIcons.circleAlert,
          title: l10n.failedToLoadMenu(error.toString()),
          action: NinjaButton(
            mainAxisSize: MainAxisSize.min,
            onPress: () => ref.invalidate(groupedMenuItemsProvider((locale, branchId))),
            child: Text(l10n.retry),
          ),
        ),
      ),
      data: (_) => sections.isEmpty
          ? Center(
              child: EmptyState(icon: LucideIcons.utensilsCrossed, title: l10n.noItemsAvailable),
            )
          : RefreshIndicator(
              color: c.foreground,
              backgroundColor: c.background,
              onRefresh: () async {
                ref.invalidate(groupedMenuItemsProvider((locale, branchId)));
                await ref.read(groupedMenuItemsProvider((locale, branchId)).future);
              },
              child: MediaQuery.removePadding(
                context: context,
                removeBottom: true,
                // The customer's own scrolling (a finger, a wheel, a trackpad) lets go of the chip they tapped
                child: NotificationListener<ScrollUpdateNotification>(
                  onNotification: (n) {
                    if (!_jumping && _held != null) {
                      _held = null;
                      _spy();
                    }
                    return false;
                  },
                  child: LayoutBuilder(
                    builder: (context, box) {
                      _listHeight = box.maxHeight;
                      return ScrollablePositionedList.builder(
                        itemScrollController: _scroll,
                        itemPositionsListener: _positions,
                        // The top bar coming back at the end shortens the list: it stays at its end in the same frame
                        physics: const StayAtEndPhysics(parent: AlwaysScrollableScrollPhysics()),
                        padding: EdgeInsets.fromLTRB(16, 12, 16, 24 + _listCover),
                        itemCount: sections.length + 1,
                        itemBuilder: (context, index) {
                          if (index == 0) {
                            // The deck zoomed out has the way back to its cards by its title
                            return deck ? MenuHead(title: l10n.ninjaWholeMenu, paused: !ordering, onBack: _zoomIn) : MenuHead(title: l10n.menu, paused: !ordering);
                          }
                          return MenuSectionView(section: sections[index - 1], layout: layout);
                        },
                      );
                    },
                  ),
                ),
              ),
            ),
    );

    // The cards and their cues stand on the categories, which stand on the dock, going down and up with
    // it; under the tabs, too, when they are asked back over the compact deck's peek
    Widget onDock(Widget child) => Stack(
      fit: StackFit.expand,
      clipBehavior: Clip.none,
      children: [AnimatedPositioned(duration: tuckSettle, curve: Curves.easeOut, left: 0, right: 0, top: 0, bottom: dock + under, child: child)],
    );

    Widget fade(ZoomView view, Widget child) => IgnorePointer(
      ignoring: _leaving == view,
      child: AnimatedBuilder(
        animation: _zoomed,
        child: child,
        builder: (context, child) {
          final p = _zoomed.value;
          // The one left fades out over the first two fifths, the one arrived in over the first half
          final opacity = _leaving == view ? 1 - (p / 0.4).clamp(0.0, 1.0) : (_leaving == null ? 1.0 : (p / 0.5).clamp(0.0, 1.0));
          return Opacity(opacity: opacity, child: child);
        },
      ),
    );

    final Widget content = staged
        ? KeyedSubtree(
            key: const ValueKey('stage'),
            child: Stack(
              fit: StackFit.expand,
              children: [
                ClipRect(
                  key: _stage,
                  child: _demoOver(
                    Stack(
                      fit: StackFit.expand,
                      children: [
                        if (showGrid)
                          fade(
                            ZoomView.grid,
                            // Two fingers opening on the whole menu go back to the cards
                            PinchWatch(watch: Pinch.open, onPinch: _zoomIn, child: body),
                          ),
                        if (showDeck)
                          fade(
                            ZoomView.deck,
                            onDock(
                              Column(
                                children: [
                                  // On the cards, over the first one, and gone with the chrome past there
                                  if (!ordering)
                                    AnimatedSize(
                                      duration: tuckSettle,
                                      curve: Curves.easeOut,
                                      child: AnimatedOpacity(
                                        opacity: compact ? 0 : 1,
                                        duration: tuckSettle,
                                        child: compact ? const SizedBox(width: double.infinity) : PausedNotice(title: l10n.orderingPausedTitle),
                                      ),
                                    ),
                                  Expanded(
                                    // The deck moves the dock itself (by the card it is on), not by how far it has scrolled
                                    child: NotificationListener<ScrollNotification>(
                                      onNotification: (_) => true,
                                      // Two fingers closing on the cards zoom out to the whole menu
                                      child: PinchWatch(
                                        watch: Pinch.close,
                                        onPinch: _zoomOut,
                                        child: Deck(
                                          columns: _columns,
                                          column: _column.clamp(0, _columns.length - 1),
                                          onColumnChange: _selectColumn,
                                          rows: _rows,
                                          onRowChange: _onRowChange,
                                          holdHintId: holdHintId,
                                          onQuickAdd: (_) {
                                            if (_holdHint.pending) _holdHint.done();
                                          },
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        if (_flights.isNotEmpty)
                          Positioned.fill(
                            child: ZoomFlights(flights: _flights, progress: _zoomed),
                          ),
                      ],
                    ),
                  ),
                ),
                // The fingertip acting the cue out over the cards, and its words under the top
                Positioned.fill(
                  child: onDock(
                    AnimatedSwitcher(
                      duration: const Duration(milliseconds: 180),
                      child: _swipeHint.showing
                          ? const GestureHint(key: ValueKey('swipe-tip'), kind: GestureKind.swipe)
                          : _zoomHint.showing
                          ? const GestureHint(key: ValueKey('pinch-tip'), kind: GestureKind.pinch)
                          : holdHintId != null
                          ? const GestureHint(key: ValueKey('hold-tip'), kind: GestureKind.hold)
                          : const SizedBox.shrink(),
                    ),
                  ),
                ),
                Positioned(
                  top: 12,
                  left: 0,
                  right: 0,
                  child: Center(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 180),
                      child: _swipeHint.showing
                          ? HintBubble(key: const ValueKey('swipe'), icon: LucideIcons.moveVertical, text: l10n.ninjaHintSwipe)
                          : _zoomHint.showing
                          ? HintBubble(key: const ValueKey('zoom'), icon: LucideIcons.layoutGrid, text: l10n.ninjaHintZoom)
                          : const SizedBox.shrink(),
                    ),
                  ),
                ),
              ],
            ),
          )
        : KeyedSubtree(key: const ValueKey('page'), child: body);

    if (sections.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final h = _chips.currentContext?.size?.height;
        if (mounted && h != null && h != _chipsHeight) _update(() => _chipsHeight = h);
      });
    }
    return Stack(
      fit: StackFit.expand,
      children: [
        // Between the loading page and the menu, one fades out as the other fades in. The whole page:
        // the list runs on under the categories and the dock, the cards stand on them
        Positioned.fill(
          child: AnimatedSwitcher(duration: Motion.base, switchInCurve: Motion.enter, switchOutCurve: Motion.exit, child: content),
        ),
        // The page under the dock, as the web's menu has it: the items end at the categories, and
        // none shows round the dock or under it, down to the screen's edge
        AnimatedPositioned(
          duration: tuckSettle,
          curve: Curves.easeOut,
          left: 0,
          right: 0,
          bottom: 0,
          height: dock,
          child: IgnorePointer(child: ColoredBox(color: c.background)),
        ),
        if (sections.isNotEmpty)
          // The categories, just above the dock; they come down with it as it tucks away
          AnimatedPositioned(
            duration: tuckSettle,
            curve: Curves.easeOut,
            left: 0,
            right: 0,
            bottom: dock,
            child: DecoratedBox(
              key: _chips,
              decoration: BoxDecoration(
                color: c.background,
                boxShadow: const [BoxShadow(color: Color(0x59000000), offset: Offset(0, -10), blurRadius: 18, spreadRadius: -14)],
              ),
              child: Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: cards
                    // On the cards the chips turn the deck; the one in view again, or the button, zooms out
                    ? LiquidChips(
                        labels: [for (final c in _columns) c.label],
                        active: _column.clamp(0, _columns.length - 1),
                        onSelect: (i) => i == _column ? _zoomOut() : _selectColumn(i),
                        trailing: NinjaIconButton(size: 36, semanticLabel: l10n.ninjaWholeMenu, onPress: _zoomOut, child: const Icon(LucideIcons.layoutGrid)),
                      )
                    : ValueListenableBuilder<int>(
                        valueListenable: _section,
                        builder: (context, active, _) => LiquidChips(
                          labels: [for (final s in sections) s.label],
                          active: active.clamp(0, sections.length - 1),
                          onSelect: _jump,
                          trailing: deck
                              ? NinjaIconButton(
                                  size: 36,
                                  semanticLabel: l10n.ninjaBackToCards,
                                  onPress: _backToCards,
                                  child: const Icon(LucideIcons.galleryVertical),
                                )
                              : null,
                        ),
                      ),
              ),
            ),
          ),
      ],
    );
  }
}
