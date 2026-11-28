import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../orders/data/order_repository.dart';
import '../models/pay_view.dart';
import '../pay_ahead.dart';
import '../data/pay_repository.dart';

part 'pay_order_sheet_view.dart';

/// Opens the order's pay sheet: an order paid ahead online while it waits for
/// its payment (a delivery or an order to collect). [start]: just placed, so
/// straight on to the provider's checkout once Sales has it priced.
Future<void> showPayOrderSheet(BuildContext context, int orderId, {bool start = false}) {
  return showNinjaSheet<void>(
    context: context,
    builder: (context) => PayOrderSheet(orderId: orderId, start: start),
  );
}

/// Sales hears of a new order a moment after it is placed: asked again this often, for this long
const _readyPoll = Duration(milliseconds: 1500);
const _readyPatience = Duration(seconds: 30);

/// How often a payment in the provider's checkout is asked after, and for how long once back
const _statusPoll = Duration(seconds: 2);
const _statusPatience = Duration(minutes: 2);

/// The customer's side of paying an order ahead (client_web's /pay/order/{id}
/// and /pay/{key}): what it comes to and how long is left, Pay and the way to
/// cancel it; then the provider's checkout, followed here until the provider
/// says how it went (the server's callback decides, never the phone). Paid, the
/// order is with the business and the dock follows it; let go, nothing was
/// charged.
class PayOrderSheet extends ConsumerStatefulWidget {
  final int orderId;
  final bool start;

  /// Opens the provider's checkout; the default is an in-app browser tab
  final Future<bool> Function(Uri url)? openCheckout;

  const PayOrderSheet({super.key, required this.orderId, this.start = false, this.openCheckout});

  @override
  ConsumerState<PayOrderSheet> createState() => _PayOrderSheetState();
}

class _PayOrderSheetState extends ConsumerState<PayOrderSheet> with WidgetsBindingObserver {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  OrderToPay? _order;
  bool _notFound = false;
  DateTime? _readyBy;
  Timer? _readyTimer;

  bool _autoStarted = false;
  bool _starting = false;
  bool _cancelling = false;
  StartedPayment? _started;
  PaymentStatus? _status;
  Timer? _statusTimer;
  DateTime? _giveUpAt;
  bool _timedOut = false;

