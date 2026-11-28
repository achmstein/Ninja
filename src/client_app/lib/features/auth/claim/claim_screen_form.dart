part of 'claim_screen.dart';

/// The claim screen's form and its failure, drawn from its state
extension _FormPart on _ClaimScreenState {
  List<Widget> _failed(AppLocalizations l10n, ClaimFailure failure) => [
        EmptyState(
          icon: LucideIcons.link2Off,
          title: _linkMessage(l10n, failure),
          action: failure == ClaimFailure.used
              ? NinjaButton(mainAxisSize: MainAxisSize.min, onPress: () => context.go('/login'), child: AppText(l10n.signIn))
              : NinjaButton(
                  variant: NinjaButtonVariant.outline,
                  mainAxisSize: MainAxisSize.min,
                  onPress: _startOver,
                  child: AppText(l10n.claimTryAnother),
                ),
        ),
      ];

  List<Widget> _form(AppLocalizations l10n, ClaimPreview preview) {
    final theme = context.theme;
    // Only the providers the business has on; a brand that does not say keeps both
    final social = ref.watch(brandProvider).socialProviders;
    final google = social == null || social.contains('google');
    final apple = social == null || social.contains('apple');
    final busy = _loading || _loadingProvider != null;
    final mutedNote = context.localeText(theme.typography.note.copyWith(color: theme.colors.mutedForeground));
    return [
      // Whose account it is: the business's mark, the name and phone the counter took
      SlabCard(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 28),
        child: Builder(
          builder: (context) {
            final ink = context.theme.colors.foreground;
            final note = context.localeText(theme.typography.note.copyWith(color: ink.withValues(alpha: 0.6)));
            return Column(
              children: [
                const BrandMark(size: 64),
                const SizedBox(height: 12),
                BrandHeading(preview.name, style: theme.typography.headline.copyWith(color: ink)),
                if (preview.phoneNumber != null) Text(ref.watch(brandProvider).locale.showPhone(preview.phoneNumber), textDirection: TextDirection.ltr, style: note),
                const SizedBox(height: 12),
                Text(google || apple ? l10n.claimIntroChoose(_businessName) : l10n.claimIntro(_businessName), textAlign: TextAlign.center, style: note),
              ],
            );
          },
        ),
      ),
      Panel(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (google || apple) ...[
              // One under the other: the panel is narrower than the sign-in page's row of two
              if (google)
                NinjaButton(
                  variant: NinjaButtonVariant.outline,
                  busy: _loadingProvider == SocialProvider.google,
                  onPress: busy ? null : () => _claimWith(SocialProvider.google),
                  prefix: SvgPicture.asset('assets/images/google_g.svg', width: 18, height: 18),
                  child: AppText(l10n.google),
                ),
              if (google && apple) const SizedBox(height: 10),
              if (apple)
                NinjaButton(
                  variant: NinjaButtonVariant.inverse,
                  busy: _loadingProvider == SocialProvider.apple,
                  onPress: busy ? null : () => _claimWith(SocialProvider.apple),
                  prefix: const Icon(Icons.apple, size: 20),
                  child: AppText(l10n.apple),
                ),
              if (_socialError != null)
                Padding(
                  padding: const EdgeInsets.only(top: 12),
                  child: Text(
                    _socialError!,
                    textAlign: TextAlign.center,
                    style: context.localeText(theme.typography.note.copyWith(color: theme.colors.destructive)),
                  ),
                ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(child: Divider(color: theme.colors.border, height: 1)),
                  Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: Text(l10n.claimOrEmail, style: mutedNote)),
                  Expanded(child: Divider(color: theme.colors.border, height: 1)),
                ],
              ),
              const SizedBox(height: 20),
            ],
            NinjaField.email(
              controller: _emailController,
              label: AppText(l10n.email),
              hint: l10n.enterEmail,
              textInputAction: TextInputAction.next,
            ),
            if (_emailError != null) _fieldError(_emailError!),
            const SizedBox(height: 16),
            NinjaField.password(
              controller: _passwordController,
              label: AppText(l10n.password),
              hint: l10n.createPassword,
              textInputAction: TextInputAction.next,
            ),
            const SizedBox(height: 16),
            NinjaField.password(
              controller: _confirmController,
              label: AppText(l10n.confirmPassword),
              hint: l10n.confirmYourPassword,
              textInputAction: TextInputAction.done,
              onSubmit: (_) => _submit(),
            ),
            if (_formError != null)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(
                  _formError!,
                  textAlign: TextAlign.center,
                  style: context.localeText(theme.typography.note.copyWith(color: theme.colors.destructive)),
                ),
              ),
            const SizedBox(height: 20),
            NinjaButton(
              lifted: true,
              onPress: busy ? null : _submit,
              child: _loading
                  ? SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: theme.colors.primaryForeground))
                  : AppText(l10n.claimSubmit),
            ),
          ],
        ),
      ),
    ];
  }
}
