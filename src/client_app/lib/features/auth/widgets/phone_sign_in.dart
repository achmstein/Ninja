import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../application/code_wait.dart';
import 'code_boxes.dart';

/// The steps for a customer already signed in (by Google or Apple) whose number no code has shown is
/// theirs, on a sheet: [phone] filled in, to send or change, then its code. Resolves true once the number
/// is theirs; a number with an account of its own opens that account (src/keycloak-phone, prove).
Future<bool> showPhoneProve(BuildContext context, {String? phone}) async =>
    await showNinjaSheet<bool>(
      context: context,
      builder: (context) => PhoneSteps(
        proving: true,
        phone: phone,
        onDone: () => Navigator.of(context, rootNavigator: true).pop(true),
      ),
    ) ??
    false;

enum _Step { phone, code, name }

/// The account by phone (client_web's phone-steps.tsx): the number, the code
/// that went to it in six boxes, and only for a number that is new the name
/// the business will call its owner by. It sits on the sign-in screen itself,
/// or on a sheet to prove a number. The business's sign-in does all of it
/// (src/keycloak-phone, by the token endpoint): the code is its own and so
/// are the tokens.
class PhoneSteps extends ConsumerStatefulWidget {
  const PhoneSteps({super.key, this.proving = false, this.phone, this.onDone, this.onAtNumber, this.centered = false});

  /// Signed in already: the number is proved on the account rather than signed in to
  final bool proving;
  final String? phone;

  /// Signed in, or the number proved
  final VoidCallback? onDone;

  /// Whether the number is what is asked now: the other ways in are shown only then
  final ValueChanged<bool>? onAtNumber;
  final bool centered;

  @override
  ConsumerState<PhoneSteps> createState() => _PhoneStepsState();
}

class _PhoneStepsState extends ConsumerState<PhoneSteps> {
  static const _digits = 6;

  late final _phone = TextEditingController(text: widget.phone ?? '');
  final _code = TextEditingController();
  final _first = TextEditingController();
  final _last = TextEditingController();
  _Step _step = _Step.phone;
  bool _busy = false;
  String? _error;
  int _shakes = 0;
  DateTime? _sentAt;
  Timer? _tick;

  @override
  void dispose() {
    _tick?.cancel();
    _phone.dispose();
    _code.dispose();
    _first.dispose();
    _last.dispose();
    super.dispose();
  }

  String get _number => ref.read(brandProvider).locale.normalizePhone(_phone.text);

  int get _wait => resendWaitLeft(_sentAt, DateTime.now());

