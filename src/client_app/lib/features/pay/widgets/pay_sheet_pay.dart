part of 'pay_sheet.dart';

/// The pay sheet's paying stage, drawn from its state: the whole, an equal part, items or an amount
extension _PayPart on _PaySheetState {
  // The share, the fee on it, and the button that opens the checkout
  Widget _payStage(BuildContext context, PayView view, MoneyFormat money) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final options = view.options;
    final modes = _splitModes(options);
    final share = _share(view);
    final summary = paySummary(share, options);
    final tooMuch = _customTooMuch(view);
    final canConfirm = view.canPay && share > 0 && !tooMuch && !_starting;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PayTitle(
          title: _mode == SplitKind.full ? l10n.payFully : l10n.paySplitBill,
          subtitle: '${l10n.payRemaining}: ${money(view.remaining)}',
          onBack: _cameFromBill ? _back : null,
        ),
        const SizedBox(height: 12),
        if (_mode != SplitKind.full && modes.length > 1) ...[
          AppText(l10n.payHowToSplit, style: TextStyle(fontSize: 13, color: colors.mutedForeground)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final mode in modes)
                NinjaButton(
                  key: ValueKey('mode-${mode.name}'),
                  variant: mode == _mode ? NinjaButtonVariant.primary : NinjaButtonVariant.outline,
                  mainAxisSize: MainAxisSize.min,
                  onPress: () => _update(() => _chooseMode(mode)),
                  child: Text(_modeLabel(l10n, mode)),
                ),
            ],
          ),
          const SizedBox(height: 16),
        ] else if (_mode != SplitKind.full) ...[
          AppText(_modeLabel(l10n, _mode), style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: colors.foreground)),
          const SizedBox(height: 12),
        ],
        if (_mode == SplitKind.items) _itemsBody(context, view, money),
        if (_mode == SplitKind.equal) _equalBody(context),
        if (_mode == SplitKind.custom) _customBody(context, view, money, tooMuch),
        if (_mode != SplitKind.full) const SizedBox(height: 16),
        Divider(height: 1, color: colors.border),
        const SizedBox(height: 8),
        PayAmountRow(label: l10n.payYourShare, value: money(summary.share)),
        if (options.guestPaysFee && summary.fee > 0) PayAmountRow(label: l10n.payOnlineFee, value: money(summary.fee)),
        const SizedBox(height: 8),
        PayAmountRow(label: l10n.payYouPay, value: money(summary.total), strong: true, big: true),
        const SizedBox(height: 4),
        AppText(
          l10n.paySecureNote,
          style: TextStyle(fontSize: 12, color: colors.mutedForeground),
        ),
        if (!view.canPay) ...[
          const SizedBox(height: 12),
          PayWhyNot(why: view.why),
        ],
        if (_startError != null) ...[
          const SizedBox(height: 12),
          AppText(_startError!, style: TextStyle(fontSize: 14, color: colors.destructive)),
        ],
        const SizedBox(height: 16),
        NinjaButton(
          key: const ValueKey('pay-confirm'),
          onPress: canConfirm ? () => _start(view) : null,
          prefix: _starting
              ? SizedBox.square(
                  dimension: 16,
                  child: CircularProgressIndicator(strokeWidth: 2, color: colors.primaryForeground),
                )
              : const Icon(LucideIcons.creditCard),
          child: Text(l10n.payConfirm(money(summary.total))),
        ),
      ],
    );
  }

  String _modeLabel(AppLocalizations l10n, SplitKind mode) => switch (mode) {
        SplitKind.full => l10n.payFully,
        SplitKind.items => l10n.payForYourItems,
        SplitKind.equal => l10n.payDivideEqually,
        SplitKind.custom => l10n.payCustomAmount,
      };

  Widget _itemsBody(BuildContext context, PayView view, MoneyFormat money) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AppText(l10n.payPickItems, style: TextStyle(fontSize: 13, color: colors.mutedForeground)),
        const SizedBox(height: 4),
        for (final line in view.lines)
          PayItemCheck(
            key: ValueKey('item-${line.id}'),
            line: line,
            money: money,
            checked: _picked.contains(line.id),
            onToggle: line.claimed
                ? null
                : () => _update(() {
                      if (!_picked.remove(line.id)) _picked.add(line.id);
                    }),
          ),
      ],
    );
  }

  Widget _equalBody(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PayStepper(
          key: const ValueKey('equal-of'),
          label: l10n.paySplitBetween,
          value: l10n.payPeople(_of),
          onMinus: _of > 2
              ? () => _update(() {
                    _of--;
                    if (_parts > _of) _parts = _of;
                  })
              : null,
          onPlus: _of < maxParts ? () => _update(() => _of++) : null,
        ),
        const SizedBox(height: 8),
        PayStepper(
          key: const ValueKey('equal-parts'),
          label: l10n.payYouPayFor,
          value: l10n.payPeople(_parts),
          onMinus: _parts > 1 ? () => _update(() => _parts--) : null,
          onPlus: _parts < _of ? () => _update(() => _parts++) : null,
        ),
      ],
    );
  }

  Widget _customBody(BuildContext context, PayView view, MoneyFormat money, bool tooMuch) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        NinjaField(
          key: const ValueKey('custom-amount'),
          controller: _amount,
          label: Text(l10n.payAmountHint),
          hint: money(view.remaining),
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
        ),
        const SizedBox(height: 6),
        AppText(
          tooMuch ? l10n.payMoreThanLeft(money(view.remaining)) : l10n.payUpTo(money(view.remaining)),
          style: TextStyle(fontSize: 13, color: tooMuch ? colors.destructive : colors.mutedForeground),
        ),
      ],
    );
  }
}
