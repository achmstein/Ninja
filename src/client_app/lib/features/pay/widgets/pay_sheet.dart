import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/ui/ui.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/utils/money.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../bills/providers/bills_providers.dart';
import '../models/pay_view.dart';
import '../pay_math.dart';
import '../data/pay_repository.dart';
import 'pay_sheet_parts.dart';

part 'pay_sheet_body.dart';

part 'pay_sheet_bill.dart';
part 'pay_sheet_pay.dart';
part 'pay_sheet_status.dart';

/// How often the open sheet re-reads the bill, so every guest at the table
/// sees the others' shares land while they choose theirs
const payViewPoll = Duration(seconds: 4);

/// How often a payment in the provider's checkout is asked after
const _statusPoll = Duration(seconds: 2);

/// How long the phone waits on a payment after the guest comes back before
/// it says "still confirming" and stops asking by itself
const _statusPatience = Duration(minutes: 2);

/// Opens the guest's pay sheet on a bill: its paid and remaining money and
/// the ways to pay it. [split] opens straight on the ways to split it.
Future<void> showPaySheet(BuildContext context, PaySource source, {bool split = false}) {
  return showNinjaSheet<void>(
    context: context,
    builder: (context) => PaySheet(source: source, startSplit: split),
  );
}

enum _Stage { bill, pay, status }

/// Online payments (docs/online-payments-plan.md), the guest's side: the bill as
/// the table has paid it so far, then the share they pick (everything left,
/// their items, some equal parts, or an amount), the fee on it, and
/// the provider's checkout. The payment is followed here until the provider
/// says how it went; the server's callback, never the phone, decides.
class PaySheet extends ConsumerStatefulWidget {
  final PaySource source;
  final bool startSplit;

  /// Opens the provider's checkout; the default is an in-app browser tab
  final Future<bool> Function(Uri url)? openCheckout;

  const PaySheet({super.key, required this.source, this.startSplit = false, this.openCheckout});

  @override
  ConsumerState<PaySheet> createState() => _PaySheetState();
}

class _PaySheetState extends ConsumerState<PaySheet> with WidgetsBindingObserver {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  PayView? _view;
  bool _loadFailed = false;
  bool _nothingOpen = false;
  Timer? _billTimer;

  _Stage _stage = _Stage.bill;
  bool _cameFromBill = true;
  SplitKind _mode = SplitKind.full;
  final Set<int> _picked = {};
  bool _pickedSeeded = false;
  int _of = 2;
  int _parts = 1;
  final _amount = TextEditingController();

  bool _starting = false;
  String? _startError;
  StartedPayment? _started;
  PaymentStatus? _status;
  Timer? _statusTimer;
  DateTime? _giveUpAt;
  bool _timedOut = false;

