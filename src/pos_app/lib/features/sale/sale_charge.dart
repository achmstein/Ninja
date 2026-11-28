import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/network/network_status.dart';
import '../../core/offline/offline_queue.dart';
import '../../core/offline/offline_sale.dart';
import '../../core/sending/sending.dart';
import '../../core/network/api_errors.dart';
import '../../core/services/branch_names.dart';
import '../../core/widgets/pos_toast.dart';
import '../../l10n/app_localizations.dart';
import '../call_centre/call_centre_mode.dart';
import '../deliveries/delivery_errors.dart';
import '../deliveries/providers/deliveries_provider.dart';
import '../deliveries/widgets/delivery_form_dialog.dart';
import '../ticket/screens/settle_screen.dart';
import '../tickets/models/pricing.dart';
import '../tickets/providers/pricing_provider.dart';
import '../tickets/providers/tickets_provider.dart';
import '../deliveries/models/delivery_order.dart';
import 'application/sale_charge_service.dart';
import 'bill_people.dart';
import 'bill_people_state.dart';
import 'models/sale_delivery.dart';
import 'data/price_check_repository.dart';
import 'widgets/price_review_dialog.dart';
import 'models/sale_line.dart';
import 'providers/sale_provider.dart';

/// Sending what was rung up, every way the till does it. The web till's
/// `usePlaceOrder` is the same.
///
/// - a **round** onto an open bill ([sendNew]), each person's lines as their
///   own: the bill shows it at once, faded until the server has it
///   (core/sending);
/// - a **counter sale** ([charge]): the same way onto a bill of its own, then
///   straight to its payment; offline, it is taken here and sent once the
///   server is back;
/// - a **delivery** or a **call-centre order**: placed and waited for
///   ([placing]), since they have no bill on this till to show themselves
///   on. A caller with no account becomes a customer as their order goes.
mixin SaleCharge<W extends ConsumerStatefulWidget> on ConsumerState<W>, BillPeopleState<W> {
  /// The order's note as it is typed: cleared with the sale it was for
  TextEditingController get noteField;
  void closeOrderSheet();

  /// A delivery or a call-centre order is being placed: nothing else may be touched
  bool placing = false;

  /// The request id this sale goes with, the same across retries (SaleRequest)
  final _request = SaleRequest();

  SaleChargeService get _service => ref.read(saleChargeServiceProvider);

  /// Where a delivery on this sale stands: none, ready to go out with a
  /// rider, or waiting on the branch's terms (never quietly a counter sale)
  DeliveryCharge deliveryChargeOf(SaleState sale, {bool watch = false, WidgetRef? via}) {
    final ref = via ?? this.ref;
    final features = watch ? ref.watch(featuresProvider) : ref.read(featuresProvider);
    final asked = !onBill && features.delivery;
    final terms = asked ? (watch ? ref.watch(tillDeliveryTermsProvider) : ref.read(tillDeliveryTermsProvider)) : null;
    return deliveryCharge(
      hasDelivery: sale.delivery != null,
      addingToTicket: onBill,
      featureOn: features.delivery,
      termsKnown: terms?.hasValue ?? false,
      termsFailed: terms?.hasError ?? false,
      delivers: terms?.value?.delivers ?? false,
    );
  }

  /// Whether this sale goes out with a rider
  bool _delivering(SaleState sale) => deliveryChargeOf(sale) == DeliveryCharge.ready;

  /// The delivery form: the caller's number, name and address. Who it is for
  /// is said once, there: the account the number belongs to (or the one on
  /// the sale already), else a caller off the street by the name they gave.
  Future<void> openDeliveryForm() async {
    final sale = ref.read(saleProvider);
    final result = await showDeliveryFormDialog(
      context,
      initial: sale.delivery,
      customer: sale.customer,
      itemsTotal: saleTotal(sale.lines),
    );
    if (result == null || !mounted) return;
    final notifier = ref.read(saleProvider.notifier);
    notifier.setDelivery(result.delivery);
    if ((result.customer.id ?? '').isNotEmpty || (sale.customer?.id ?? '').isEmpty) notifier.setCustomer(result.customer);
  }

  String _signatureOf(SaleState sale) => saleSignature(sale, delivering: _delivering(sale));

  Future<void> charge() async {
    // A bill's rounds are sent for whoever Send is told (_sendRound), never charged
    if (onBill) return;
    final sale = ref.read(saleProvider);
    final l10n = AppLocalizations.of(context)!;
    final requestId = _request.idFor(_signatureOf(sale));

    // A delivery on the sale the branch's terms do not confirm yet is not
    // charged at all (never as a counter sale in its place)
    if (deliveryBlocksCharge(deliveryChargeOf(sale))) {
      showPosToast(context, PosToastType.warning, l10n.deliveryTermsUnknown);
      return;
    }

    // A delivery taken over the phone: a rider needs a name at the door
    // (taken off the sale, it is asked again), and it needs the server
    final delivery = _delivering(sale) ? sale.delivery : null;
    if (delivery != null && (sale.customer?.name.trim() ?? '').isEmpty) {
      await openDeliveryForm();
      return;
    }
    if (delivery != null && !ref.read(onlineProvider)) {
      showPosToast(context, PosToastType.warning, l10n.offlineNotAvailable);
      return;
    }

    // The call centre takes nothing offline: the order is for a branch elsewhere
    final callCentre = ref.read(callCentreModeProvider);
    if (callCentre && !ref.read(onlineProvider)) {
      showPosToast(context, PosToastType.warning, l10n.offlineNotAvailable);
      return;
    }

    // No network: a counter sale is kept on the till and paid right here
    if (!ref.read(onlineProvider)) return _chargeOffline(sale, l10n, requestId);

    // From here it is on its way: the bill or the floor comes next, and the
    // blocking "sending" wait would paint under an open sheet
    closeOrderSheet();

    // Sent to the branch nearer the caller: its menu first, its prices and
    // what it ran out of, so the order is not turned down when it arrives
    var lines = sale.lines;
    final sendTo = delivery?.sendTo;
    final sendToName = sendTo == null ? '' : branchNameOf(ref.read(allBranchesProvider).value, sendTo.branchId, context);
    if (sendTo != null) {
      setState(() => placing = true);
      PriceReview review;
      try {
        review = await ref.read(priceCheckRepositoryProvider).check(sendTo.branchId, lines);
      } catch (_) {
        if (mounted) {
          setState(() => placing = false);
          showPosToast(context, PosToastType.error, l10n.priceCheckFailed(sendToName));
        }
        return;
      }
      if (!mounted) return;
      setState(() => placing = false);
      if (!review.agrees) {
        final choice = await showPriceReviewDialog(context, review, sendToName);
        if (!mounted || choice == null) return;
        if (choice == PriceReviewChoice.keepHere) {
          // Made here after all: the cashier charges again, at this branch's fee
          ref.read(saleProvider.notifier).setDelivery(delivery!.keptHere());
          return;
        }
        lines = review.lines;
      }
    }

    // A walk-in's new bill shows the lines at once, faded until the server
    // has them, on the way to its payment (core/sending)
    if (delivery == null && !callCentre) {
      _service.startWalkIn(requestId, sale, lines);
      _request.reset();
      ref.read(saleProvider.notifier).clear();
      context.go('/ticket/sending/$requestId');
      return;
    }

    setState(() => placing = true);
    // A caller with no account yet becomes a customer as their order goes;
    // when that cannot be done it goes as a guest's
    var customer = sale.customer;
    final callerName = customer?.name.trim() ?? '';
    final deliveryPhone = delivery?.phone.trim() ?? '';
    final callerPhone = deliveryPhone.isNotEmpty ? deliveryPhone : (customer?.phone?.trim() ?? '');
    if ((customer?.id ?? '').isEmpty && callerName.isNotEmpty && callerPhone.isNotEmpty) {
      final added = await _service.ensureCaller(callerName, callerPhone);
      if (!mounted) return;
      if (added != null) {
        customer = added;
        ref.read(saleProvider.notifier).setCustomer(added);
        // Still the same sale: sent again after a failure, it keeps its request id
        _request.resign(_signatureOf(ref.read(saleProvider)));
      }
    }
    final outcome = await _service.place(
      lines: lines,
      remembered: sale.lines,
      note: sale.note,
      customer: customer,
      delivery: delivery,
      requestId: requestId,
    );
    if (mounted) setState(() => placing = false);
    switch (outcome) {
      case OrderPlaced(:final orderId):
        // The order landed: the next charge is a new logical request
        _request.reset();
        if (!mounted) return;
        _placed(orderId, l10n, delivery: delivery, callCentre: callCentre, sendTo: sendTo, sendToName: sendToName);
      case PlaceWentOffline():
        if (mounted) await _chargeOffline(sale, l10n, requestId);
      case PlaceRefused(:final error):
        if (!mounted) return;
        // A delivery's refusals carry a code the till says in its own words
        final words =
            delivery != null && deliveryErrorCode(error) != null ? describeDeliveryError(error, l10n) : describeError(error, l10n);
        showPosToast(context, PosToastType.error, words);
    }
  }

  /// A delivery is a bill of its own, settled when the rider's cash comes
  /// in: nothing to pay now, and the rider is picked on the floor. So is the
  /// call centre's pickup: the branch's counter takes the money when the
  /// caller collects, and the call centre goes on to the next caller
  void _placed(
    int orderId,
    AppLocalizations l10n, {
    required SaleDelivery? delivery,
    required bool callCentre,
    required DeliveryAlternative? sendTo,
    required String sendToName,
  }) {
    ref.read(saleProvider.notifier).clear();
    noteField.clear();
    // The rider picked in the form is given it at once; without one it is given from Deliveries
    final rider = !callCentre && sendTo == null && orderId != 0 ? delivery?.rider : null;
    if (rider != null) {
      unawaited(ref.read(deliveryActionsProvider).assign(orderId, rider.asTillRider).catchError((Object e) {
        if (mounted) showPosToast(context, PosToastType.error, describeDeliveryError(e, l10n));
      }));
    } else {
      unawaited(ref.read(deliveriesProvider.notifier).refresh());
    }
    unawaited(ref.read(openTicketsProvider.notifier).refresh());
    showPosToast(
      context,
      PosToastType.success,
      orderId == 0
          ? l10n.orderAlreadyPlaced
          : callCentre
              ? l10n.callCentrePlaced(orderId, ref.read(branchProvider).selectedBranch?.name.localized(context) ?? '')
              : sendTo != null
              ? l10n.deliverySentTo(sendToName, orderId)
              : rider != null
              ? l10n.deliveryPlacedRider(rider.name)
              : l10n.deliveryPlaced,
    );
    context.go('/');
  }

  // The pad prices the sale the way Sales will when it is replayed (a
  // counter sale carries no service charge; VAT follows the branch's cached
  // rules), then takes the money through the same settle dialog. Adding to
  // a bill on the floor needs the server, so that waits.
  Future<void> _chargeOffline(SaleState sale, AppLocalizations l10n, String requestId) async {
    if (onBill) {
      showPosToast(context, PosToastType.warning, l10n.offlineNotAvailable);
      return;
    }
    // The branch's rules were fetched (or read from the cache) when the pad
    // opened; a still-loading first read gets a moment, then no rules
    final pricing = await ref
        .read(pricingProvider.future)
        .timeout(const Duration(seconds: 2), onTimeout: () => const PricingView())
        .catchError((_) => const PricingView());
    if (!mounted) return;
    final ticket = offlineCounterTicket(sale, pricing);
    await showSettle(
      context,
      ticket,
      offline: OfflineSaleDraft(
        requestId: requestId,
        placedAt: DateTime.now(),
        lines: sale.lines,
        note: sale.note,
        customer: sale.customer,
      ),
    );
    if (!mounted) return;
    // Whatever closed the dialog, a sale that reached the queue is paid: the
    // cart must not offer it for a second charge
    if (ref.read(offlineQueueProvider).any((s) => s.id == requestId)) {
      _request.reset();
      ref.read(saleProvider.notifier).clear();
      closeOrderSheet();
      context.go('/');
    }
  }

  /// One person's part of a round onto the open bill, or nobody's. The bill shows it at once, faded until the server has it
  /// (core/sending); what was not sent stays on the sale, and the till stays
  /// on this screen. False when it could not go, so nothing is taken off the
  /// sale.
  bool _sendRound(List<SaleLine> part, SaleCustomer? who) {
    final ticketId = billId;
    if (!mounted || ticketId == null || part.isEmpty) return false;
    final l10n = AppLocalizations.of(context)!;
    if (!ref.read(onlineProvider)) {
      showPosToast(context, PosToastType.warning, l10n.offlineNotAvailable);
      return false;
    }
    final sale = ref.read(saleProvider);
    unawaited(_service.sendRound(ticketId, part, who, note: sale.note).then((outcome) {
      if (outcome == SendOutcome.alreadyPlaced && mounted) showPosToast(context, PosToastType.info, l10n.orderAlreadyPlaced);
    }));
    ref.read(saleProvider.notifier).removeLines(part.map((line) => line.key));
    // The note was the round's: gone with its last line
    final note = ref.read(saleProvider).note;
    if (noteField.text != note) noteField.text = note;

    if (who != null) joinRoom(who);
    return true;
  }

  /// Send on a bill: what is new goes out, each person's lines as their own
  /// round. Nothing is asked: every line says whose it is
  void sendNew() {
    for (final round in roundsByPerson(ref.read(saleProvider).lines)) {
      if (!_sendRound(round.lines, round.who)) return;
    }
  }
}
