part of 'bill_tile.dart';

/// A bill as drawn: its rounds, its money and what can be done with it
extension _ViewPart on _BillTileState {
  Widget _screen(BuildContext context) {
    final bill = widget.bill;
    final l10n = AppLocalizations.of(context)!;
    final locale = ref.watch(localeProvider);
    final now = ref.watch(minuteClockProvider).value ?? DateTime.now();
    final money = ref.watch(moneyProvider);
    final stays = ref.watch(myStaysProvider).value ?? const <Stay>[];
    // The stay this bill charges the time of, for its roster
    final stay = bill.sessionId == null ? null : stays.where((s) => s.id == bill.sessionId).firstOrNull;
    final running = runningTime(bill, activeStayOf(ref), now);
    final parts = billParts(bill, running, stay);
    final place = bill.locationName?.localized(context);
    final opened = DateFormat('h:mm a', locale.languageCode).format(bill.openedAt.toLocal());
    final time = bill.lines.where((line) => line.isTime).toList();
    final rounds = _roundsOf(bill.lines.where((line) => (line.isMine || line.isUnassigned) && !line.isTime), widget.ordersById);
    final hasTime = time.isNotEmpty || running != null;
    final open = bill.isOpen;
    final approx = running != null ? '≈ ' : '';

    final card = Builder(
      builder: (context) {
        // On the slab (an open bill) the inks are the slab's
        final theme = context.theme;
        final c = theme.colors;
        final small = context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground));
        // What the till already took for part of the bill, and so what is left of it: somebody
        // paid for what they had at the till and the bill stayed open. Without it, whoever paid
        // saw the same bill as before they did
        final left = parts.total - bill.partPaid < 0 ? 0.0 : parts.total - bill.partPaid;
        final paidSoFar = bill.partPaid > 0
            ? '${l10n.paidAtTill} ${money(bill.partPaid)} · ${l10n.leftToPay} $approx${money(left)}'
            : null;
        final paidStyle = small.copyWith(
          fontWeight: FontWeight.w500,
          color: c.brightness == Brightness.dark ? NinjaColors.success : NinjaColors.successInk,
        );
        // A round's own fill: a touch lighter than the slab, or the page's muted on a light card
        final fill = open ? Color.lerp(c.background, c.foreground, 0.09)! : c.background;
        Widget row(String label, String value, {TextStyle? style}) => Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Expanded(child: Text(label, style: style ?? small)),
                const SizedBox(width: 8),
                Text(value, style: (style ?? small).copyWith(fontFeatures: NinjaTypography.tabular)),
              ],
            );
        Widget shell(List<Widget> children) => Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(Ninja.tileRadius)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: children),
            );
        // One on its way: an outline, its order's lines faint, and where it has got to
        Widget pendingCard(PendingRound round) => Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(Ninja.tileRadius),
                border: Border.all(color: c.foreground.withValues(alpha: 0.3), width: 1.5),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(DateFormat('h:mm a', locale.languageCode).format(round.order.date.toLocal()), style: small.copyWith(fontWeight: FontWeight.w600)),
                      const SizedBox(width: 8),
                      // Where it has got to, at the line's end: a Spacer beside a Flexible split the room in two
                      // and left it in the middle
                      Expanded(
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            Container(width: 6, height: 6, decoration: const BoxDecoration(color: NinjaColors.warningSolid, shape: BoxShape.circle)),
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                round.adding ? l10n.addingToBill : l10n.waitingToBeConfirmed,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: small.copyWith(fontWeight: FontWeight.w700, color: NinjaColors.warningSolid),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Opacity(
                    opacity: 0.6,
                    child: Column(
                      children: [
                        for (final (i, item) in round.order.items.indexed)
                          BillLineRow(
                            line: BillLine(
                              id: -i - 1,
                              source: 'Order',
                              orderId: round.order.id,
                              description: item.productName,
                              details: item.customizationsDescription,
                              qty: item.units.toDouble(),
                              unitPrice: item.unitPrice,
                              discount: 0,
                              total: item.unitPrice * item.units,
                              isMine: true,
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            );
        final cards = <Widget>[
          for (final round in widget.pending) pendingCard(round),
          for (final round in rounds)
            shell([
              if (round.at != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Text(
                    DateFormat('h:mm a', locale.languageCode).format(round.at!.toLocal()),
                    style: small.copyWith(fontWeight: FontWeight.w600),
                  ),
                ),
              Opacity(opacity: round.unnamed ? 0.6 : 1, child: Column(children: [for (final line in round.lines) BillLineRow(line: line)])),
            ]),
          if (hasTime) shell([for (final line in time) BillLineRow(line: line), if (running != null) RunningTimeLine(bill: bill, running: running)]),
        ];
        final edge = BorderRadius.vertical(bottom: Radius.circular(Ninja.tileRadius * 0.7));

        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Where and when, and what the till did with it
            Row(
              children: [
                if (bill.placeId != null && bill.placeKind != null) ...[
                  Icon(bill.placeKind!.icon, size: 16, color: c.mutedForeground),
                  const SizedBox(width: 6),
                ],
                // The place and the time take the room, the badge stands at the end: a Flexible beside a
                // Spacer split that room in two and left the badge in the middle
                Expanded(
                  child: Row(
                    children: [
                      Flexible(
                        child: Text(
                          place == null || place.isEmpty ? l10n.atTheCounter : place,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: small.copyWith(fontWeight: FontWeight.w600),
                        ),
                      ),
                      Text(' · $opened', style: small.copyWith(fontWeight: FontWeight.w600)),
                    ],
                  ),
                ),
                // Nothing is owed until the till confirms a round: a forming bill says nothing of paying
                if (!widget.forming) ...[
                  const SizedBox(width: 8),
                  BillStatusChip(bill: bill),
                ],
              ],
            ),
            const SizedBox(height: 16),
            // The total, large; with somebody else's rounds on it, the customer's own; how many rounds, to open them
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Opacity(
                    opacity: bill.isVoided ? 0.5 : 1,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(parts.shared ? l10n.yourRounds : l10n.total, style: small),
                        RollingNumber(
                          '$approx${money(parts.shared ? parts.ownLines : parts.total)}',
                          value: parts.shared ? parts.ownLines : parts.total,
                          style: context.localeText(theme.typography.display.copyWith(
                            fontWeight: FontWeight.w800,
                            color: c.foreground,
                            decoration: bill.isVoided ? TextDecoration.lineThrough : null,
                          )),
                        ),
                        // Under the bill's own total. A shared bill's headline is the customer's
                        // rounds: there it goes under the bill's total, with the stack open
                        if (paidSoFar != null && !parts.shared) Text(paidSoFar, style: paidStyle),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            if (cards.isNotEmpty) ...[
              const SizedBox(height: 16),
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => _update(() => _fanned = !_fanned),
                child: AnimatedSize(
                  duration: Motion.slow,
                  curve: Motion.enter,
                  alignment: Alignment.topCenter,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // The newest round in full
                      cards.first,
                      // Closed: the rounds behind it show as edges under it, and nothing of what is on them
                      if (!_fanned && cards.length > 1) ...[
                        Container(
                          height: 8,
                          margin: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(color: fill.withValues(alpha: 0.7), borderRadius: edge),
                        ),
                        if (cards.length > 2)
                          Container(
                            height: 6,
                            margin: const EdgeInsets.symmetric(horizontal: 24),
                            decoration: BoxDecoration(color: fill.withValues(alpha: 0.4), borderRadius: edge),
                          ),
                      ],
                      // Open: the rest one under the other
                      if (_fanned)
                        for (final card in cards.skip(1)) Padding(padding: const EdgeInsets.only(top: 8), child: card),
                    ],
                  ),
                ),
              ),
            ],
            // What the till added, and the whole bill's total when others are on it: with the stack open
            AnimatedSize(
              duration: Motion.slow,
              curve: Motion.enter,
              alignment: Alignment.topCenter,
              child: !_fanned
                  ? const SizedBox(width: double.infinity)
                  : Padding(
                      padding: const EdgeInsets.only(top: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (!parts.shared && bill.discount > 0)
                            row('${l10n.discount}${bill.discountRate != null ? ' ${percent(bill.discountRate)}%' : ''}', '−${money(bill.discount)}'),
                          if (!parts.shared && bill.serviceCharge > 0)
                            row(l10n.serviceCharge(percent(bill.serviceChargeRate).toString()), money(bill.serviceCharge)),
                          if (!parts.shared && bill.vat > 0 && !bill.vatIncluded) row(l10n.vat(percent(bill.vatRate).toString()), money(bill.vat)),
                          if (parts.shared) row(l10n.billTotal, '$approx${money(parts.total)}'),
                          if (paidSoFar != null && parts.shared) Text(paidSoFar, style: paidStyle),
                          if (bill.refundedTotal > 0) row(l10n.refunded, '−${money(bill.refundedTotal)}', style: small.copyWith(color: c.destructive)),
                          if (!widget.forming) ...[
                            const SizedBox(height: 8),
                            NinjaButton(
                              variant: NinjaButtonVariant.secondary,
                              size: NinjaButtonSize.sm,
                              prefix: const Icon(LucideIcons.receiptText, size: 16),
                              onPress: () => _update(() => _paper = !_paper),
                              child: BlurSwap(
                                alignment: Alignment.center,
                                child: Text(_paper ? l10n.ninjaHideReceipt : l10n.ninjaOpenBill, key: ValueKey(_paper)),
                              ),
                            ),
                            // The receipt, printed out inside the card under its button rather than a page of its own
                            AnimatedSize(
                              duration: Motion.slow,
                              curve: Motion.enter,
                              alignment: Alignment.topCenter,
                              child: !_paper
                                  ? const SizedBox(width: double.infinity)
                                  // Printed out from under the button, then brought into view
                                  : Reveal(
                                      child: Padding(
                                        padding: const EdgeInsets.fromLTRB(4, 12, 4, 12),
                                        child: DecoratedBox(
                                          decoration: const BoxDecoration(
                                            boxShadow: [BoxShadow(color: Color(0x1F000000), blurRadius: 6, offset: Offset(0, 2))],
                                          ),
                                          child: BillReceipt(ticketId: bill.id, bill: bill),
                                        ),
                                      ),
                                    ),
                            ),
                          ],
                        ],
                      ),
                    ),
            ),
            // The way to open and close it, where it opens: under the orders while they are stacked, under all of it once open
            if (cards.isNotEmpty)
              Pressable(
                onTap: () => _update(() => _fanned = !_fanned),
                scale: 0.97,
                child: SizedBox(
                  height: 40,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(
                          _fanned
                              ? l10n.billHideDetails
                              : rounds.length + widget.pending.length > 1
                              ? '${l10n.ninjaRoundCount(rounds.length + widget.pending.length)} · ${l10n.billShowDetails}'
                              : l10n.billShowDetails,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: small.copyWith(fontWeight: FontWeight.w600),
                        ),
                      ),
                      const SizedBox(width: 4),
                      AnimatedRotation(
                        turns: _fanned ? 0.5 : 0,
                        duration: Motion.base,
                        curve: Motion.enter,
                        child: Icon(LucideIcons.chevronDown, size: 16, color: c.mutedForeground),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        );
      },
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // An open bill is the dock's dark slab; a closed one a light panel
        open ? SlabCard(child: card) : Panel(padding: const EdgeInsets.all(20), child: card),
        // Paying from the phone, where the business takes it: under the slab
        if (open && !widget.forming) PayBillBar(ticketId: bill.id),
        // A paid bill is the thanks: the stars for the rounds on it
        if (bill.isSettled && widget.ordersById != null)
          Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: BillStars(bill: bill, ordersById: widget.ordersById!)),
      ],
    );
  }
}