  /// Keys of the guest's own payments being let go right now
  final Set<String> _cancelling = {};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // The typed amount drives the summary and the confirm button
    _amount.addListener(_amountChanged);
    _load();
    _billTimer = Timer.periodic(payViewPoll, (_) {
      if (_stage != _Stage.status) _load();
    });
  }

  void _amountChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _billTimer?.cancel();
    _statusTimer?.cancel();
    _amount.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Back from the provider's page: ask at once, and wait a while longer
    if (state == AppLifecycleState.resumed && _stage == _Stage.status && (_status?.isPending ?? true)) {
      _giveUpAt = DateTime.now().add(_statusPatience);
      if (_timedOut) setState(() => _timedOut = false);
      _pollStatus();
      _scheduleStatus();
    }
  }

  Future<void> _load() async {
    try {
      final view = await ref.read(payRepositoryProvider).getBill(widget.source);
      if (!mounted) return;
      setState(() {
        final first = _view == null;
        _view = view;
        _loadFailed = false;
        _nothingOpen = false;
        // A line someone else just took is not the guest's to pay any more
        _picked.removeWhere((id) => view.lines.any((l) => l.id == id && l.claimed));
        if (first) {
          _of = defaultParts(view.people);
          if (widget.startSplit && view.canPay && _splitModes(view.options).isNotEmpty) {
            _openPay(_splitModes(view.options).first, fromBill: false);
          }
        }
      });
    } on NothingToPay {
      if (mounted) setState(() => _nothingOpen = true);
    } catch (_) {
      if (mounted && _view == null) setState(() => _loadFailed = true);
    }
  }

  List<SplitKind> _splitModes(PayOptions options) => [
        if (options.allowItems) SplitKind.items,
        if (options.allowEqual) SplitKind.equal,
        if (options.allowCustom) SplitKind.custom,
      ];

  void _openPay(SplitKind mode, {bool fromBill = true}) {
    _stage = _Stage.pay;
    _cameFromBill = fromBill;
    _chooseMode(mode);
  }

  void _chooseMode(SplitKind mode) {
    _mode = mode;
    _startError = null;
    final view = _view;
    // Their own rounds are what they most likely came to pay
    if (mode == SplitKind.items && !_pickedSeeded && view != null) {
      _pickedSeeded = true;
      _picked.addAll(view.lines.where((l) => l.isMine && !l.claimed).map((l) => l.id));
    }
  }

  double _share(PayView view) => switch (_mode) {
        SplitKind.full => view.remaining,
        SplitKind.items => itemsShare(view.lines, _picked, view.remaining),
        SplitKind.equal => equalShare(view.total, view.remaining, _parts, _of),
        SplitKind.custom => customShare(_amount.text),
      };

  bool _customTooMuch(PayView view) => _mode == SplitKind.custom && customShare(_amount.text) > view.remaining;

  Future<void> _start(PayView view) async {
    final l10n = AppLocalizations.of(context)!;
    final share = _share(view);
    if (share <= 0 || _customTooMuch(view)) return;
    setState(() {
      _starting = true;
      _startError = null;
    });
    try {
      final started = await ref.read(payRepositoryProvider).start(
            view.ticketId,
            mode: _mode,
            lineIds: _mode == SplitKind.items ? _picked.toList() : null,
            parts: _mode == SplitKind.equal ? _parts : null,
            of: _mode == SplitKind.equal ? _of : null,
            amount: _mode == SplitKind.custom ? share : null,
          );
      if (!mounted) return;
      setState(() {
        _started = started;
        _status = null;
        _timedOut = false;
        _stage = _Stage.status;
        _giveUpAt = DateTime.now().add(_statusPatience);
      });
      _scheduleStatus();
      await _openCheckout(started);
    } on PayException catch (e) {
      if (mounted) setState(() => _startError = e.message);
      unawaited(_load());
    } catch (_) {
      if (mounted) setState(() => _startError = l10n.payFailedToStart);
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
    if (!opened && mounted) {
      showIsland(context: context, title: Text(l10n.payCouldNotOpen));
    }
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
        // The bills tab shows the new paid and remaining money
        unawaited(ref.read(myBillsProvider.notifier).refresh());
        ref.invalidate(payViewProvider);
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

  void _checkAgain() {
    setState(() => _timedOut = false);
    _giveUpAt = DateTime.now().add(_statusPatience);
    _pollStatus();
    _scheduleStatus();
  }

  void _tryAgain() {
    _statusTimer?.cancel();
    setState(() {
      _stage = _Stage.pay;
      _started = null;
      _status = null;
      _timedOut = false;
    });
    _load();
  }

  // The guest's own share still in checkout: let it go, so it is free again
  Future<void> _cancelShare(String key) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _cancelling.add(key));
    try {
      await ref.read(payRepositoryProvider).cancel(key);
      ref.invalidate(payViewProvider);
    } catch (e) {
      if (mounted) {
        showIsland(context: context, title: Text(e is PayException ? e.message : l10n.payCancelFailed));
      }
    } finally {
      if (mounted) setState(() => _cancelling.remove(key));
    }
    await _load();
  }

  // Back to a demo business's pretend checkout for a share already started
  Future<void> _continueShare(PayShare share, Uri url) async {
    final started = StartedPayment(
      key: share.key!,
      checkoutUrl: url.toString(),
      amount: share.amount,
      fee: 0,
      charged: 0,
    );
    setState(() {
      _started = started;
      _status = null;
      _timedOut = false;
      _stage = _Stage.status;
      _giveUpAt = DateTime.now().add(_statusPatience);
    });
    _scheduleStatus();
    await _openCheckout(started);
  }

  // The guest closed the checkout without finishing: let the payment go
  // and show the bill again, the share free for anyone
  Future<void> _cancelStarted() async {
    final started = _started;
    if (started == null) return;
    final l10n = AppLocalizations.of(context)!;
    setState(() => _cancelling.add(started.key));
    try {
      await ref.read(payRepositoryProvider).cancel(started.key);
      _statusTimer?.cancel();
      unawaited(_closeCheckout());
      ref.invalidate(payViewProvider);
      if (!mounted) return;
      setState(() {
        _stage = _Stage.bill;
        _started = null;
        _status = null;
        _timedOut = false;
      });
      await _load();
    } catch (e) {
      if (!mounted) return;
      showIsland(context: context, title: Text(e is PayException ? e.message : l10n.payCancelFailed));
      // It may have gone through meanwhile: say how it stands
      unawaited(_pollStatus());
    } finally {
      if (mounted) setState(() => _cancelling.remove(started.key));
    }
  }

  void _back() {
    setState(() {
      _stage = _Stage.bill;
      _startError = null;
    });
  }

  @override
  Widget build(BuildContext context) => _body(context);

}
