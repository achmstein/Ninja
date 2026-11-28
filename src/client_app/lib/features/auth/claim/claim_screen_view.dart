part of 'claim_screen.dart';

/// The claim screen as drawn: the steps of claiming an account the counter made
extension _ViewPart on _ClaimScreenState {
  Widget _screen(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final name = _businessName;
    final theme = context.theme;
    final c = theme.colors;

    final List<Widget> blocks;
    if (_linkFailure != null) {
      blocks = _failed(l10n, _linkFailure!);
    } else if (_token == null) {
      blocks = [_entry(l10n)];
    } else if (_preview == null) {
      blocks = [
        Container(height: 176, decoration: BoxDecoration(color: c.muted, borderRadius: BorderRadius.circular(Ninja.cardRadius))),
        Container(height: 256, decoration: BoxDecoration(color: c.muted, borderRadius: BorderRadius.circular(Ninja.panelRadius))),
      ];
    } else {
      blocks = _form(l10n, _preview!);
    }

    return NinjaPage(
      title: _token == null && _linkFailure == null ? l10n.haveBusinessCode(name) : l10n.claimTitle(name),
      back: true,
      backTo: '/login',
      gap: 16,
      children: [
        ...blocks,
        Wrap(
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(l10n.alreadyHaveAccount, style: context.localeText(theme.typography.note.copyWith(color: c.mutedForeground))),
            const SizedBox(width: 4),
            GestureDetector(
              onTap: () => context.go('/login'),
              child: Text(l10n.signIn, style: context.localeText(theme.typography.note.copyWith(color: c.foreground, fontWeight: FontWeight.w700))),
            ),
          ],
        ),
      ],
    );
  }

  Widget _entry(AppLocalizations l10n) {
    final theme = context.theme;
    return Panel(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            l10n.claimScanOrPaste(_businessName),
            style: context.localeText(theme.typography.note.copyWith(color: theme.colors.mutedForeground)),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 16),
          NinjaButton(onPress: _scan, prefix: const Icon(LucideIcons.scanLine), child: AppText(l10n.claimScan)),
          const SizedBox(height: 16),
          NinjaField(
            controller: _codeController,
            label: AppText(l10n.claimPasteLabel),
            hint: l10n.claimPasteHint(_businessName),
            textInputAction: TextInputAction.go,
            onSubmit: _useCode,
          ),
          if (_codeError != null) _fieldError(_codeError!),
          const SizedBox(height: 16),
          NinjaButton(
            variant: NinjaButtonVariant.secondary,
            onPress: () => _useCode(_codeController.text),
            child: AppText(l10n.claimContinue),
          ),
        ],
      ),
    );
  }

  Widget _fieldError(String message) => Padding(
        padding: const EdgeInsets.only(top: 6),
        child: AppText(
          message,
          style: TextStyle(color: context.theme.colors.destructive, fontSize: 13),
        ),
      );
}
