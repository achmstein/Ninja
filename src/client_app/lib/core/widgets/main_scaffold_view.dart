part of 'main_scaffold.dart';

/// The app frame as drawn: the page, the dimming, the dock with the tray and the tabs
extension _ViewPart on _MainScaffoldState {
  Widget _screen(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final media = MediaQuery.of(context);
    final metrics = DockMetrics.of(media.size.height);
    final reduced = reduceMotion(context);
    trayKeepsOrder(ref, _tray);

    // The places tab exists only for a tenant with something to book or a clock to watch
    final features = ref.watch(featuresProvider);
    final rooms = features.reservations || features.timeBilling;
    // A business with rooms books rooms; a restaurant books tables — same tab, its own icon
    final branchId = ref.watch(selectedBranchIdProvider);
    final hasRooms = branchId != null && (ref.watch(placesProvider(branchId)).value?.any((p) => p.kind == PlaceKind.room) ?? true);
    // A place held while the customer walks over: the visit tab is named after it and counts its time down
    final hold = openReservationOf(ref.watch(myReservationsProvider).value ?? const []);
    final holdName = hold?.placeName.localized(context) ?? '';
    final tabs = <DockTab>[
      (route: '/menu', icon: LucideIcons.coffee, label: l10n.menu, hold: null),
      if (hold != null)
        (route: '/places', icon: hold.placeKind.icon, label: holdName.isEmpty ? l10n.reserved : holdName, hold: hold)
      else if (rooms)
        (
          route: '/places',
          icon: hasRooms ? LucideIcons.gamepad2 : LucideIcons.calendarClock,
          label: placesTabLabel(l10n, ref.watch(myStaysProvider).value ?? const []),
          hold: null,
        ),
      (route: '/profile', icon: LucideIcons.user, label: l10n.youTab, hold: null),
    ];
    final location = GoRouterState.of(context).matchedLocation;
    final active = math.max(0, tabs.indexWhere((t) => location.startsWith(t.route)));
    final onMenu = location.startsWith('/menu');

    // The dock's row: the order on the menu, else what is running
    final cartEmpty = ref.watch(cartProvider.select((c) => c.isEmpty));
    // A first item on its way into an empty tray brings the row up under it
    final trayRow = onMenu && (!cartEmpty || trayFlights.inFlight);
    final billRow = !trayRow && ref.watch(dockRowShownProvider);
    final hasRow = trayRow || billRow;
    // Off the menu (or emptied) the order has nowhere to stand open
    if (!trayRow && _tray.expanded) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _tray.expanded) _tray.setExpanded(false, reduced: true);
      });
    }

    final tucked = ref.watch(dockTuckProvider) && !_tray.expanded;
    // With no row to keep, tucking the tabs is the whole dock going; with one, the row settles onto the bottom edge
    final gone = tucked && !hasRow;
    final stuck = tucked && hasRow;
    final safeBottom = media.viewPadding.bottom;
    // Off the bottom edge by the dock's own inset, clear of the phone's: Android's gesture bar is its inset,
    // so the dock stands the inset above it there (a browser's own bottom bar gives the web that room);
    // iPhone's home indicator sits low in its inset, and the dock rests on the inset as on the web
    final floating = Theme.of(context).platform == TargetPlatform.android ? safeBottom + DockMetrics.inset : math.max(DockMetrics.inset, safeBottom);
    final dockBottom = stuck ? 0.0 : floating;
    final tabsHeight = stuck ? 0.0 : metrics.tabs;
    final rowHeight = hasRow ? metrics.row : 0.0;
    // How much of the page's bottom the dock covers now: the whole of it, its row alone on the bottom
    // edge while the tabs are tucked away, or nothing but the phone's own inset once it has gone
    final dockHeight = gone
        ? safeBottom
        : stuck
            ? rowHeight + safeBottom
            : rowHeight + metrics.tabs + floating;
    // The page's room at its end: the whole dock's, whatever the tuck, so tucking never changes a page's
    // length (the menu's categories follow the dock itself, through DockCover)
    final dockRoom = rowHeight + metrics.tabs + floating;
    final c = context.theme.colors;

    final dock = AnimatedContainer(
      // A sheet grows out of it (core/ui/ninja_sheet.dart)
      key: dockSlabKey,
      duration: tuckSettle,
      curve: Curves.easeOut,
      margin: EdgeInsets.symmetric(horizontal: stuck ? 0 : DockMetrics.inset),
      padding: EdgeInsets.only(bottom: stuck ? safeBottom : 0),
      decoration: BoxDecoration(
        color: c.slab,
        borderRadius: stuck ? const BorderRadius.vertical(top: Radius.circular(Ninja.cardRadius)) : BorderRadius.circular(Ninja.cardRadius),
        boxShadow: Ninja.slabShadow,
      ),
      child: SlabInk(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedSize(
              duration: tuckSettle,
              curve: Curves.easeOut,
              child: trayRow
                  ? Stack(
                      children: [
                        TrayRow(motion: _tray, height: metrics.row),
                        DockHandle(motion: _tray),
                      ],
                    )
                  : billRow
                      ? Stack(children: [DockBill(height: metrics.row), const DockHandle()])
                      : const SizedBox(width: double.infinity),
            ),
            AnimatedContainer(
              duration: tuckSettle,
              curve: Curves.easeOut,
              height: tabsHeight,
              decoration: BoxDecoration(
                border: hasRow ? Border(top: BorderSide(color: c.slabInk.withValues(alpha: 0.10))) : null,
              ),
              child: ClipRect(
                child: OverflowBox(
                  alignment: Alignment.topCenter,
                  minHeight: metrics.tabs,
                  maxHeight: metrics.tabs,
                  child: DockTabs(
                    tabs: tabs,
                    active: active,
                    height: metrics.tabs,
                    pillHeight: metrics.pill,
                    onTap: (i) => context.go(tabs[i].route),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );

    // The order sheet: rising out of the dock, clipped at the row's top so it seems to come from inside it
    // The row's top: on the bottom edge (stuck), the dock stands on the phone's inset under the row
    final sheetBottom = dockBottom + (stuck ? safeBottom : 0) + tabsHeight + metrics.row - DockMetrics.tuck;
    // As tall as the order needs, up to nearly the whole screen: the dock under it and a strip of the menu
    // over it. It was held to two thirds of the screen (544 at most), so five or six items scrolled inside
    // a sheet with room to spare above it
    final sheetClipHeight = math.max(240.0, media.size.height - sheetBottom - media.viewPadding.top - 72);

    return Scaffold(
      resizeToAvoidBottomInset: false,
      // Filling the screen whatever is in it: the layers that are shut stand in as nothing
      body: ItemLayer(
        navigator: _items,
        child: ItemLink(
          onMenu: onMenu,
          child: Stack(
            fit: StackFit.expand,
            children: [
              // The page, with room at its end for the dock over it, and its bar going up as it scrolls down
              Positioned.fill(
                child: TuckOnScroll(
                  enabled: !_tray.expanded,
                  child: TopBarOnScroll(
                    enabled: !_tray.expanded,
                    child: SafeArea(
                      bottom: false,
                      child: Column(
                        children: [
                          const TopBarSlot(),
                          Expanded(
                            child: MediaQuery(
                              data: media.copyWith(padding: media.padding.copyWith(top: 0, bottom: dockRoom)),
                              child: DockCover(
                                height: dockHeight,
                                child: Center(
                                  child: ConstrainedBox(
                                    constraints: const BoxConstraints(maxWidth: Ninja.maxWidth),
                                    child: widget.child,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),

              // An item open: over the page and its bar, clear of the dock, which stays over it with the tray in reach
              Positioned.fill(
                child: MediaQuery(
                  data: media.copyWith(padding: media.padding.copyWith(bottom: dockHeight)),
                  child: ItemNavigator(navigatorKey: _items),
                ),
              ),

              // The page dimmed behind the open order; a tap on it closes the order
              if (trayRow)
                AnimatedBuilder(
                  animation: _tray,
                  builder: (context, _) {
                    final open = _tray.value;
                    if (open <= 0.001) return const SizedBox.shrink();
                    return Positioned.fill(
                      child: GestureDetector(
                        onTap: () => _tray.setExpanded(false, reduced: reduced),
                        child: ColoredBox(color: Ninja.trayScrim.withValues(alpha: Ninja.trayScrim.a * open)),
                      ),
                    );
                  },
                ),

              if (trayRow)
                AnimatedBuilder(
                  animation: _tray,
                  builder: (context, sheet) {
                    if (!_tray.sheetShown) return const SizedBox.shrink();
                    final h = _tray.sheetHeight > 0 ? _tray.sheetHeight : sheetClipHeight;
                    // Rising with the dock's row as the tabs come back
                    return AnimatedPositioned(
                      duration: tuckSettle,
                      curve: Curves.easeOut,
                      left: DockMetrics.inset,
                      right: DockMetrics.inset,
                      bottom: sheetBottom,
                      height: sheetClipHeight,
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: Ninja.maxWidth - 2 * DockMetrics.inset),
                          child: ClipRRect(
                            borderRadius: const BorderRadius.vertical(top: Radius.circular(Ninja.sheetRadius)),
                            child: Align(
                              alignment: Alignment.bottomCenter,
                              child: Transform.translate(offset: Offset(0, (1 - _tray.value) * h), child: sheet),
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                  child: MeasureHeight(
                    onHeight: (h) => _tray.sheetHeight = h,
                    child: Container(
                      decoration: BoxDecoration(
                        color: c.slab,
                        borderRadius: const BorderRadius.vertical(top: Radius.circular(Ninja.sheetRadius)),
                      ),
                      padding: const EdgeInsets.only(bottom: DockMetrics.tuck),
                      child: SlabInk(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            // The open order's top edge: pulled down or tapped, it closes
                            GestureDetector(
                              behavior: HitTestBehavior.opaque,
                              onTap: () => _tray.setExpanded(false, reduced: reduced),
                              onVerticalDragStart: (_) => _tray.dragStart(),
                              onVerticalDragUpdate: (d) => _tray.dragUpdate(d.delta.dy),
                              onVerticalDragEnd: (d) => _tray.dragEnd(d.primaryVelocity ?? 0, reduced: reduced),
                              child: SizedBox(
                                height: 32,
                                child: Center(
                                  child: Container(
                                    width: 36,
                                    height: 4,
                                    decoration: BoxDecoration(color: c.slabInk.withValues(alpha: 0.3), borderRadius: BorderRadius.circular(2)),
                                  ),
                                ),
                              ),
                            ),
                            const Flexible(child: TraySheet()),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),

              // The dock
              AnimatedPositioned(
                duration: tuckSettle,
                curve: Curves.easeOut,
                left: 0,
                right: 0,
                bottom: gone ? -(rowHeight + metrics.tabs + DockMetrics.inset + floating) : dockBottom,
                child: Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: Ninja.maxWidth),
                    child: IgnorePointer(ignoring: gone, child: dock),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
