import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../features/bills/data/bills_repository.dart';
import '../../features/cart/application/checkout_flow.dart';
import '../../l10n/app_localizations.dart';
import '../../core/motion/motion.dart';
import '../../features/orders/data/order_repository.dart';
import '../../features/orders/application/delivery_card_service.dart' show DeliveryLive;
import '../../features/places/providers/current_place_provider.dart';
import '../../core/theme/theme_provider.dart';
import '../../core/ui/ui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../core/utils/money.dart';
import 'destination_chip.dart';
import '../../features/places/screens/places_screen.dart' show showRoomSheet;
import '../../features/places/data/place_repository.dart';
import '../../features/service_request/models/service_request.dart';
import '../../features/service_request/data/service_request_repository.dart';
import '../../features/pay/widgets/pay_order_sheet.dart';
import 'dock_bill_parts.dart';
import '../../features/bills/providers/forming_orders_provider.dart';
import '../../features/cart/widgets/order_stage_word.dart';
import '../../features/places/models/place.dart' show PlaceKindIcon;

/// Whether the dock has a row to show: a bill running or forming, an order
/// on its way, or the table or room the customer is at
final dockRowShownProvider = Provider<bool>((ref) {
  final open = ref.watch(myBillsProvider).value?.any((b) => b.isOpen) ?? false;
  return open ||
      ref.watch(formingOrdersProvider).isNotEmpty ||
      ref.watch(liveOrderProvider) != null ||
      ref.watch(orderDestinationProvider) != null;
});

/// A delivery being made or on its way, as the server says it live
/// (Ordering's `GET {id}/delivery/live`): about how many minutes are left, who
/// is bringing it and their number while they are. Read again when the order
/// moves on and every half minute while it is followed (every 15 s on its way,
/// for the ring round the dock's icon); nothing for any other
/// order, and nothing where the server cannot be reached (the row then says
/// the stage alone).
final dockDeliveryProvider = FutureProvider.autoDispose<DeliveryLive?>((ref) async {
  final live = ref.watch(liveOrderProvider);
  final orderId = live?.orderId;
  if (orderId == null || (live!.stage != OrderStage.preparing && live.stage != OrderStage.onTheWay)) return null;
  // On its way the ring round the dock's icon follows the rider, so it is read twice as often (client_web's 15 s)
  final again = Timer(Duration(seconds: live.stage == OrderStage.onTheWay ? 15 : 30), ref.invalidateSelf);
  ref.onDispose(again.cancel);
  try {
    return await ref.watch(orderRepositoryProvider).getDeliveryLive(orderId);
  } catch (_) {
    return null;
  }
});

/// The bill running now and the order on its way, on the dock
/// (client_web's dock-bill.tsx): the row says where the order has got to
/// (Sent, Confirmed) above what the bill comes to, rolling as rounds land,
/// each change swapping in with a short blur. At a table or in a room the
/// row is that place too. A tap opens it: the table's requests, the room's
/// page, or the bills. The row's end button is the next thing to do: the
/// waiter called at a table with nothing ordered yet, the rider rung while a
/// delivery is on its way, Pay once there is something to pay and nothing
/// still coming.
class DockBill extends ConsumerWidget {
  final double height;

  const DockBill({super.key, required this.height});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final money = ref.watch(moneyProvider);
    final live = ref.watch(liveOrderProvider);
    final destination = ref.watch(orderDestinationProvider);
    final open = ref.watch(myBillsProvider).value?.where((b) => b.isOpen).toList() ?? const [];
    // The open bills, and the bill forming out of orders that have no bill to land on yet
    final forming = ref.watch(formingOrdersProvider);
    final total = open.fold(0.0, (sum, bill) => sum + bill.total) + forming.fold(0.0, (sum, o) => sum + o.total - o.loyaltyDiscount);