  /// The wait before another code counts down by the second, and stops at none
  void _count() {
    _tick?.cancel();
    _tick = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted || _wait == 0) timer.cancel();
      if (mounted) setState(() {});
    });
  }

  void _go(_Step step) {
    if (_step == step) return;
    _step = step;
    widget.onAtNumber?.call(step == _Step.phone);
  }

  String? _say(AppLocalizations l10n, PhoneAnswer answer) => switch (answer) {
        PhoneAnswer.signedIn || PhoneAnswer.codeSent || PhoneAnswer.nameNeeded => null,
        PhoneAnswer.unavailable => l10n.phoneSignInUnavailable,
        PhoneAnswer.invalid => l10n.phoneSignInInvalid,
        PhoneAnswer.tooSoon => l10n.phoneSignInTooSoon,
        PhoneAnswer.tooMany => l10n.phoneSignInTooMany,
        PhoneAnswer.codeWrong => l10n.phoneSignInCodeWrong,
        PhoneAnswer.codeGone => l10n.phoneSignInCodeGone,
        PhoneAnswer.taken => l10n.phoneSignInTaken,
        PhoneAnswer.failed => l10n.phoneSignInFailed,
      };

  Future<void> _ask(Future<PhoneAnswer> Function(AuthService auth) request) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() {
      _busy = true;
      _error = null;
    });
    final answer = await request(ref.read(authServiceProvider.notifier));
    if (!mounted) return;
    if (answer == PhoneAnswer.signedIn) {
      widget.onDone?.call();
      // On the sign-in screen nothing closes: the app leaves it once it sees the account
      if (mounted) setState(() => _busy = false);
      return;
    }
    setState(() {
      _busy = false;
      _error = _say(l10n, answer);
      if (answer == PhoneAnswer.codeSent) {
        _sentAt = DateTime.now();
        _code.clear();
        _go(_Step.code);
      }
      if (answer == PhoneAnswer.nameNeeded) _go(_Step.name);
      // A code that is no longer good is typed again once another is sent
      if (answer == PhoneAnswer.codeWrong || answer == PhoneAnswer.codeGone || answer == PhoneAnswer.taken) _code.clear();
      if (answer == PhoneAnswer.codeWrong) _shakes++;
    });
    if (answer == PhoneAnswer.codeSent) _count();
  }

  void _sendCode() {
    if (_busy) return;
    if (!ref.read(brandProvider).locale.isValidPhone(_phone.text)) {
      setState(() => _error = AppLocalizations.of(context)!.phoneSignInInvalid);
      return;
    }
    _ask(_send);
  }

  Future<PhoneAnswer> _send(AuthService auth) => widget.proving ? auth.provePhone(_number) : auth.requestPhoneCode(_number);

  void _checkCode() {
    if (_code.text.length < _digits || _busy) return;
    final code = _code.text;
    _ask((auth) => widget.proving ? auth.provePhone(_number, code: code) : auth.signInWithPhone(_number, code));
  }

  void _finish() {
    if (_busy) return;
    if (_first.text.trim().isEmpty || _last.text.trim().isEmpty) {
      setState(() => _error = AppLocalizations.of(context)!.phoneSignInNameMissing);
      return;
    }
    _ask((auth) => auth.signInWithPhone(_number, _code.text, firstName: _first.text.trim(), lastName: _last.text.trim()));
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final colors = theme.colors;
    final l10n = AppLocalizations.of(context)!;
    final align = widget.centered ? TextAlign.center : TextAlign.start;
    final note = context.localeText(theme.typography.note.copyWith(color: colors.mutedForeground));
    final link = context.localeText(theme.typography.note.copyWith(color: colors.foreground, fontWeight: FontWeight.w700));
    final wait = _wait;

    final (String title, String hint) = switch (_step) {
      _Step.phone => widget.proving ? (l10n.phoneProveTitle, l10n.phoneProveHint) : (l10n.phoneSignInTitle, l10n.phoneSignInHint),
      _Step.code => (l10n.phoneSignInCodeTitle, '${l10n.phoneSignInCodeHint} \u2066$_number\u2069'),
      _Step.name => (l10n.phoneSignInNameTitle, l10n.phoneSignInNameHint),
    };

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          title,
          textAlign: align,
          style: context.localeText(theme.typography.headline.copyWith(fontWeight: FontWeight.w800, color: colors.foreground)),
        ),
        const SizedBox(height: 4),
        Text(hint, textAlign: align, style: note),
        const SizedBox(height: 16),
        ...switch (_step) {
          _Step.phone => [
              NinjaField(
                controller: _phone,
                hint: ref.watch(brandProvider).locale.phonePlaceholder,
                autofocus: widget.proving && widget.phone == null,
                keyboardType: TextInputType.phone,
                autofillHints: const [AutofillHints.telephoneNumber],
                textInputAction: TextInputAction.done,
                onSubmit: (_) => _sendCode(),
              ),
              if (_error != null) _Error(_error!, align),
              const SizedBox(height: 16),
              NinjaButton(lifted: true, busy: _busy, onPress: _busy ? null : _sendCode, child: AppText(l10n.phoneSignInSend)),
            ],
          _Step.code => [
              // The code goes in by itself once it is all typed; the phone's own suggestion fills it
              CodeBoxes(
                controller: _code,
                digits: _digits,
                shakes: _shakes,
                enabled: !_busy,
                label: l10n.phoneSignInCodeTitle,
                onChange: (_) => _checkCode(),
              ),
              if (_error != null) _Error(_error!, TextAlign.center),
              const SizedBox(height: 16),
              if (_busy)
                const Center(child: SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2)))
              else
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => setState(() {
                        _go(_Step.phone);
                        _error = null;
                        _code.clear();
                      }),
                      child: Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(l10n.phoneSignInChange, style: link)),
                    ),
                    GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: wait > 0 ? null : () => _ask(_send),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Text(
                          wait > 0 ? l10n.phoneSignInResendIn(wait) : l10n.phoneSignInResend,
                          style: wait > 0 ? note : link,
                        ),
                      ),
                    ),
                  ],
                ),
            ],
          _Step.name => [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: NinjaField(
                      controller: _first,
                      hint: l10n.firstName,
                      autofocus: true,
                      textCapitalization: TextCapitalization.words,
                      autofillHints: const [AutofillHints.givenName],
                      textInputAction: TextInputAction.next,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: NinjaField(
                      controller: _last,
                      hint: l10n.lastName,
                      textCapitalization: TextCapitalization.words,
                      autofillHints: const [AutofillHints.familyName],
                      textInputAction: TextInputAction.done,
                      onSubmit: (_) => _finish(),
                    ),
                  ),
                ],
              ),
              if (_error != null) _Error(_error!, align),
              const SizedBox(height: 16),
              NinjaButton(lifted: true, busy: _busy, onPress: _busy ? null : _finish, child: AppText(l10n.phoneSignInContinue)),
            ],
        },
      ],
    );
  }
}

/// What went wrong, under what it is about
class _Error extends StatelessWidget {
  const _Error(this.text, this.align);

  final String text;
  final TextAlign align;

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Text(
        text,
        textAlign: align,
        style: context.localeText(theme.typography.note.copyWith(color: theme.colors.destructive)),
      ),
    );
  }
}
