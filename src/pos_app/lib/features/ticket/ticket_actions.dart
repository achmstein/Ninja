import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/widgets/confirm_dialog.dart';
import '../../core/models/money.dart';
import '../../core/network/api_errors.dart';
import '../../core/printing/print_service.dart';
import '../../core/widgets/pos_toast.dart';
import '../../l10n/app_localizations.dart';
import '../orders/models/order.dart';
import '../places/models/place.dart';
import '../places/stay_actions.dart';
import '../sale/bill_actions.dart';
import '../tickets/data/online_payments_repository.dart';
import '../tickets/models/online_payment.dart';
import '../tickets/models/ticket_detail.dart';
import '../tickets/providers/tickets_provider.dart';
import 'dialogs/discard_dialog.dart';
import 'dialogs/discount_dialog.dart';
import 'dialogs/refund_dialog.dart';
import 'dialogs/void_dialog.dart';

/// What the bill screen does with one bill: take the money, throw it away
/// or void it, its discount and refunds, the money guests paid from their
/// phones, and the receipt on paper. Each asks what it must, toasts how it
/// went, and leaves for the open bills once the bill is done. [onBusy]
/// greys the screen's buttons while a call is out.
class TicketActions {
  final WidgetRef ref;
  final BuildContext context;
  final int ticketId;
  final void Function(bool busy) onBusy;

  TicketActions(this.ref, this.context, this.ticketId, {required this.onBusy});

  AppLocalizations get _l10n => AppLocalizations.of(context)!;

  Future<void> settle(
    TicketDetail ticket, {
    List<Order> waiting = const [],
    Stay? activeSession,
    List<StayMember> members = const [],
  }) async {
    // The guards and the settle page are the order screen's too (sale/bill_actions)
    final outcome =
        await settleBill(context, ref, ticket, waiting: waiting, activeSession: activeSession, members: members);
    // Paid, the bill is done: Done (or the way back) from the settled page goes on to the open bills, not
    // back to a closed bill with nothing left to do on it. Left unpaid, the cashier is back on the bill
    if (outcome != null && context.mounted) context.go('/');
  }

  // Same rule for Void, server-enforced too: time that has not landed yet
  // is money, and a void would write it off unseen
  Future<void> voidGuarded(Stay? activeSession) async {
    if (activeSession == null) return voidBill();
    final l10n = _l10n;
    final end = await showConfirmDialog(
      context,
      title: l10n.voidWithSessionTitle,
      cancelLabel: l10n.goBack,
      actionLabel: l10n.endSessionButton,
      destructive: true,
    );
    if (end && context.mounted) await StayActions(ref, context).endStay(activeSession.id);
  }

  Future<void> discard() async {
    final discarded = await showDiscardDialog(context, ticketId);
    if (discarded && context.mounted) context.go('/');
  }

  Future<void> voidBill() async {
    // The orders on the bill took their ingredients when they were confirmed
    final lines = ref.read(ticketProvider(ticketId)).value?.lines ?? const [];
    final orderIds = {for (final line in lines) ?line.orderId}.toList();
    final voided = await showVoidDialog(context, ticketId, orderIds: orderIds);
    if (voided && context.mounted) context.go('/');
  }

  Future<void> discount(TicketDetail ticket) => showDiscountDialog(context, ticket);

  Future<void> refund(TicketDetail ticket) => showRefundDialog(context, ticket);

  // Money a guest paid from their phone goes back through the provider,
  // while the bill is still open
  Future<void> refundOnline(OnlinePaymentView payment) async {
    final l10n = _l10n;
    final name = (payment.payerName ?? '').trim().isNotEmpty ? payment.payerName!.trim() : l10n.guest;
    final sure = await showConfirmDialog(
      context,
      title: l10n.refundOnlineTitle(money(context, payment.amount + payment.fee), name),
      description: l10n.refundOnlineHint,
      cancelLabel: l10n.goBack,
      actionLabel: l10n.refundOnline,
      destructive: true,
    );
    if (!sure || !context.mounted) return;
    onBusy(true);
    try {
      final done = await ref.read(onlinePaymentsRepositoryProvider).refund(payment.key);
      ref.invalidate(onlinePaymentsProvider(ticketId));
      ref.invalidate(ticketProvider(ticketId));
      if (context.mounted) {
        showPosToast(
          context,
          done ? PosToastType.success : PosToastType.info,
          done ? l10n.onlineRefundedToast : l10n.onlineRefundPendingToast,
        );
      }
    } catch (e) {
      if (context.mounted) showPosToast(context, PosToastType.error, describeError(e, l10n));
    } finally {
      onBusy(false);
    }
  }

  // A guest who left the checkout without paying holds their share for a
  // while; the till lets it go so the share can be paid again
  Future<void> releaseOnline(OnlinePaymentView payment) async {
    final l10n = _l10n;
    onBusy(true);
    try {
      await ref.read(onlinePaymentsRepositoryProvider).cancel(payment.key);
      ref.invalidate(onlinePaymentsProvider(ticketId));
      if (context.mounted) showPosToast(context, PosToastType.success, l10n.onlineReleasedToast);
    } catch (e) {
      if (context.mounted) showPosToast(context, PosToastType.error, describeError(e, l10n));
    } finally {
      onBusy(false);
    }
  }

  Future<void> print(TicketDetail ticket) async {
    final l10n = _l10n;
    try {
      await ref.read(printServiceProvider).printReceipt(ticket, l10n: l10n, locale: Localizations.localeOf(context));
      if (context.mounted) showPosToast(context, PosToastType.success, l10n.printed);
    } catch (e) {
      if (context.mounted) showPosToast(context, PosToastType.error, describePrintError(e, l10n));
    }
  }
}
