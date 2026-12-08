import '../application/phone_sign_in_status.dart';
import '../widgets/phone_sign_in.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import 'package:go_router/go_router.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/brand/brand_mark.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';

/// Login screen with native email/password authentication
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _isLoading = false;
  SocialProvider? _loadingProvider;
  // The phone's steps are at the number: the other ways in show only then
  bool _atNumber = true;
  String? _error;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleSignIn() async {
    final l10n = AppLocalizations.of(context)!;
    final email = _emailController.text.trim();
    final password = _passwordController.text;

    if (email.isEmpty || password.isEmpty) {
      setState(() {
        _error = l10n.enterBothEmailAndPassword;
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final authService = ref.read(authServiceProvider.notifier);
      final success = await authService.signIn(email, password);

      if (!success && mounted) {
        setState(() {
          _error = l10n.invalidCredentials;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = l10n.anErrorOccurred(e.toString());
        });
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _handleSocialSignIn(SocialProvider provider) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() {
      _loadingProvider = provider;
      _error = null;
    });

    try {
      final authService = ref.read(authServiceProvider.notifier);
      final success = await authService.signInWithProvider(provider);

      if (!success && mounted) {
        final why = authService.lastSocialError;
        setState(() {
          _error = why == null ? l10n.socialSignInFailed : '${l10n.socialSignInFailed} ($why)';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = l10n.anErrorOccurred(e.toString());
        });
      }
    } finally {
      if (mounted) {
        setState(() {
          _loadingProvider = null;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final colors = theme.colors;
    final l10n = AppLocalizations.of(context)!;
    // Only the providers the business has on; a brand that does not say keeps both
    final social = ref.watch(brandProvider).socialProviders;
    final google = social == null || social.contains('google');
    final apple = social == null || social.contains('apple');
    // The phone first, while the platform can send its code (the control panel's WhatsApp switch)
    final phone = ref.watch(phoneSignInAvailableProvider).value ?? false;
    final busy = _isLoading || _loadingProvider != null;
    final note = context.localeText(theme.typography.note.copyWith(color: colors.mutedForeground));
    final link = context.localeText(theme.typography.note.copyWith(color: colors.foreground, fontWeight: FontWeight.w700));

    // The business's mark in the middle, its ways in under it, the code from the counter at the foot
    return Scaffold(
      backgroundColor: colors.background,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: Ninja.pagePadding, vertical: 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: BrandWordmark(
                    height: 64,
                    maxWidth: 240,
                    nameStyle: context.localeText(theme.typography.title.copyWith(color: colors.foreground)),
                  ),
                ),
                const SizedBox(height: 40),
                if (_error != null) ...[
                  NinjaAlert(
                    variant: NinjaAlertVariant.destructive,
                    icon: const Icon(LucideIcons.circleAlert),
                    title: AppText(l10n.error),
                    subtitle: AppText(_error!),
                  ),
                  const SizedBox(height: 16),
                ],
                // The phone and its code first, on the screen itself, while the platform can send codes
                // (widgets/phone_sign_in.dart); Google and Apple under an "or", side by side, where the business
                // has them on. No email and password, and no sign-up by email, but as the last way in for a
                // business with none of those
                if (phone) ...[
                  PhoneSteps(centered: true, onAtNumber: (at) => setState(() => _atNumber = at)),
                  if (_atNumber && (google || apple)) ...[
                    const SizedBox(height: 24),
                    Row(
                      children: [
                        Expanded(child: Container(height: 1, color: colors.border)),
                        Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: Text(l10n.signInOr, style: note)),
                        Expanded(child: Container(height: 1, color: colors.border)),
                      ],
                    ),
                    const SizedBox(height: 24),
                  ],
                ],
                if (!phone || _atNumber)
                  Row(
                    children: [
                      if (google)
                        Expanded(
                          child: NinjaButton(
                            variant: NinjaButtonVariant.outline,
                            busy: _loadingProvider == SocialProvider.google,
                            onPress: busy ? null : () => _handleSocialSignIn(SocialProvider.google),
                            prefix: SvgPicture.asset('assets/images/google_g.svg', width: 18, height: 18),
                            // Side by side there is room for the name alone
                            child: AppText(apple ? 'Google' : l10n.signInWithGoogle),
                          ),
                        ),
                      if (google && apple) const SizedBox(width: 12),
                      if (apple)
                        Expanded(
                          child: NinjaButton(
                            // One filled button on the screen: Apple's black only while the phone is not offered
                            variant: phone || google ? NinjaButtonVariant.outline : NinjaButtonVariant.inverse,
                            busy: _loadingProvider == SocialProvider.apple,
                            onPress: busy ? null : () => _handleSocialSignIn(SocialProvider.apple),
                            prefix: const Icon(Icons.apple, size: 20),
                            child: AppText(google ? 'Apple' : l10n.signInWithApple),
                          ),
                        ),
                    ],
                  ),
                if (!google && !apple && !phone) ...[
                  NinjaField.email(
                    controller: _emailController,
                    label: AppText(l10n.email),
                    hint: l10n.enterEmail,
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 16),
                  NinjaField.password(
                    controller: _passwordController,
                    label: AppText(l10n.password),
                    hint: l10n.enterPassword,
                    textInputAction: TextInputAction.done,
                    onSubmit: (_) => _handleSignIn(),
                  ),
                  const SizedBox(height: 24),
                  NinjaButton(lifted: true, busy: _isLoading, onPress: busy ? null : _handleSignIn, child: AppText(l10n.signIn)),
                  const SizedBox(height: 32),
                  Wrap(
                    alignment: WrapAlignment.center,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(l10n.dontHaveAccount, style: note),
                      GestureDetector(
                        onTap: () => context.push('/register'),
                        child: Text(l10n.register, style: link),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
