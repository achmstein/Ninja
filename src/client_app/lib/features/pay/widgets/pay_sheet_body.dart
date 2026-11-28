part of 'pay_sheet.dart';

/// The pay sheet under its title, drawn from its state: loading, a failure, or the stage it is on
extension _BodyPart on _PaySheetState {
  Widget _body(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final view = _view;
    if (view == null) {
      if (_nothingOpen || _loadFailed) {
        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            PayTitle(title: l10n.payTheBill),
            const SizedBox(height: 32),
            Icon(_nothingOpen ? LucideIcons.receipt : LucideIcons.circleAlert, size: 48, color: colors.mutedForeground),
            const SizedBox(height: 12),
            AppText(
              _nothingOpen ? l10n.payNothingOpen : l10n.payFailedToLoad,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 16, color: colors.foreground),
            ),
            if (_loadFailed) ...[
              const SizedBox(height: 12),
              Center(
                child: NinjaButton(
                  variant: NinjaButtonVariant.outline,
                  mainAxisSize: MainAxisSize.min,
                  onPress: () {
                    _update(() => _loadFailed = false);
                    _load();
                  },
                  child: Text(l10n.retry),
                ),
              ),
            ],
            const SizedBox(height: 32),
          ],
        );
      }
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 64),
        child: Center(child: CircularProgressIndicator()),
      );
    }
    final money = MoneyFormat(view.options.currency, ref.watch(localeProvider));
    return switch (_stage) {
      _Stage.bill => _billStage(context, view, money),
      _Stage.pay => _payStage(context, view, money),
      _Stage.status => _statusStage(context, view, money),
    };
  }
}