  /// The countdown while it waits for its payment
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _readyBy = DateTime.now().add(_readyPatience);
    _load();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _readyTimer?.cancel();
    _statusTimer?.cancel();
    _tick?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Back from the provider's page: ask at once, and wait a while longer
    if (state == AppLifecycleState.resumed && _started != null && (_status?.isPending ?? true)) {
      _giveUpAt = DateTime.now().add(_statusPatience);
      if (_timedOut) setState(() => _timedOut = false);
      _pollStatus();
      _scheduleStatus();
    }
  }

  Future<void> _load() async {
    _readyTimer?.cancel();
    try {
      final order = await ref.read(payAheadRepositoryProvider).orderToPay(widget.orderId);
      if (!mounted) return;
      if (order == null) {
        // Not priced yet: asked again until it is, or until it is clearly not coming
        if (DateTime.now().isAfter(_readyBy!)) {
          setState(() => _notFound = true);
        } else {
          _readyTimer = Timer(_readyPoll, _load);
        }
        return;
      }
      setState(() => _order = order);
      _tickWhile(order.isDue);
      if (widget.start && order.isDue && !_autoStarted) {
        _autoStarted = true;
        unawaited(_startPaying());
      }
    } catch (_) {
      if (!mounted) return;
      if (DateTime.now().isAfter(_readyBy!)) {
        setState(() => _notFound = true);
      } else {
        _readyTimer = Timer(_readyPoll, _load);
      }
    }
  }

  void _tickWhile(bool on) {
    _tick?.cancel();
    if (on) _tick = Timer.periodic(const Duration(seconds: 1), (_) => mounted ? setState(() {}) : null);
  }

  Future<void> _startPaying() async {
    final l10n = AppLocalizations.of(context)!;
    final auth = ref.read(authServiceProvider);
    setState(() => _starting = true);
    try {
      final started = await ref.read(payAheadRepositoryProvider).startOrder(
            widget.orderId,
            // A guest's name and phone, as given at checkout; a signed-in customer is known from the token
            payerName: auth.isAuthenticated ? null : auth.name,
            payerPhone: auth.isAuthenticated ? null : auth.phoneNumber,
          );
      if (!mounted) return;
      setState(() {
        _started = started;
        _status = null;
        _timedOut = false;
        _giveUpAt = DateTime.now().add(_statusPatience);
      });
      _scheduleStatus();
      await _openCheckout(started);
    } on PayException catch (e) {
      if (mounted) showIsland(context: context, title: Text(e.message));
      unawaited(_load());
    } catch (_) {
      if (mounted) showIsland(context: context, title: Text(l10n.payAheadStartFailed));
      unawaited(_load());
    } finally {
      if (mounted) setState(() => _starting = false);
    }
  }

  Future<void> _openCheckout(StartedPayment started) async {
    final l10n = AppLocalizations.of(context)!;
    final url = Uri.parse(started.checkoutUrl);
    var opened = false;
    try {
      final open = widget.openCheckout;
      if (open != null) {
        opened = await open(url);
      } else {
        opened = await launchUrl(url, mode: LaunchMode.inAppBrowserView);
        if (!opened) opened = await launchUrl(url, mode: LaunchMode.externalApplication);
      }
    } catch (_) {
      opened = false;
    }
    if (!opened && mounted) showIsland(context: context, title: Text(l10n.payCouldNotOpen));
  }

  void _scheduleStatus() {
    _statusTimer?.cancel();
    _statusTimer = Timer.periodic(_statusPoll, (_) => _pollStatus());
  }

  Future<void> _pollStatus() async {
    final started = _started;
    if (started == null) return;
    try {
      final status = await ref.read(payRepositoryProvider).status(started.key);
      if (!mounted) return;
      setState(() => _status = status);
      if (!status.isPending) {
        _statusTimer?.cancel();
        unawaited(_closeCheckout());
        // The dock follows the order from here: paid, it is with the business
        unawaited(ref.read(ordersProvider.notifier).refresh());
        return;
      }
    } catch (_) {
      // A missed poll is only a missed poll
    }
    final giveUpAt = _giveUpAt;
    if (mounted && giveUpAt != null && DateTime.now().isAfter(giveUpAt)) {
      _statusTimer?.cancel();
      setState(() => _timedOut = true);
    }
  }

  Future<void> _closeCheckout() async {
    if (widget.openCheckout != null) return;
    try {
      if (await supportsCloseForLaunchMode(LaunchMode.inAppBrowserView)) await closeInAppWebView();
    } catch (_) {}
  }

  /// The payment did not go through: back to the order, to pay it again while there is time
  void _tryAgain() {
    _statusTimer?.cancel();
    setState(() {
      _started = null;
      _status = null;
      _timedOut = false;
    });
    _load();
  }

  Future<void> _cancelOrder() async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _cancelling = true);
    try {
      await ref.read(orderRepositoryProvider).cancelUnpaid(widget.orderId);
      unawaited(ref.read(ordersProvider.notifier).refresh());
      if (!mounted) return;
      Navigator.of(context).pop();
      showIsland(title: Text(l10n.payAheadCancelled), icon: const Icon(LucideIcons.check, color: NinjaColors.success));
    } catch (_) {
      if (mounted) showIsland(context: context, title: Text(l10n.payAheadCancelFailed));
      unawaited(_load());
    } finally {
      if (mounted) setState(() => _cancelling = false);
    }
  }

  @override
  Widget build(BuildContext context) => AnimatedSize(duration: Motion.base, curve: Motion.enter, child: _body(context));

}

class _Column extends StatelessWidget {
  final List<Widget> children;
  final bool centered;

  const _Column(this.children, {this.centered = true});

  @override
  Widget build(BuildContext context) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [SizedBox(height: centered ? 24 : 4), ...children, const SizedBox(height: 8)],
      );
}

class _Centered extends StatelessWidget {
  final String text;
  final bool strong;

  const _Centered(this.text, {this.strong = false});

  @override
  Widget build(BuildContext context) {
    final colors = context.theme.colors;
    return AppText(
      text,
      textAlign: TextAlign.center,
      style: strong
          ? TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: colors.foreground)
          : TextStyle(fontSize: 14, color: colors.mutedForeground),
    );
  }
}