    final place =
        destination?.name.localized(context) ??
        open.firstOrNull?.locationName?.localized(context) ??
        forming.firstOrNull?.placeName?.localized(context) ??
        l10n.atTheCounter;
    final stage = live?.stage;
    // Waiting for its payment ahead: the row is the way to pay it, not the bill
    final toPay = stage == OrderStage.awaitingPayment && live?.orderId != null;
    final stageWord = orderStageWord(l10n, stage);
    // A delivery: about how long is left, said after the stage where the server says it
    final delivery = ref.watch(dockDeliveryProvider).value;
    final minutes = delivery?.etaMinutes;
    final headline = stageWord == null
        ? null
        : (minutes != null && minutes > 0 ? '$stageWord · ${l10n.dockAboutMinutes(minutes)}' : stageWord);
    // On its way: its rider is the quiet line, and ringing them the end button
    final rider = stage == OrderStage.onTheWay ? (delivery?.riderName ?? live?.rider) : null;
    final riderPhone = stage == OrderStage.onTheWay ? delivery?.riderPhone : null;
    // The room's clock ticks in the row (client_web's dock-bill.tsx), so the tab it lived on can go back to booking
    final stay = destination?.isStay == true
        ? ref.watch(myStaysProvider).value?.where((s) => s.id == destination!.sessionId && s.startedAt != null).firstOrNull
        : null;
    // The order on its way says where it is in the top line; otherwise the line is where the customer is
    // A dot on the place while the waiter or the bill is asked for, so the answer is one tap away
    final asking =
        destination != null &&
        ref
            .watch(myRequestsProvider)
            .any((r) => r.placeId == destination.placeId && r.isOpen && r.requestType != ServiceRequestType.changeOption);
    // With no order on its way the top line is where the customer is, or, while a waiter or the bill is
    // asked for, that in words and not only the dot. An order on its way has its own two lines below
    final line = asking && stageWord == null ? l10n.dockWaiterComing : (total > 0 || stay != null ? place : null);
    // The end button is the next thing to do: Pay, once there is something to pay and nothing still on its
    // way (what it opens has the way to pay under the bill)
    final payNext = !toPay && total > 0 && (stage == null || stage == OrderStage.delivered);
    // At a table, with nothing ordered and nothing asked for, the waiter is the next thing to want
    final callWaiter = destination != null && !destination.isStay && stage == null && total == 0 && !asking;
    // The end button's own press, where it does something other than open what the row stands for
    final VoidCallback? endPress = riderPhone != null
        ? () => launchUrl(Uri.parse('tel:$riderPhone'))
        : callWaiter
        ? () => ref
              .read(serviceRequestProvider.notifier)
              .submitRequest(
                CreateServiceRequest(
                  placeId: destination.placeId,
                  placeKind: destination.placeKind,
                  placeName: destination.name,
                  requestType: ServiceRequestType.callWaiter,
                ),
              )
        : null;
    final label = toPay
        ? l10n.orderPayNow
        : riderPhone != null
        ? l10n.dockCallRider
        : callWaiter
        ? l10n.dockCallWaiter
        : payNext
        ? l10n.dockPay
        : destination == null
        ? l10n.ninjaBillOpen
        : destination.isStay
        ? l10n.ninjaRoomOpen
        : l10n.ninjaTableOpen;

    // The row's icon as a live status (core/ui/live_icon.dart, client_web's STAGE_LIFE): what it means, how
    // it acts, how far along the order is. The rider coming near the door is news of its own
    final progress = delivery?.progress;
    final LiveStatus status = stage != null
        ? LiveStatus(
            key: stage == OrderStage.onTheWay && (delivery?.nearby ?? false) ? '${stage.name}-near' : stage.name,
            icon: stageIcon(stage),
            tone: switch (stage) {
              OrderStage.awaitingPayment => LiveTone.wait,
              OrderStage.sent => LiveTone.quiet,
              OrderStage.confirmed || OrderStage.delivered => LiveTone.good,
              OrderStage.preparing || OrderStage.onTheWay => LiveTone.news,
              OrderStage.notDelivered || OrderStage.cancelled => LiveTone.bad,
            },
            act: switch (stage) {
              OrderStage.awaitingPayment => LiveAct.breathe,
              OrderStage.sent => LiveAct.fly,
              OrderStage.confirmed => LiveAct.draw,
              OrderStage.preparing => LiveAct.steam,
              OrderStage.onTheWay => LiveAct.ride,
              OrderStage.delivered => LiveAct.pop,
              OrderStage.notDelivered || OrderStage.cancelled => LiveAct.shake,
            },
            // On the way, the ring follows the rider: the last stretch of the journey, as far as they have come
            progress: switch (stage) {
              OrderStage.confirmed => 0.25,
              OrderStage.preparing => 0.5,
              OrderStage.onTheWay => progress != null ? 0.55 + 0.45 * (progress.clamp(0, 100) / 100) : 0.78,
              OrderStage.delivered => 1.0,
              _ => null,
            },
            waiting: stage == OrderStage.sent,
          )
        : asking
        ? const LiveStatus(key: 'asking', icon: LucideIcons.bellRing, tone: LiveTone.wait, act: LiveAct.ring)
        : LiveStatus(
            key: 'place-${destination?.placeKind.name ?? 'bill'}',
            icon: destination?.placeKind.icon ?? LucideIcons.receiptText,
            tone: LiveTone.quiet,
          );

    final lit = toPay || payNext || endPress != null;

    void onTap() {
      if (toPay) {
        showPayOrderSheet(context, live!.orderId!);
      } else if (destination == null) {
        showDockBills(context);
      } else if (destination.isStay) {
        // The room, out of the dock: the same sheet the Book tab's card opens
        final stay = ref.read(myStaysProvider).value?.where((s) => s.id == destination.sessionId).firstOrNull;
        stay != null ? showRoomSheet(context, stay) : context.go('/places');
      } else {
        showPlaceRequests(context, destination);
      }
    }

