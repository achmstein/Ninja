part of 'pay_sheet.dart';

/// The pay sheet's last stage, drawn from its state: how the payment stands
extension _StatusPart on _PaySheetState {
  // The payment, followed until the provider says how it went
  Widget _statusStage(BuildContext context, PayView view, MoneyFormat money) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final status = _status;
    final started = _started;

    Widget done() => NinjaButton(onPress: () => Navigator.of(context).pop(), child: Text(l10n.done));

    final List<Widget> children;
    if (status == null || status.isPending) {
      children = _timedOut
          ? [
              Icon(LucideIcons.hourglass, size: 48, color: colors.mutedForeground),
              const SizedBox(height: 12),
              PayCentered(l10n.payStillConfirming, strong: true),
              const SizedBox(height: 4),
              PayCentered(l10n.payStillConfirmingHint),
              const SizedBox(height: 20),
              NinjaButton(onPress: _checkAgain, child: Text(l10n.payCheckAgain)),
              const SizedBox(height: 8),
              NinjaButton(variant: NinjaButtonVariant.outline, onPress: () => Navigator.of(context).pop(), child: Text(l10n.done)),
            ]
          : [
              const Center(child: SizedBox.square(dimension: 40, child: CircularProgressIndicator())),
              const SizedBox(height: 16),
              PayCentered(l10n.payWaiting, strong: true),
              const SizedBox(height: 4),
              PayCentered(l10n.payWaitingHint),
              if (started != null) ...[
                const SizedBox(height: 20),
                NinjaButton(
                  variant: NinjaButtonVariant.outline,
                  onPress: () => _openCheckout(started),
                  prefix: const Icon(LucideIcons.externalLink),
                  child: Text(l10n.payOpenAgain),
                ),
              ],
            ];
      if (started != null) {
        children.addAll([
          const SizedBox(height: 8),
          NinjaButton(
            key: const ValueKey('pay-cancel'),
            variant: NinjaButtonVariant.ghost,
            onPress: _cancelling.contains(started.key) ? null : _cancelStarted,
            prefix: Icon(LucideIcons.x, color: colors.destructive),
            child: Text(l10n.payCancelPayment, style: TextStyle(color: colors.destructive)),
          ),
        ]);
      }
    } else if (status.isPaid) {
      children = [
        Icon(LucideIcons.circleCheck, size: 56, color: NinjaColors.success),
        const SizedBox(height: 12),
        PayCentered(l10n.payPaidTitle, strong: true),
        const SizedBox(height: 4),
        PayCentered(l10n.payCharged(money(status.charged))),
        if (status.billClosed) ...[
          const SizedBox(height: 4),
          PayCentered(l10n.payBillClosed),
        ],
        const SizedBox(height: 20),
        done(),
      ];
    } else if (status.status == 'Refunded') {
      children = [
        Icon(LucideIcons.circleCheck, size: 48, color: colors.mutedForeground),
        const SizedBox(height: 12),
        PayCentered(l10n.payRefunded, strong: true),
        const SizedBox(height: 20),
        done(),
      ];
    } else {
      final expired = status.status == 'Expired';
      children = [
        Icon(LucideIcons.circleX, size: 56, color: colors.destructive),
        const SizedBox(height: 12),
        PayCentered(expired ? l10n.payExpired : l10n.payFailed, strong: true),
        if (!expired && (status.failureReason ?? '').isNotEmpty) ...[
          const SizedBox(height: 4),
          PayCentered(status.failureReason!),
        ],
        const SizedBox(height: 20),
        NinjaButton(onPress: _tryAgain, child: Text(l10n.payTryAgain)),
        const SizedBox(height: 8),
        NinjaButton(variant: NinjaButtonVariant.outline, onPress: () => Navigator.of(context).pop(), child: Text(l10n.done)),
      ];
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [const SizedBox(height: 24), ...children, const SizedBox(height: 8)],
    );
  }
}
