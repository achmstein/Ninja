part of 'pay_order_sheet.dart';

/// The pay-ahead sheet as drawn: the choice, the checkout, and the order paid
extension _ViewPart on _PayOrderSheetState {
  Widget _body(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final business = ref.watch(brandNameProvider);
    final order = _order;
    Widget done() => NinjaButton(variant: NinjaButtonVariant.outline, onPress: () => Navigator.of(context).pop(), child: Text(l10n.done));

    if (order == null) {
      return _Column([
        if (_notFound) ...[
          Icon(LucideIcons.circleAlert, size: 48, color: colors.mutedForeground),
          const SizedBox(height: 12),
          _Centered(l10n.payAheadNotFound, strong: true),
          const SizedBox(height: 20),
          done(),
        ] else ...[
          const Center(child: SizedBox.square(dimension: 40, child: CircularProgressIndicator())),
          const SizedBox(height: 16),
          _Centered(l10n.payAheadGettingReady, strong: true),
        ],
      ]);
    }

    final money = MoneyFormat(order.currency, ref.watch(localeProvider));
    final status = _status;

    // A checkout open, or just back from it
    if (_started != null) {
      if (status == null || status.isPending) {
        return _Column([
          if (_timedOut) ...[
            Icon(LucideIcons.clock, size: 48, color: colors.mutedForeground),
            const SizedBox(height: 12),
            _Centered(l10n.payStillConfirming, strong: true),
            const SizedBox(height: 20),
            NinjaButton(
              onPress: () {
                _update(() => _timedOut = false);
                _giveUpAt = DateTime.now().add(_statusPatience);
                _pollStatus();
                _scheduleStatus();
              },
              child: Text(l10n.payCheckAgain),
            ),
          ] else ...[
            const Center(child: SizedBox.square(dimension: 40, child: CircularProgressIndicator())),
            const SizedBox(height: 16),
            _Centered(l10n.payWaiting, strong: true),
            const SizedBox(height: 4),
            _Centered(l10n.payWaitingHint),
            const SizedBox(height: 20),
            NinjaButton(
              variant: NinjaButtonVariant.outline,
              onPress: () => _openCheckout(_started!),
              prefix: const Icon(LucideIcons.externalLink),
              child: Text(l10n.payOpenAgain),
            ),
          ],
        ]);
      }
      if (status.isSecured) return _paid(context, money(status.charged), held: status.isHeld, business: business);
      final refunded = status.status == 'Refunded' || status.status == 'Voided';
      return _Column([
        Icon(LucideIcons.circleX, size: 56, color: colors.destructive),
        const SizedBox(height: 12),
        _Centered(status.status == 'Expired' ? l10n.payExpired : refunded ? l10n.payRefunded : l10n.payFailed, strong: true),
        if ((status.failureReason ?? '').isNotEmpty) ...[
          const SizedBox(height: 4),
          _Centered(status.failureReason!),
        ],
        const SizedBox(height: 20),
        if (!refunded) ...[
          NinjaButton(onPress: _tryAgain, child: Text(l10n.payTryAgain)),
          const SizedBox(height: 8),
        ],
        done(),
      ]);
    }

    if (order.isPaid) return _paid(context, money(order.charged), held: false, business: business);

    if (!order.isDue) {
      return _Column([
        Icon(LucideIcons.circleX, size: 48, color: colors.mutedForeground),
        const SizedBox(height: 12),
        _Centered(l10n.payAheadOrderCancelled, strong: true),
        const SizedBox(height: 4),
        _Centered(l10n.payAheadNothingCharged),
        const SizedBox(height: 20),
        done(),
      ]);
    }

    // On its way to the checkout: nothing to press
    if (_starting) {
      return _Column([
        const Center(child: SizedBox.square(dimension: 40, child: CircularProgressIndicator())),
        const SizedBox(height: 16),
        _Centered(l10n.payAheadToCheckout, strong: true),
      ]);
    }

    final left = order.dueBy.difference(DateTime.now());
    final outOfTime = left.inSeconds <= 0;
    final clock = '${left.inMinutes.clamp(0, 99).toString().padLeft(2, '0')}:${(left.inSeconds % 60).clamp(0, 59).toString().padLeft(2, '0')}';
    return _Column([
      AppText(l10n.payAheadTitle, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: colors.foreground)),
      const SizedBox(height: 4),
      AppText(
        outOfTime ? l10n.payAheadOutOfTime : l10n.payAheadWithin(clock, business),
        style: TextStyle(fontSize: 14, color: outOfTime ? colors.destructive : colors.mutedForeground),
      ),
      const SizedBox(height: 20),
      Center(
        child: AppText(money(order.charged), style: TextStyle(fontSize: 34, fontWeight: FontWeight.w800, color: colors.foreground)),
      ),
      if (order.fee > 0) ...[
        const SizedBox(height: 4),
        _Centered('${l10n.payAheadFee} · ${money(order.fee)}'),
      ],
      if (order.holdsCards) ...[
        const SizedBox(height: 12),
        _Centered(l10n.payAheadHeld(business)),
      ],
      const SizedBox(height: 24),
      NinjaButton(
        onPress: outOfTime ? null : _startPaying,
        prefix: const Icon(LucideIcons.creditCard),
        child: Text(l10n.payAheadPay(money(order.charged))),
      ),
      const SizedBox(height: 8),
      NinjaButton(
        variant: NinjaButtonVariant.ghost,
        onPress: _cancelling ? null : _cancelOrder,
        prefix: Icon(LucideIcons.x, color: colors.destructive),
        child: Text(l10n.payAheadCancel, style: TextStyle(color: colors.destructive)),
      ),
    ], centered: false);
  }

  /// Paid (or the card held): the order is with the business now
  Widget _paid(BuildContext context, String charged, {required bool held, required String business}) {
    final l10n = AppLocalizations.of(context)!;
    return _Column([
      Icon(LucideIcons.circleCheck, size: 56, color: NinjaColors.success),
      const SizedBox(height: 12),
      _Centered(l10n.payPaidTitle, strong: true),
      const SizedBox(height: 4),
      _Centered(held ? l10n.payAheadHeldNote(business) : l10n.payAheadPaidNote(business)),
      const SizedBox(height: 4),
      _Centered(l10n.payCharged(charged)),
      const SizedBox(height: 20),
      NinjaButton(onPress: () => Navigator.of(context).pop(), child: Text(l10n.payAheadFollow)),
    ]);
  }
}
