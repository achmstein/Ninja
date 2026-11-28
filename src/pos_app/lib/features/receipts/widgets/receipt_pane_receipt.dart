part of 'receipt_pane.dart';

/// The receipt as the pane shows it, drawn from the pane's state: the paper and what is read off it
extension _ReceiptPart on _ReceiptPaneState {
  Widget _receipt(BuildContext context, TicketDetail ticket, BorderSide rule) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final isOwner = ref.watch(authServiceProvider.select((s) => s.isOwner));
    final number = ticket.receiptNumber;
    final entries = refundEntries(ticket);
    final holders = refundHolders(ticket);
    final holder = holders.where((h) => h.id == _holderId).firstOrNull ?? holders.firstOrNull;
    final preview = refundPreview(ticket, entries, _picked);
    // Owner-only, like a void: money goes back, so an owner says so. Gone once the whole receipt has been credited
    final canRefund = isOwner && !ticket.isVoided && number != null && ticket.refundedTotal < ticket.total;
    final ready =
        preview > 0 && _reason.text.trim().isNotEmpty && (_tender == PaymentTender.cash || holder != null) && !_pending;

    final takenBy = (ticket.takenBy ?? '').isNotEmpty && ticket.takenAtBranchId != null
        ? l10n.takenByAt(
            ticket.takenBy!, branchNameOf(ref.watch(allBranchesProvider).value, ticket.takenAtBranchId, context))
        : null;
    final meta = [
      number == null ? l10n.ticketNumber(ticket.id) : l10n.receiptNumber(number),
      if (ticket.settledAt != null) _when(context, ticket.settledAt!),
      if ((ticket.settledBy ?? '').isNotEmpty) bidiIsolate(ticket.settledBy!),
      ?takenBy,
    ].join(' · ');