    return Semantics(
      button: true,
      label: label,
      // Pulled up by its handle, as the tray's row is, it opens too; a tap the same
      child: PullUp(
        onOpen: onTap,
        child: SizedBox(
          height: height,
          child: Padding(
            padding: const EdgeInsetsDirectional.only(start: 24, end: 12),
            child: Row(
              children: [
                // The order's stage when one is on its way (its colour saying how it is going), else the place
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    // The ring round it has its own room outside the disc: laid out at the disc's size, the disc
                    // stays where it was
                    SizedBox.square(
                      dimension: 44,
                      child: OverflowBox(
                        maxWidth: 44 + liveRing * 2,
                        maxHeight: 44 + liveRing * 2,
                        child: LiveIcon(status: status),
                      ),
                    ),
                    // One dot at a time: amber while the waiter or the bill is asked for with an order on its way
                    // (with none, the icon is the bell), else green and live while the room's clock runs
                    if (asking && stage != null)
                      PositionedDirectional(
                        end: 0,
                        top: 0,
                        child: Container(
                          width: 10,
                          height: 10,
                          decoration: BoxDecoration(
                            color: NinjaColors.warning,
                            shape: BoxShape.circle,
                            border: Border.all(color: c.background, width: 2),
                          ),
                        ),
                      )
                    else if (stay != null && stage == null && !asking)
                      PositionedDirectional(end: 0, top: 0, child: LiveDot(size: 10, ring: c.background)),
                  ],
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // An order on its way: where it has got to is the row's headline, the place (or the
                      // waiter asked for) and the bill quiet under it, as client_web's dock row
                      if (headline != null) ...[
                        BlurSwap(
                          child: Text(
                            headline,
                            key: ValueKey(headline),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.localeText(theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: c.foreground)),
                          ),
                        ),
                        Text(
                          [asking ? l10n.dockWaiterComing : (rider ?? place), if (total > 0) money(total)].join(' · '),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.localeText(
                            theme.typography.caption.copyWith(
                              color: asking ? NinjaColors.warning : c.foreground.withValues(alpha: 0.7),
                              fontWeight: asking ? FontWeight.w600 : null,
                            ),
                          ),
                        ),
                      ] else ...[
                        if (line != null)
                          Row(
                            children: [
                              Flexible(
                                child: BlurSwap(
                                  child: Text(
                                    line,
                                    key: ValueKey(line),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: context.localeText(
                                      theme.typography.caption.copyWith(color: c.foreground.withValues(alpha: 0.7)),
                                    ),
                                  ),
                                ),
                              ),
                              // With a bill to show, the room's time rides along the top line. The dot stands on its
                              // own so it sits between the name and the time in either direction: inside the time's
                              // left-to-right text it ended up after the time in Arabic
                              if (stay != null && total > 0 && stage == null) ...[
                                Text(' · ', style: theme.typography.caption.copyWith(color: c.foreground.withValues(alpha: 0.7))),
                                EverySecond(
                                  builder: (context) => Text(
                                    stay.formattedDuration,
                                    textDirection: TextDirection.ltr,
                                    style: theme.typography.caption.copyWith(
                                      color: c.foreground.withValues(alpha: 0.7),
                                      fontFeatures: NinjaTypography.tabular,
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        if (total > 0)
                          RollingNumber(
                            money(total),
                            value: total,
                            style: context.localeText(theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: c.foreground)),
                          )
                        else if (stay != null)
                          // Nothing on the bill yet: the room's time is the row's big line
                          EverySecond(
                            builder: (context) => Text(
                              stay.formattedDuration,
                              textDirection: TextDirection.ltr,
                              style: theme.typography.name.copyWith(
                                fontWeight: FontWeight.w700,
                                color: c.foreground,
                                fontFeatures: NinjaTypography.tabular,
                              ),
                            ),
                          )
                        else
                          Text(
                            place,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.localeText(theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: c.foreground)),
                          ),
                      ],
                    ],
                  ),
                ),
                // Its own press where it has one (the rider rung, the waiter called): the row under it still opens
                GestureDetector(
                  onTap: endPress,
                  behavior: HitTestBehavior.opaque,
                  child: Container(
                    height: 40,
                    padding: EdgeInsetsDirectional.only(start: riderPhone != null ? 12 : 16, end: lit ? 16 : 12),
                    // The next thing to do, lit: the way to pay, the rider's number, the waiter
                    decoration: ShapeDecoration(
                      color: lit ? c.foreground : c.foreground.withValues(alpha: 0.12),
                      shape: const StadiumBorder(),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (riderPhone != null) ...[Icon(LucideIcons.phone, size: 16, color: c.background), const SizedBox(width: 4)],
                        Text(
                          label,
                          style: context.localeText(
                            theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: lit ? c.background : c.foreground),
                          ),
                        ),
                        if (!lit) ...[const SizedBox(width: 4), Icon(LucideIcons.chevronUp, size: 16, color: c.foreground)],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// The icon for where an order has got to
IconData stageIcon(OrderStage stage) => switch (stage) {
  OrderStage.awaitingPayment => LucideIcons.creditCard,
  OrderStage.sent => LucideIcons.send,
  OrderStage.confirmed => LucideIcons.check,
  // A delivery on its way to the door: being made, then with its rider, then there
  OrderStage.preparing => LucideIcons.chefHat,
  OrderStage.onTheWay => LucideIcons.bike,
  OrderStage.delivered => LucideIcons.house,
  OrderStage.notDelivered || OrderStage.cancelled => LucideIcons.x,
};
