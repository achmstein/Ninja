part of 'receipt_pane.dart';

/// The band across the pane's foot, drawn from its state: print, refund and what a refund takes
extension _BandPart on _ReceiptPaneState {
  /// The money, once: what it came to, and how it was paid. One payment says
  /// only its way; several say who and how much each
  Widget _band(BuildContext context, TicketDetail ticket, BorderSide rule) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final payments = ticket.payments;
    final single = payments.length == 1;
    final paid = payments.fold<double>(0, (sum, p) => sum + p.amount);
    final change = paid - ticket.total > 0 ? paid - ticket.total : 0.0;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: theme.colors.muted.withValues(alpha: 0.4),
        border: Border(bottom: rule),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TypeLabel(l10n.total),
                Text(money(context, ticket.total), style: theme.type.figure),
                if (ticket.refundedTotal > 0)
                  Text('${l10n.refundedSoFar} −${money(context, ticket.refundedTotal)}',
                      style: theme.type.detail.copyWith(
                          fontWeight: FontWeight.w600, color: theme.colors.destructive, fontFeatures: tabular)),
              ],
            ),
          ),
          if (payments.isNotEmpty) ...[
            const SizedBox(width: 16),
            ConstrainedBox(
              constraints: const BoxConstraints(minWidth: 256, maxWidth: 360),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  for (final (index, payment) in payments.indexed) ...[
                    if (index > 0) const SizedBox(height: 6),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Flexible(
                          child: Text(single ? l10n.paidTag : bidiIsolate(payment.customerName ?? ''),
                              maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
                        ),
                        const SizedBox(width: 12),
                        if (!single) ...[
                          Text(money(context, payment.amount),
                              style: theme.type.body.copyWith(fontWeight: FontWeight.w600, fontFeatures: tabular)),
                          const SizedBox(width: 12),
                        ],
                        // A cash, card or InstaPay payment can be put right, until money has gone back against the bill
                        if (!ticket.isVoided && ticket.refunds.isEmpty && payment.canChangeTender)
                          SizedBox(
                            height: 44,
                            child: Semantics(
                              label: '${tenderLabel(l10n, payment.tender)}: ${l10n.changeTenderAction}',
                              excludeSemantics: true,
                              child: FButton(
                                variant: FButtonVariant.outline,
                                mainAxisSize: MainAxisSize.min,
                                onPress: () => showChangeTenderDialog(context, ticket, payment),
                                suffix: Icon(FIcons.chevronDown, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                                child: Text(tenderLabel(l10n, payment.tender),
                                    style: theme.type.button.copyWith(fontWeight: FontWeight.w600)),
                              ),
                            ),
                          )
                        else
                          Text(tenderLabel(l10n, payment.tender),
                              style: theme.type.body.copyWith(fontWeight: FontWeight.w600)),
                      ],
                    ),
                    // Who changed it and when is the back office's to read; here, only that it was changed
                    if (payment.tenderChangedFrom != null)
                      Text(l10n.tenderWas(tenderLabel(l10n, payment.tenderChangedFrom!)),
                          style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
                  ],
                  if (change > 0) ...[
                    const SizedBox(height: 6),
                    Text('${l10n.changeDue} ${money(context, change)}', style: muted.copyWith(fontFeatures: tabular)),
                  ],
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
