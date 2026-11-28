part of 'sale_pad_screen.dart';

/// The sale pad as drawn: the menu, the search and the order
extension _ViewPart on _SalePadScreenState {
  Widget _screen(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final order = _watchOrder(ref, context);
    // Whose the items are brings their usuals: a new sale's customer, or the name picked on a bill
    final customer = onBill ? order.forWho : order.customer;
    if (onBill) {
      // What the settle asks about: orders from the app still waiting, and
      // what guests paid, or are paying, from their phones
      ref.watch(pendingOrdersProvider);
      ref.watch(onlinePaymentsProvider(widget.ticketId!));
      // A payment that just landed may have settled the bill by itself
      ref.listen(onlinePaymentsProvider(widget.ticketId!), (previous, next) {
        final before = previous?.value?.where((p) => p.isPaid).length ?? 0;
        final after = next.value?.where((p) => p.isPaid).length ?? 0;
        if (after != before) ref.invalidate(ticketProvider(widget.ticketId!));
      });
    }
    final categories = ref.watch(catalogCategoriesProvider).value ?? const <CatalogCategory>[];
    final itemsAsync = ref.watch(catalogItemsProvider);
    // Keep the branch's money rules warm: an offline charge prices with them
    ref.watch(pricingProvider);

    // Their usuals open by default while they are attached; a different
    // customer (or none) starts the chips over
    ref.listen(saleProvider.select((s) => s.customer?.id), (_, _) => _update(() => _activeCategory = null));
    final usuals = _usualItems(customer?.id, itemsAsync.value ?? const <CatalogItem>[]);
    final wide = MediaQuery.sizeOf(context).width >= 1280;
    // A phone has no room for the sale beside the menu: it is a sheet there,
    // opened from a bar under the menu
    final narrow = context.isNarrow;
    final goneZoneId = order.goneZoneId;
    if (goneZoneId != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final current = ref.read(saleProvider).delivery;
        if (current?.zoneId != goneZoneId) return;
        ref.read(saleProvider.notifier).setDelivery(current!.withoutZone());
        showPosToast(context, PosToastType.warning, l10n.deliveryAreaGone);
      });
    }
    // Turned or unfolded wide enough for the column: the sale is beside the
    // menu again, and the sheet has nothing left to show
    if (!narrow && _orderSheetOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) closeOrderSheet();
      });
    }

    return Stack(
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: ItemPad(
                categories: categories,
                items: itemsAsync,
                usuals: usuals,
                activeCategory: _activeCategory,
                onPickCategory: _pickCategory,
                // The owner's choice in admin: photo tiles, or text tiles for a long menu
                compact: ref.watch(compactTillItemsProvider),
                search: _search,
                searchOpen: _searchOpen,
                onToggleSearch: _toggleSearch,
                onTapItem: _tapItem,
                foot: narrow
                    ? ViewOrderBar(count: saleCount(order.lines), total: order.total, onPress: openOrderSheet)
                    : null,
              ),
            ),
            // The order beside the menu; a phone's is the sheet
            if (!narrow)
              Container(
                width: wide ? 380 : 340,
                // The rule on the side that meets the pad, whichever way the page runs
                decoration: BoxDecoration(border: BorderDirectional(start: BorderSide(color: theme.colors.border))),
                child: _orderPanel(context, ref, order),
              ),
          ],
        ),
        // Blocking wait for a delivery or a call-centre order, which has no
        // bill on this till to show itself on: nothing else may be touched
        // until the server has it
        if (placing)
          Positioned.fill(
            child: ColoredBox(
              color: theme.colors.background.withValues(alpha: 0.85),
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const SizedBox.square(dimension: 40, child: CircularProgressIndicator(strokeWidth: 3)),
                    const SizedBox(height: 12),
                    Text(l10n.sendingToKitchen, style: theme.type.heading),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