    // As tall as the list's head beside it (8 + 48 + 8) while the name fits one line, so the two rules under them meet
    final head = Container(
      constraints: const BoxConstraints(minHeight: Sizes.header + 1),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(border: Border(bottom: rule)),
      child: Row(
        children: _refunding
            ? [
                Expanded(
                  child: Text(l10n.refundTitle(number ?? 0),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.type.title.copyWith(fontFeatures: tabular)),
                ),
                const SizedBox(width: 12),
                SizedBox.square(
                  dimension: Sizes.control,
                  child: Semantics(
                    label: l10n.cancel,
                    child: FButton.icon(
                      variant: FButtonVariant.ghost,
                      onPress: _pending ? null : _leave,
                      child: const Icon(FIcons.x, size: Sizes.iconNav),
                    ),
                  ),
                ),
              ]
            : [
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Whose it is, whole: a long name wraps, it is never cut
                      Text(billTitleText(widget.title), style: theme.type.title),
                      Text(meta, style: muted.copyWith(fontFeatures: tabular)),
                    ],
                  ),
                ),
              ],
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        head,
        if (!_refunding) _band(context, ticket, rule),
        // Across the whole width the pane is given: a receipt held to a column left the rest of a wide screen empty
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: _refunding
                  ? _refundBody(context, ticket, entries, holders, holder, preview)
                  : _readBody(context, ticket, rule),
            ),
          ),
        ),
        // The foot, as on the order: what can be done, in the same place on every receipt
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(border: Border(top: rule)),
          child: Row(
            children: _refunding
                ? [
                    SizedBox(
                      width: 128,
                      height: Sizes.controlLarge,
                      child: FButton(
                        variant: FButtonVariant.outline,
                        onPress: _pending ? null : _leave,
                        child: Text(l10n.goBack, style: theme.type.button),
                      ),
                    ),
                    const Spacer(),
                    SizedBox(
                      width: 300,
                      height: Sizes.controlLarge,
                      child: FButton(
                        variant: FButtonVariant.destructive,
                        onPress: ready ? () => _submit(ticket, entries, holder) : null,
                        prefix: _pending
                            ? const SizedBox.square(dimension: Sizes.icon, child: CircularProgressIndicator(strokeWidth: 2))
                            : null,
                        child: Expanded(
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(l10n.refundTicket,
                                    maxLines: 1, overflow: TextOverflow.ellipsis, style: theme.type.mainAction),
                              ),
                              Text(money(context, preview), style: theme.type.mainAction.copyWith(fontFeatures: tabular)),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ]
                : [
                    if (!ticket.isVoided)
                      SizedBox(
                        width: 160,
                        height: Sizes.control,
                        child: FButton(
                          variant: FButtonVariant.outline,
                          onPress: _printing ? null : () => _print(ticket),
                          prefix: const Icon(FIcons.printer, size: Sizes.icon),
                          child: Text(l10n.print, style: theme.type.button),
                        ),
                      ),
                    const Spacer(),
                    if (canRefund)
                      SizedBox(
                        width: 160,
                        height: Sizes.control,
                        child: FButton(
                          variant: FButtonVariant.outline,
                          onPress: () => _update(() => _refunding = true),
                          prefix: Icon(FIcons.undo2, size: Sizes.icon, color: theme.colors.destructive),
                          child: Text(l10n.refundTicket, style: theme.type.button.copyWith(color: theme.colors.destructive)),
                        ),
                      ),
                  ],
          ),
        ),
      ],
    );
  }

  /// A quiet name over a part of the receipt
  Widget _label(String text) => Padding(padding: const EdgeInsets.only(top: 16, bottom: 4), child: TypeLabel(text));

  List<Widget> _readBody(BuildContext context, TicketDetail ticket, BorderSide rule) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final divider = Container(height: 1, color: theme.colors.border);
    final back = refundedQtyByLine(ticket);
    final countStyle = theme.type.body.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular);
    // One column for the whole list, as wide as its widest count, with a gap after it
    final countWidth =
        countColumnWidth(context, [for (final line in ticket.lines) '${_qty(line.qty)}×'], countStyle, min: 32) + 8;
    final hasBreakdown = ticket.discount > 0 || ticket.serviceCharge > 0 || ticket.vat > 0;

    Widget sum(String label, String value, {TextStyle? style}) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 2),
          child: Row(
            children: [
              Expanded(child: Text(label, style: style ?? muted)),
              Text(value, style: (style ?? muted).copyWith(fontFeatures: tabular)),
            ],
          ),
        );

    return [
      for (final (index, line) in ticket.lines.indexed) ...[
        if (index > 0) divider,
        Builder(builder: (context) {
          final taken = back[line.id] ?? 0;
          final allBack = taken >= line.qty;
          final details = line.details?.localized(context) ?? '';
          return ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 56),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(
                children: [
                  Opacity(
                    opacity: allBack ? 0.5 : 1,
                    child: SizedBox(
                        width: countWidth,
                        child: Text('${_qty(line.qty)}×', maxLines: 1, softWrap: false, style: countStyle)),
                  ),
                  Expanded(
                    child: Opacity(
                      opacity: allBack ? 0.5 : 1,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(line.description?.localized(context) ?? '',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
                          if (details.isNotEmpty) Text(details, maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
                          if ((line.customerName ?? '').isNotEmpty)
                            Text(bidiIsolate(line.customerName!), maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
                          if (line.discount > 0) Text('${l10n.discount} −${money(context, line.discount)}', style: muted),
                        ],
                      ),
                    ),
                  ),
                  if (taken > 0) ...[
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
                      decoration: BoxDecoration(
                        color: theme.colors.destructive.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text('${l10n.refundedSoFar} ${_qty(taken)}',
                          style: theme.type.caption.copyWith(
                              fontWeight: FontWeight.w600, color: theme.colors.destructive, fontFeatures: tabular)),
                    ),
                  ],
                  const SizedBox(width: 12),
                  Opacity(
                    opacity: allBack ? 0.5 : 1,
                    child: Text(money(context, line.total),
                        style: theme.type.body.copyWith(fontWeight: FontWeight.w500, fontFeatures: tabular)),
                  ),
                ],
              ),
            ),
          );
        }),
      ],
      divider,
      // How the total was made up, only when a discount, service or VAT is in it: the total itself is in the band above
      if (hasBreakdown || (ticket.vat > 0 && ticket.vatIncluded)) const SizedBox(height: 12),
      if (hasBreakdown) ...[
        sum(l10n.subtotal, money(context, ticket.subtotal)),
        if (ticket.discount > 0) sum(l10n.discount, '−${money(context, ticket.discount)}'),
        if (ticket.serviceCharge > 0) sum(l10n.serviceCharge(rateText(ticket.serviceChargeRate)), money(context, ticket.serviceCharge)),
        if (ticket.vat > 0 && !ticket.vatIncluded) sum(l10n.vat(rateText(ticket.vatRate)), money(context, ticket.vat)),
      ],
      if (ticket.vat > 0 && ticket.vatIncluded) sum(l10n.vatIncluded(rateText(ticket.vatRate)), money(context, ticket.vat)),

      // Credit notes: money that went back, each with its reason, behind a red rule
      for (final refund in ticket.refunds)
        Container(
          margin: const EdgeInsets.only(top: 16),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: theme.colors.destructive.withValues(alpha: 0.05),
            border: BorderDirectional(start: BorderSide(color: theme.colors.destructive, width: 3)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                        [l10n.creditNote(refund.number), if (refund.reason.isNotEmpty) bidiIsolate(refund.reason)].join(' · '),
                        style: theme.type.body.copyWith(fontWeight: FontWeight.w500, fontFeatures: tabular)),
                  ),
                  const SizedBox(width: 16),
                  Text('−${money(context, refund.amount)}',
                      style: theme.type.body.copyWith(
                          fontWeight: FontWeight.w600, color: theme.colors.destructive, fontFeatures: tabular)),
                ],
              ),
              Text(
                  [
                    refund.tender == PaymentTender.account ? l10n.account : l10n.cash,
                    if ((refund.customerName ?? '').isNotEmpty) bidiIsolate(refund.customerName!),
                    if (refund.refundedBy.isNotEmpty) bidiIsolate(refund.refundedBy),
                    if (refund.refundedAt != null) _when(context, refund.refundedAt!),
                  ].join(' · '),
                  style: theme.type.caption.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular)),
            ],
          ),
        ),
    ];
  }
}
