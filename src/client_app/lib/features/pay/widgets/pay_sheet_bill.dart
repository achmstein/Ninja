part of 'pay_sheet.dart';

/// The pay sheet's first stage, drawn from its state: the bill, what is paid, the shares under way
extension _BillPart on _PaySheetState {
  // The bill as the table has paid it so far, and the two ways in
  Widget _billStage(BuildContext context, PayView view, MoneyFormat money) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final place = view.locationName?.localized(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PayTitle(title: l10n.payTheBill, subtitle: place == null || place.isEmpty ? null : place),
        const SizedBox(height: 12),
        for (final line in view.lines) PayBillLineRow(line: line, money: money),
        const SizedBox(height: 8),
        Divider(height: 1, color: colors.border),
        const SizedBox(height: 8),
        PayAmountRow(label: l10n.total, value: money(view.total), strong: true),
        if (view.paid > 0) PayAmountRow(label: l10n.payPaidSoFar, value: money(view.paid), color: NinjaColors.success),
        PayAmountRow(label: l10n.payRemaining, value: money(view.remaining), strong: true),
        if (view.shares.isNotEmpty) ...[
          const SizedBox(height: 16),
          AppText(l10n.payShares,
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: colors.mutedForeground)),
          const SizedBox(height: 4),
          for (final share in view.shares) _shareRow(view, share, money),
        ],
        const SizedBox(height: 16),
        if (!view.canPay)
          PayWhyNot(why: view.why)
        else ...[
          NinjaButton(
            onPress: () => _update(() => _openPay(SplitKind.full)),
            prefix: const Icon(LucideIcons.creditCard),
            child: Text(l10n.payFully),
          ),
          if (_splitModes(view.options).isNotEmpty) ...[
            const SizedBox(height: 8),
            NinjaButton(
              variant: NinjaButtonVariant.outline,
              onPress: () => _update(() => _openPay(_splitModes(view.options).first)),
              prefix: const Icon(LucideIcons.split),
              child: Text(l10n.paySplitBill),
            ),
          ],
        ],
      ],
    );
  }

  Widget _shareRow(PayView view, PayShare share, MoneyFormat money) {
    if (!share.isMyPending) return PayShareRow(share: share, money: money);
    final key = share.key!;
    final busy = _cancelling.contains(key);
    final url = view.options.simulated ? simulatedCheckoutUrl(ref.watch(customerUrlProvider), key) : null;
    return PayShareRow(
      share: share,
      money: money,
      onCancel: busy ? null : () => _cancelShare(key),
      onContinue: url == null || busy ? null : () => _continueShare(share, url),
      showContinue: url != null,
    );
  }
}
