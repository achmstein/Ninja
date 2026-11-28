part of 'sale_pad_screen.dart';

/// The running order, what it comes to, and how it is drawn beside the pad or in its sheet on a phone, from the pad's state
extension _OrderPart on _SalePadScreenState {
  /// Everything the running sale comes to: whose it is, where it goes and
  /// what that adds. Watched through [ref], the pad's own or the order
  /// sheet's: the sheet is another route and has to hear of a change itself.
  _Order _watchOrder(WidgetRef ref, BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final sale = ref.watch(saleProvider);
    // Until the cart points at this destination, show it empty
    final synced = sale.target == widget.ticketId;
    final lines = synced ? sale.lines : const <SaleLine>[];
    final customer = synced ? sale.customer : null;
    // The open bill, when there is one: its lines, what is on its way, its room's stay
    final ticketId = widget.ticketId;
    final ticket = ticketId == null ? null : ref.watch(ticketProvider(ticketId)).value;
    final open = ticket != null && ticket.isOpen && !ticket.isVoided;
    final sessionId = open ? ticket.sessionId : null;
    final stay = sessionId == null ? null : ref.watch(stayProvider(sessionId)).value;
    final sends = open ? sendsOf(ref.watch(sendingProvider)) : const <Sending>[];
    final landed = ticketId == null ? const <int>{} : ref.watch(landedOrdersProvider);
    // Charged here and still on their way: part of the total
    final onTheirWay = sends.where((s) => s.status != SendStatus.failed).fold<double>(0, (sum, s) => sum + s.total);
    // A walk-in sale can go out with a rider instead, where the business and
    // the branch deliver; a round on an open bill never does
    final features = ref.watch(featuresProvider);
    final terms = !onBill && features.delivery ? ref.watch(tillDeliveryTermsProvider).value : null;
    // The Delivery button wherever the business delivers, never hidden while the
    // branch's terms are read: the form says when the branch doesn't deliver
    final canDeliver = !onBill && features.delivery;
    final charge = synced ? deliveryChargeOf(sale, watch: true, via: ref) : DeliveryCharge.none;
    final delivery = charge == DeliveryCharge.ready ? sale.delivery : null;
    // The fee of the branch that delivers it: this one, or the one it is sent to
    // A named area prices the delivery as Ordering will: the one picked by name, else the one the
    // pin falls in (with no area picked, the order is still charged that area's fee). Asked by
    // name, an answer for no area means the owner took it off: back to the branch's own fee
    final where = saleDeliveryWhere(delivery);
    final areaTerms = where == null ? null : ref.watch(tillSaleTermsProvider(where)).value;
    final saleZoneId = where?.zoneId;
    final zoneGone = saleZoneId != null && areaTerms != null && areaTerms.delivers && areaTerms.zoneId != saleZoneId;
    // Until the branch answers: the area's fee as it was when picked, or the branch's own for a pin
    final answered = areaTerms != null && areaTerms.delivers && !zoneGone;
    final deliveryFee = delivery == null
        ? 0.0
        : saleZoneId != null
            ? delivery.feeWith(terms!.fee, zoneFee: answered ? areaTerms.fee : null)
            : delivery.feeWith(answered ? areaTerms.fee : terms!.fee);
    final deliveryMinutes = where == null || zoneGone
        ? null
        : answered
            ? areaTerms.etaMinutes
            : delivery?.zone?.etaMinutes;
    // The call centre says which branch this order is for, and whether it is delivered or collected
    final callCentreBranch = ref.watch(callCentreModeProvider) ? ref.watch(branchProvider).selectedBranch?.name.localized(context) : null;
    final people = billPeople(stay?.roster ?? const [], ticket?.lines ?? const [], named);
    return (
      sale: sale,
      synced: synced,
      lines: lines,
      customer: customer,
      ticket: ticket,
      sends: sends,
      landed: landed,
      stay: stay,
      // The names over the order: the room's people, whoever earlier
      // rounds were for, and anyone named since this bill was opened here
      people: people,
      forWho: forWhoAmong(people),
      charge: charge,
      canDeliver: canDeliver,
      delivery: delivery,
      deliveryFee: deliveryFee,
      deliveryMinutes: deliveryMinutes,
      // The whole bill with what is on its way and what is new, or the new sale with its delivery
      total: ticket != null ? totalWith(ticket, onTheirWay + saleTotal(lines)) : saleTotal(lines) + deliveryFee,
      title: onBill
          ? (ticket == null ? '' : billTitle(context, ticket))
          : callCentreBranch == null
              ? l10n.currentSale
              : sale.delivery != null
                  ? l10n.callCentreOrderAt(callCentreBranch)
                  : l10n.callCentrePickupAtBranch(callCentreBranch),
      goneZoneId: zoneGone ? saleZoneId : null,
    );
  }

