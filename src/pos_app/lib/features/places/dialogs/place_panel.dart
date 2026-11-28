import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import '../../customers/dialogs/customer_card_dialog.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/models/dates.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/widgets/confirm_dialog.dart';
import '../../../core/widgets/pos_dialog.dart';
import '../../../l10n/app_localizations.dart';
import '../../sale/bill_route.dart';
import '../../sale/widgets/customer_dialog.dart';
import '../../tickets/providers/tickets_provider.dart';
import '../models/place.dart';
import '../providers/places_provider.dart';
import '../stay_actions.dart';
import '../status.dart';
import '../widgets/rate_option_toggle.dart';
import 'start_stay_dialog.dart';
import '../../../core/theme/type_roles.dart';

part 'place_panel_view.dart';

/// One room's live state and every control the till has for it — the
/// admin room panel's "now" section, sized for a thumb. Hours here; the
/// money is the ticket's, one tap away while a session runs. The panel
/// reads the room and its session live, so what another till does shows
/// while it is open. Says what the floor does next: after a session was
/// started from it, the floor takes the till to the bill where the running
/// session's card lives; a seated party's "open ticket" opens the table's
/// bill.
Future<PlacePanelOutcome> showPlacePanel(BuildContext context, int placeId) async {
  final outcome = await showFDialog<PlacePanelOutcome>(
    context: context,
    useRootNavigator: true,
    builder: (context, style, animation) => DialogPanel(
      style: style,
      animation: animation,
      builder: (context) => _PlacePanel(placeId: placeId),
    ),
  );
  return outcome ?? PlacePanelOutcome.closed;
}

enum PlacePanelOutcome { closed, started, bill }

class _PlacePanel extends ConsumerStatefulWidget {
  final int placeId;
  const _PlacePanel({required this.placeId});

  @override
  ConsumerState<_PlacePanel> createState() => _PlacePanelState();
}

class _PlacePanelState extends ConsumerState<_PlacePanel> {
  late final Timer _clock = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  bool _busy = false;

  @override
  void dispose() {
    _clock.cancel();
    super.dispose();
  }

  void _close() => Navigator.of(context, rootNavigator: true).pop();

  Future<void> _start(Place room, {Reservation? reservation}) async {
    final outcome = await showStartStayDialog(context, room, reservation: reservation);
    if (outcome == StartOutcome.started && mounted) Navigator.of(context, rootNavigator: true).pop(PlacePanelOutcome.started);
  }

  /// The customer asked for the clock to start the moment the counter
  /// confirms they arrived: one tap does both
  Future<void> _confirmHold(Reservation reservation) async {
    final ok = await _guarded((a) => a.confirm(reservation.id, startsClock: reservation.startOnConfirm));
    if (ok && reservation.startOnConfirm && mounted) Navigator.of(context, rootNavigator: true).pop(PlacePanelOutcome.started);
  }

  /// A plain table: the party sat down, and the floor opens their bill
  Future<void> _seatAtTable(Reservation reservation) async {
    final ok = await _guarded((a) => a.seat(reservation.id, null, timed: false));
    // Seated: their bill opens, as it does when the till taps a table
    if (ok && mounted) Navigator.of(context, rootNavigator: true).pop(PlacePanelOutcome.bill);
  }

  Future<void> _partyLeft(SeatedParty seated) async {
    final ok = await _guarded((a) => a.completeReservation(seated.reservationId));
    if (ok && mounted) Navigator.of(context, rootNavigator: true).pop(PlacePanelOutcome.closed);
  }

  Future<bool> _guarded(Future<bool> Function(StayActions actions) call) async {
    if (_busy) return false;
    setState(() => _busy = true);
    final ok = await call(StayActions(ref, context));
    if (mounted) setState(() => _busy = false);
    return ok;
  }

  Future<void> _confirmEnd(Stay session) async {
    final l10n = AppLocalizations.of(context)!;
    final ok = await showConfirmDialog(
      context,
      title: l10n.endThisSession,
      description: l10n.endSessionBilledAt(l10n.billedHoursFormat(hoursText(session.billedHours))),
      cancelLabel: l10n.keepPlaying,
      actionLabel: l10n.endSessionButton,
      destructive: true,
    );
    if (ok && mounted) await _guarded((a) => a.endStay(session.id));
  }

  Future<void> _confirmCancel({Stay? session, Reservation? reservation}) async {
    final l10n = AppLocalizations.of(context)!;
    final active = session != null;
    final ok = await showConfirmDialog(
      context,
      title: active ? l10n.cancelThisSession : l10n.cancelThisReservation,
      description: active ? l10n.cancelSessionHint : null,
      cancelLabel: l10n.keepIt,
      actionLabel: active ? l10n.cancelSessionButton : l10n.cancelReservation,
      destructive: true,
    );
    if (ok && mounted) {
      // Close the panel once cancelled — otherwise it reverts to the
      // available state, re-showing Start/Reserve as if prompting to start.
      final cancelled = await _guarded(
          (a) => session != null ? a.cancelStay(session.id) : a.cancelReservation(reservation!.id));
      if (cancelled && mounted) _close();
    }
  }

  Future<void> _confirmOption(Stay session, String code) async {
    final l10n = AppLocalizations.of(context)!;
    final current = optionLabel(context, session.options, session.currentOptionCode);
    final next = optionLabel(context, session.options, code);
    final ok = await showConfirmDialog(
      context,
      title: l10n.switchToModeQuestion(next),
      cancelLabel: l10n.keepCurrent(current),
      actionLabel: l10n.switchMode,
    );
    if (ok && mounted) await _guarded((a) => a.changeOption(session.id, code));
  }

  // Customer picker: adds a member (running) or assigns the owner (reserved)
  Future<void> _pickCustomer({Stay? session, Reservation? reservation, required bool assign}) async {
    final picked = await showCustomerDialog(context, accountsOnly: true);
    final id = picked?.id;
    if (picked == null || id == null || id.isEmpty || !mounted) return;
    await _guarded((a) => reservation != null
        ? a.assignReservationCustomer(reservation.id, id, picked.name)
        : assign
            ? a.assignCustomer(session!.id, id, picked.name)
            : a.addMember(session!.id, id, picked.name));
  }

  @override
  Widget build(BuildContext context) => _screen(context);

}
