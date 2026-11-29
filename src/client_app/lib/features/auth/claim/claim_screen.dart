import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import '../../../core/ui/ui.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/theme/theme_provider.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../../core/auth/auth_service.dart';
import '../../../core/brand/brand_mark.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../places/screens/qr_scan_screen.dart';
import '../models/claim.dart';
import '../application/claim_commands.dart';

part 'claim_screen_form.dart';

part 'claim_screen_view.dart';

/// A customer the business added at the counter (a name and a phone, nothing
/// to sign in with) takes the account over: the link the till shared opens
/// here, or they bring the code in from the sign-in page by scanning the
/// till's QR or pasting the link. They choose Google or Apple (where the
/// business has them on) or give an email and a password; the account, its
/// points and its orders are the same, now theirs.
class ClaimScreen extends ConsumerStatefulWidget {
  /// From the link, when it opened the app; null from the sign-in page
  final String? token;

  const ClaimScreen({super.key, this.token});

  @override
  ConsumerState<ClaimScreen> createState() => _ClaimScreenState();
}

class _ClaimScreenState extends ConsumerState<ClaimScreen> {
  final _codeController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();

  String? _token;
  ClaimPreview? _preview;
  bool _loading = false;

  /// The link itself is no good: the whole page says so
  ClaimFailure? _linkFailure;

  /// Something about what they typed: said by the field or above the button
  String? _emailError;
  String? _formError;
  String? _codeError;

  /// Google or Apple, while the claim with it is under way, and what went wrong with it
  SocialProvider? _loadingProvider;
  String? _socialError;

  @override
  void initState() {
    super.initState();
    final token = claimTokenFrom(widget.token);
    if (token != null) {
      _token = token;
      WidgetsBinding.instance.addPostFrameCallback((_) => _loadPreview());
    } else if (widget.token != null) {
      _linkFailure = ClaimFailure.invalid;
    }
  }