  /// The running sale, drawn from [order]: the column beside the menu, or
  /// with [onClose] the body of the phone's sheet
  Widget _orderPanel(BuildContext context, WidgetRef ref, _Order order, {VoidCallback? onClose}) {
    final l10n = AppLocalizations.of(context)!;
    final sale = order.sale;
    final lines = order.lines;
    final ticket = order.ticket;
    final delivery = order.delivery;
    final deliveryBlocked = deliveryBlocksCharge(order.charge);
    final stay = order.stay;
    final runningStay = stay != null && stay.isRunning ? stay : null;
    final confirming = order.sends.any((s) => s.status != SendStatus.failed);
    // One button at the order's foot. A new sale: charge it or send the
    // delivery. On a bill: send what is new, or with nothing new take the
    // money (never against a bill the server has not got all of)
    final OrderPrimary primary = !onBill
        ? (
            label: delivery != null ? l10n.deliverySend : l10n.chargeAction,
            amount: order.total,
            onPress: lines.isEmpty || placing || deliveryBlocked ? null : charge,
            busy: false,
          )
        : lines.isNotEmpty
            ? (label: l10n.sendNewItems(saleCount(lines)), amount: saleTotal(lines), onPress: sendNew, busy: false)
            : (
                label: confirming ? l10n.confirming : l10n.settleAction,
                amount: null,
                // A room with nothing rung up still has its time to pay for, by whoever leaves it
                onPress: ticket == null || (ticket.lines.isEmpty && runningStay == null) || order.sends.isNotEmpty
                    ? null
                    : pay,
                busy: confirming,
              );
    // The note being typed with the keyboard up: the column gives it the
    // room. Put away with the system's back, the keyboard leaves the focus
    // behind, so the keyboard itself is what is asked
    // (the window's own insets: the shell's Scaffold hides them from its body)
    final typingNote = _noteFocus.hasFocus && View.of(context).viewInsets.bottom > 0;
    // The bill whose sent lines are being picked, while they are
    final picking = picked != null && ticket != null && ticket.isOpen && !ticket.isVoided ? ticket : null;
    return SaleOrderPanel(
      title: order.title,
      lines: lines,
      bill: widget.ticketId == null
          ? null
          : (
              ticketId: widget.ticketId!,
              ticket: ticket,
              sends: order.sends,
              landed: order.landed,
              runningStay: runningStay,
              // The rest a bill can do, while it is open
              menu: ticket != null && ticket.isOpen && !ticket.isVoided
                  ? BillMenu(
                      ticket: ticket,
                      runningStay: runningStay,
                      sending: order.sends.isNotEmpty,
                      onSelectLines: startPicking,
                    )
                  : null,
            ),
      // A bill's people, or a new sale's one customer: tapped they are let go of, another takes their place
      people: onBill
          ? (all: order.people, forWho: order.forWho, onForWho: pickWho, onHold: holdPerson, onAdd: addPerson)
          : (
              all: [?order.customer],
              forWho: order.customer,
              onForWho: ref.read(saleProvider.notifier).setCustomer,
              onHold: holdPerson,
              onAdd: _chooseCustomer,
            ),
      // A bill clears only what is new on it; a new sale, everything said about it
      onClear: lines.isEmpty && (onBill || (order.customer == null && sale.note.isEmpty && sale.delivery == null))
          ? null
          : () {
              ref.read(saleProvider.notifier).clear();
              noteField.clear();
            },
      onClose: onClose,
      typingNote: typingNote,
      // Counter or delivery, wherever the business delivers: never hidden
      // while the branch's terms are read. Back to the counter drops the delivery
      orderType: order.canDeliver
          ? (
              delivering: order.synced && sale.delivery != null,
              onDelivery: openDeliveryForm,
              onCounter: () => ref.read(saleProvider.notifier).setDelivery(null),
            )
          : null,
      // A delivery the terms do not confirm: said, with the way out of it
      deliveryDetail: deliveryBlocked
          ? DeliveryBlockedNote(
              charge: order.charge,
              onRetry: () => ref.invalidate(tillDeliveryTermsProvider),
              onRemove: () => ref.read(saleProvider.notifier).setDelivery(null),
            )
          : order.canDeliver && delivery != null
              ? DeliverySummary(
                  delivery: delivery,
                  sendToName: delivery.sendTo == null
                      ? null
                      : branchNameOf(ref.watch(allBranchesProvider).value, delivery.sendTo!.branchId, context),
                  onEdit: openDeliveryForm,
                  onRemove: () => ref.read(saleProvider.notifier).setDelivery(null),
                )
              : null,
      rowKeys: _rowKeys,
      rungUp: _rungUp,
      onSetQuantity: (key, quantity) => ref.read(saleProvider.notifier).setQuantity(key, quantity),
      suggestions: tillSuggestions(_lastAdded, ref.watch(catalogItemsProvider).value ?? const <CatalogItem>[], lines),
      onSuggestion: (item) => _tapItem(item, suggested: true),
      deliveryFee: delivery == null ? null : (fee: order.deliveryFee, minutes: order.deliveryMinutes),
      note: noteField,
      noteFocus: _noteFocus,
      total: order.total,
      primary: primary,
      // Sent lines being picked: boxes to tick, and at the foot what is done with them
      selection: picking == null ? null : (chosen: pickedOn(picking), onToggle: togglePicked),
      footer: picking == null ? null : pickingFoot(context, picking),
    );
  }

  Widget _orderSheetBody(BuildContext context, WidgetRef ref) {
    // The pad under it gone, or the screen turned wide enough for the
    // column beside the menu: nothing to draw while the sheet is taken away
    if (!mounted || !context.isNarrow) return const SizedBox.shrink();
    final theme = context.theme;
    final media = MediaQuery.of(context);
    final view = View.of(context);
    // A strip of the menu stays in sight above it, clear of the status bar
    final clear = math.max(40.0, view.viewPadding.top / view.devicePixelRatio + 8);
    return Container(
      width: double.infinity,
      height: media.size.height - clear,
      // The charge button rides above the keyboard, or the system's bar
      padding: EdgeInsets.only(bottom: math.max(media.viewInsets.bottom, media.padding.bottom)),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: theme.colors.background,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(Sizes.radiusCard)),
      ),
      child: _orderPanel(
        context,
        ref,
        _watchOrder(ref, context),
        onClose: () => Navigator.of(context, rootNavigator: true).pop(),
      ),
    );
  }
}
