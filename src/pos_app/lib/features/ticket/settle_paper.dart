import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/motion/motion.dart';
import '../../core/offline/offline_sale.dart';
import '../../core/printing/print_service.dart';
import '../../core/printing/printer_settings.dart';
import '../../core/widgets/pos_toast.dart';
import '../../l10n/app_localizations.dart';
import '../receipt/receipt_sheet.dart';
import '../tickets/models/enums.dart';
import '../tickets/models/ticket_detail.dart';
import 'application/settle_service.dart';

/// A settled bill on paper: its receipt when Print is tapped, and, for a sale
/// kept on the till, the receipt and a kitchen chit at once (the server's
/// kitchen tickets cannot reach the shop until the network is back). Each
/// toasts how it went.
class SettlePaper {
  final WidgetRef ref;
  final BuildContext context;
  final TicketDetail ticket;

  SettlePaper(this.ref, this.context, this.ticket);

  /// The receipt. [auto] prints it unasked (opening the drawer for cash), quietly when it works
  Future<void> print(SettleOutcome outcome, {bool auto = false}) async {
    final l10n = AppLocalizations.of(context)!;
    try {
      await ref.read(printServiceProvider).printReceipt(
            ticket,
            l10n: l10n,
            locale: Localizations.localeOf(context),
            paymentsOverride: [for (final p in outcome.payments) ReceiptPayment(tender: p.tender, amount: p.amount)],
            receiptNumberOverride: outcome.receiptNumber == 0 ? null : outcome.receiptNumber,
            provisionalReceiptNumber: outcome.provisionalReceiptNumber,
            kickDrawer: auto && outcome.payments.any((p) => p.tender == PaymentTender.cash),
          );
      if (context.mounted && !auto) showPosToast(context, PosToastType.success, l10n.printed);
    } catch (e) {
      if (context.mounted) showPosToast(context, PosToastType.error, describePrintError(e, l10n));
    }
  }

  /// One after the other: the two may share a printer, which takes one job at a time
  Future<void> printOffline(SettleOutcome outcome, OfflineSale sale) async {
    final l10n = AppLocalizations.of(context)!;
    final locale = Localizations.localeOf(context);
    final service = ref.read(printServiceProvider);
    if (service.isConfigured) await print(outcome, auto: true);
    if (ref.read(printerSettingsProvider).offlineKitchenPrinter == null) return;
    try {
      await service.printOfflineKitchenChit(sale, l10n: l10n, locale: locale);
    } catch (_) {
      if (context.mounted) showPosToast(context, PosToastType.error, l10n.offlineKitchenChitFailed);
    }
  }
}

/// The settle button's one action told in its shape: in flight, a tick, then
/// the receipt number as a chip before the settled view takes over; a
/// refusal, one small shake and it is a button again
mixin SettleButtonMotion<T extends StatefulWidget> on State<T> {
  MorphPhase phase = MorphPhase.idle;
  String? doneLabel;

  void showBusy() => setState(() => phase = MorphPhase.busy);

  /// The tick, the chip, then [then]
  Future<void> showLanded(String receipt, VoidCallback then) async {
    setState(() {
      phase = MorphPhase.success;
      doneLabel = receipt;
    });
    await Future<void>.delayed(const Duration(milliseconds: 420));
    if (!mounted) return;
    setState(() => phase = MorphPhase.done);
    await Future<void>.delayed(const Duration(milliseconds: 650));
    if (!mounted) return;
    setState(then);
  }

  void showRefused() {
    setState(() => phase = MorphPhase.error);
    Future<void>.delayed(Motion.slow, () {
      if (mounted && phase == MorphPhase.error) setState(() => phase = MorphPhase.idle);
    });
  }
}
