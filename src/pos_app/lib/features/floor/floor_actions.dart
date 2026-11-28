import '../../core/brand/brand_provider.dart';
import '../../core/network/api_errors.dart';
import '../../core/widgets/pos_toast.dart';
import '../../l10n/app_localizations.dart';
import '../places/dialogs/place_panel.dart';
import '../places/dialogs/start_stay_dialog.dart';
import '../places/models/place.dart';
import '../places/providers/places_provider.dart';
import '../sale/bill_route.dart';
import '../tickets/data/tickets_repository.dart';
import '../tickets/models/enums.dart';
import '../tickets/models/open_ticket.dart';
import '../tickets/providers/tickets_provider.dart';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';

/// Opening a place from the floor: a table's bill (or the one already open
/// on it), a timed place's clock straight from its rate choice, or its panel
/// when there is more to see; then on to the bill. [onOpening] greys the
/// places while a bill is being opened.
class FloorActions {
  final WidgetRef ref;
  final BuildContext context;
  final void Function(bool busy) onOpening;

  FloorActions(this.ref, this.context, {required this.onOpening});

  // A table with a bill is among the bills; the list only offers the free
  // ones, but the floor can be stale by a poll — go to the bill if one exists
  Future<void> pickTable(Place table) async {
    final existing = (ref.read(openTicketsProvider).value ?? const [])
        .where((t) => t.type == TicketType.table && t.sessionId == null && t.placeId == table.id)
        .firstOrNull;
    if (existing != null) {
      context.go(billRoute(existing.id, label: existing.label));
      return;
    }
    onOpening(true);
    try {
      final ticketId = await ref.read(ticketsRepositoryProvider).openTicket(
            OpenTicketRequest(type: TicketType.table, placeId: table.id),
            // A retry on business Wi-Fi must not become a second command
            requestId: const Uuid().v4(),
          );
      unawaited(ref.read(openTicketsProvider.notifier).refresh());
      if (!context.mounted) return;
      // A new bill has nothing on it yet: straight to the pad, pointed at it
      context.go('/order/$ticketId');
    } catch (e) {
      if (!context.mounted) return;
      showPosToast(context, PosToastType.error, describeError(e, AppLocalizations.of(context)!));
    } finally {
      onOpening(false);
    }
  }

  // A free timed place has one thing to do: start the clock. Straight to
  // the rate choice, no panel in between; the panel still opens for a
  // place with a running clock or a hold, where there is more to see. A
  // place with no clock opens a bill.
  Future<void> pickPlace(int placeId) async {
    final room = ref.read(placesProvider).places.where((r) => r.id == placeId).firstOrNull;
    final reservedNow = ref.read(placesProvider.notifier).reservationHolding(placeId) != null;
    // A party seated on their reservation: the panel, where the till clears the table or opens its bill
    final seatedNow = room?.seatedReservation != null;
    // With the clock off, a place that kept its tariff from a bigger plan is a plain table here
    final timed = room != null && room.isTimed && ref.read(featuresProvider).timeBilling;
    if (room != null && !timed && !reservedNow && !seatedNow) {
      await pickTable(room);
      return;
    }
    final bool started;
    if (room != null && room.status == PlaceStatus.available && !reservedNow) {
      final outcome = await showStartStayDialog(context, room);
      if (outcome == StartOutcome.billOnly) {
        if (context.mounted) await pickTable(room);
        return;
      }
      started = outcome == StartOutcome.started;
    } else {
      final outcome = await showPlacePanel(context, placeId);
      if (outcome == PlacePanelOutcome.bill && room != null) {
        if (context.mounted) await pickTable(room);
        return;
      }
      started = outcome == PlacePanelOutcome.started;
    }
    if (started && context.mounted) await _openStartedPlaceTicket(placeId);
  }

  // A session just started in this room: Sales opens its bill on the event,
  // so it is not there the instant the start returns. Poll quickly until it
  // shows up and go there; give up after a while (Sales down, event lost)
  // and leave the cashier on the floor, where the room now shows occupied.
  Future<void> _openStartedPlaceTicket(int placeId) async {
    final deadline = DateTime.now().add(const Duration(seconds: 15));
    while (context.mounted && DateTime.now().isBefore(deadline)) {
      await ref.read(openTicketsProvider.notifier).refresh();
      if (!context.mounted) return;
      final bill = (ref.read(openTicketsProvider).value ?? const [])
          .where((t) => t.placeId == placeId && t.sessionId != null)
          .firstOrNull;
      if (bill != null) {
        context.go(billRoute(bill.id, label: bill.label));
        return;
      }
      await Future<void>.delayed(const Duration(milliseconds: 600));
    }
  }
}