  @override
  void dispose() {
    _codeController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _loadPreview() async {
    final token = _token;
    if (token == null) return;
    setState(() {
      _loading = true;
      _linkFailure = null;
    });
    try {
      final preview = await ref.read(claimCommandsProvider).preview(token);
      if (mounted) setState(() => _preview = preview);
    } on ClaimException catch (e) {
      if (mounted) setState(() => _linkFailure = e.failure);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _useCode(String? input) {
    final l10n = AppLocalizations.of(context)!;
    final token = claimTokenFrom(input);
    if (token == null) {
      setState(() => _codeError = l10n.claimInvalid);
      return;
    }
    setState(() {
      _codeError = null;
      _token = token;
    });
    _loadPreview();
  }

  Future<void> _scan() async {
    final scanned = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const ClaimScanScreen()),
    );
    if (scanned != null && mounted) _useCode(scanned);
  }

  void _startOver() {
    setState(() {
      _token = null;
      _preview = null;
      _linkFailure = null;
      _formError = null;
      _emailError = null;
      _socialError = null;
      _codeController.clear();
    });
  }

  Future<void> _submit() async {
    final l10n = AppLocalizations.of(context)!;
    final email = _emailController.text.trim();
    final password = _passwordController.text;

    setState(() {
      _emailError = null;
      _formError = null;
    });
    if (email.isEmpty || password.isEmpty) {
      setState(() => _formError = l10n.fillAllFields);
      return;
    }
    if (!_looksLikeEmail(email)) {
      setState(() => _emailError = l10n.claimBadEmail);
      return;
    }
    if (password.length < 8) {
      setState(() => _formError = l10n.claimPasswordTooShort);
      return;
    }
    if (password != _confirmController.text) {
      setState(() => _formError = l10n.passwordsDontMatch);
      return;
    }

    setState(() => _loading = true);
    try {
      final signInEmail = await ref.read(claimCommandsProvider).claim(_token!, email, password);
      if (!mounted) return;
      showIsland(
        context: context,
        title: Text(l10n.claimDone),
        icon: Icon(LucideIcons.check, color: context.theme.colors.primary),
      );
      // Signed straight in with what they just chose; if that fails the
      // account is still theirs, and the sign-in page is one step away
      final signedIn = await ref.read(authServiceProvider.notifier).signIn(signInEmail, password);
      if (!mounted) return;
      context.go(signedIn ? '/menu' : '/login');
    } on ClaimException catch (e) {
      if (!mounted) return;
      setState(() {
        switch (e.failure) {
          case ClaimFailure.invalid:
          case ClaimFailure.expired:
          case ClaimFailure.used:
            _linkFailure = e.failure;
          case ClaimFailure.emailTaken:
          case ClaimFailure.accountExists:
            _emailError = l10n.claimEmailTaken;
          case ClaimFailure.badEmail:
            _emailError = l10n.claimBadEmail;
          case ClaimFailure.badPassword:
            _formError = l10n.claimPasswordTooShort;
          case ClaimFailure.tooManyAttempts:
            _formError = l10n.claimTooMany;
          case ClaimFailure.network:
            _formError = l10n.claimFailed;
        }
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  /// Google or Apple instead of an email and a password. The sign-in makes an account of its
  /// own; the claim folds it into the counter account, and the same sign-in, traded again,
  /// then opens that one: the provider is asked once.
  Future<void> _claimWith(SocialProvider provider) async {
    final l10n = AppLocalizations.of(context)!;
    final auth = ref.read(authServiceProvider.notifier);
    setState(() {
      _loadingProvider = provider;
      _emailError = null;
      _formError = null;
      _socialError = null;
    });
    try {
      final signIn = await auth.startSocialSignIn(provider);
      if (!mounted) return;
      if (signIn == null) {
        final why = auth.lastSocialError;
        setState(() {
          _socialError = auth.lastSocialAccountExists
              ? l10n.claimSocialTaken
              : (why == null ? l10n.socialSignInFailed : '${l10n.socialSignInFailed} ($why)');
        });
        return;
      }
      await ref.read(claimCommandsProvider).claimWithSocial(_token!, signIn.accessToken);
      if (!mounted) return;
      showIsland(
        context: context,
        title: Text(l10n.claimDone),
        icon: Icon(LucideIcons.check, color: context.theme.colors.primary),
      );
      // If this fails the account is still theirs: the sign-in page's Google or Apple opens it
      final signedIn = await auth.keepSocialSignIn(signIn);
      if (!mounted) return;
      context.go(signedIn ? '/menu' : '/login');
    } on ClaimException catch (e) {
      if (!mounted) return;
      setState(() {
        switch (e.failure) {
          case ClaimFailure.invalid:
          case ClaimFailure.expired:
          case ClaimFailure.used:
            _linkFailure = e.failure;
          case ClaimFailure.accountExists:
          case ClaimFailure.emailTaken:
            _socialError = l10n.claimSocialTaken;
          case ClaimFailure.tooManyAttempts:
            _socialError = l10n.claimTooMany;
          case ClaimFailure.badEmail:
          case ClaimFailure.badPassword:
          case ClaimFailure.network:
            _socialError = l10n.claimFailed;
        }
      });
    } finally {
      if (mounted) setState(() => _loadingProvider = null);
    }
  }

  static bool _looksLikeEmail(String email) => RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email);

  /// The business the customer is signing up with, in the app's language: the words name it
  String get _businessName => ref.watch(brandProvider).displayName(Localizations.localeOf(context));

  String _linkMessage(AppLocalizations l10n, ClaimFailure failure) => switch (failure) {
        ClaimFailure.expired => l10n.claimExpired(_businessName),
        ClaimFailure.used => l10n.claimUsed,
        ClaimFailure.tooManyAttempts => l10n.claimTooMany,
        ClaimFailure.network => l10n.claimFailed,
        _ => l10n.claimInvalid,
      };

  /// A claim is the web's page (client_web's routes/claim.tsx): whose
  /// account it is on the slab, then the email and password on a panel
  @override
  Widget build(BuildContext context) => _screen(context);

}

/// The till's QR, read with the camera; hands back whatever it says and
/// lets the claim screen decide whether that is a claim link
class ClaimScanScreen extends StatefulWidget {
  const ClaimScanScreen({super.key});

  @override
  State<ClaimScanScreen> createState() => _ClaimScanScreenState();
}

class _ClaimScanScreenState extends State<ClaimScanScreen> {
  final MobileScannerController _controller = MobileScannerController();
  bool _done = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    final value = capture.barcodes.firstOrNull?.rawValue;
    if (_done || value == null || claimTokenFrom(value) == null) return;
    _done = true;
    Navigator.of(context).pop(value);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: AppText(
          l10n.claimScan,
          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
        ),
        centerTitle: true,
      ),
      body: Stack(
        children: [
          MobileScanner(controller: _controller, onDetect: _onDetect),
          ScanOverlay(hint: l10n.claimPointCamera),
        ],
      ),
    );
  }
}
