import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import '../../service_request/widgets/request_tiles.dart';
import '../../bills/widgets/open_bills.dart';
import '../../../core/theme/theme_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/utils/money.dart';
import '../../../core/providers/branch_provider.dart';
import '../../service_request/models/service_request.dart';
import '../models/place.dart';
import '../providers/place_providers.dart';
import '../application/place_commands.dart';

/// Active session view - shown when user is currently playing
class ActiveStayView extends ConsumerStatefulWidget {
  final Stay session;

  const ActiveStayView({super.key, required this.session});

  @override
  ConsumerState<ActiveStayView> createState() => _ActiveStayViewStateImpl();
}

class _ActiveStayViewStateImpl extends ConsumerState<ActiveStayView> with PlaceRequests {
  @override
  RequestTarget get requestTarget =>
      (placeId: widget.session.placeId, placeKind: widget.session.placeKind, placeName: widget.session.placeName, sessionId: widget.session.id);

  /// Which rate option was asked for: the staff's list says a switch is open, not to what
  String? _askedOption;

  // The clock ticks once a second
  late final Timer _tick;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final session = widget.session;

    return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // The clock as the hero (client_web's stay-clock.tsx): the biggest thing in the room,
            // and who is in it. No money here; the bill carries that
            StayClock(stay: session),
            const SizedBox(height: 20),

            // What the place can take: a waiter and the bill anywhere, a
            // controller in a console room, a switch per other rate option
            RequestGrid(actions: _quickActions(session)),

            // Where the rate has options: the rate now, and each other one as the switch to it
            if (session.hasOptions) ...[
              const SizedBox(height: 12),
              _rateSwitch(session),
            ],

            // Its bills, as they run: the room's time and the rounds on it, the way to pay
            ..._openBills(),

            // Leave session button (non-owners only)
            if (session.customerId != null &&
                session.customerId != ref.read(authServiceProvider).userId) ...[
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: NinjaButton(
                  variant: NinjaButtonVariant.outline,
                  onPress: () => _confirmLeaveSession(session.id),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(LucideIcons.logOut, size: 16),
                      const SizedBox(width: 8),
                      Text(AppLocalizations.of(context)!.leaveSession),
                    ],
                  ),
                ),
              ),
            ],
          ],
        );
  }

  List<Widget> _openBills() => [
        if (OpenBills.any(ref)) ...[const SizedBox(height: 20), const OpenBills()],
      ];

  /// The waiter, the bill and, in a console room, the controller (client_web's stay-requests.tsx);
  /// paying is the bill's own bar, under the bill
  List<RequestAction> _quickActions(Stay session) {
    final l10n = AppLocalizations.of(context)!;
    return [
      requestAction(ServiceRequestType.callWaiter, LucideIcons.bell, l10n.callWaiter),
      requestAction(ServiceRequestType.receiptToPay, LucideIcons.receipt, l10n.getBill),
      if (session.takesControllerRequests) requestAction(ServiceRequestType.controllerChange, LucideIcons.gamepad2, l10n.controller),
    ];
  }

  /// The rate (client_web's stay-requests.tsx `RateSwitch`): where the clock
  /// stands, said rather than a control, then every other option as the one
  /// thing it does, ask the staff to switch to it, with what it costs once
  /// they do. The one asked is taken back with a tap while it is only sent.
  Widget _rateSwitch(Stay session) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final money = ref.watch(moneyProvider);
    final state = requestState(ServiceRequestType.changeOption);
    final open = state.phase != RequestPhase.idle && state.phase != RequestPhase.sending;
    final current = session.options.where((o) => o.code == session.currentOptionCode).firstOrNull;
    String perHour(double rate) => '${money.whole(rate)}${l10n.perHourShort}';
    final caption = context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground));
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: c.muted, borderRadius: BorderRadius.circular(Ninja.panelRadius)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (current != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: Row(
                children: [
                  Expanded(child: Text(l10n.ninjaRateNow, style: caption.copyWith(fontWeight: FontWeight.w500))),
                  Text(
                    '${current.name.localized(context)} · ${perHour(current.hourlyRate)}',
                    style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: c.foreground)),
                  ),
                ],
              ),
            ),
          for (final option in session.options.where((o) => o.code != session.currentOptionCode))
            Builder(builder: (context) {
              final asked = (open || sendingRequest == ServiceRequestType.changeOption) && option.code == _askedOption;
              final phase = asked ? state.phase : RequestPhase.idle;
              final name = option.name.localized(context);
              final note = switch (phase) {
                RequestPhase.onTheWay => l10n.ninjaStaffSwitching,
                RequestPhase.sent => '${l10n.sent} · ${l10n.tapToCancel}',
                _ => l10n.ninjaRateOnceSwitched(perHour(option.hourlyRate)),
              };
              // Another goes while nothing is asked; the one asked is taken back while it is only sent
              final disabled = (open && !asked) || phase == RequestPhase.onTheWay || sendingRequest != null;
              const green = NinjaColors.successSolid;
              final (Color fill, Color disc, Color ink) = switch (phase) {
                RequestPhase.onTheWay => (green.withValues(alpha: 0.15), green, Colors.white),
                RequestPhase.sent => (c.primary.withValues(alpha: 0.12), c.primary, c.primaryForeground),
                _ => (c.background, c.muted, c.foreground),
              };
              return Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Pressable(
                  scale: 0.98,
                  onTap: disabled
                      ? null
                      : () {
                          if (!asked) _askedOption = option.code;
                          tapRequest(ServiceRequestType.changeOption, optionCode: option.code);
                        },
                  child: AnimatedContainer(
                    duration: Motion.slow,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(Ninja.tileRadius)),
                    child: Row(
                      children: [
                        AnimatedContainer(
                          duration: Motion.slow,
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(color: disc, shape: BoxShape.circle),
                          child: BlurSwap(
                            alignment: Alignment.center,
                            child: phase == RequestPhase.sending
                                ? SizedBox(key: const ValueKey('sending'), width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: ink))
                                : Icon(
                                    switch (phase) {
                                      RequestPhase.onTheWay => LucideIcons.check,
                                      RequestPhase.sent => LucideIcons.hourglass,
                                      _ => LucideIcons.arrowLeftRight,
                                    },
                                    key: ValueKey(phase),
                                    size: 20,
                                    color: ink,
                                  ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                phase == RequestPhase.idle ? l10n.switchToOption(name) : l10n.ninjaSwitchingTo(name),
                                style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: c.foreground)),
                              ),
                              BlurSwap(
                                child: Text(note, key: ValueKey(note), maxLines: 1, overflow: TextOverflow.ellipsis, style: caption),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  void _confirmLeaveSession(int sessionId) {
    final l10n = AppLocalizations.of(context)!;

    showNinjaSheet<dynamic>(
      context: context,
      builder: (dialogContext) => NinjaDialog(
        title: AppText(l10n.leaveRoomQuestion),
        actions: [
          NinjaButton(
            variant: NinjaButtonVariant.secondary,
            onPress: () => Navigator.pop(dialogContext),
            child: AppText(l10n.cancel),
          ),
          NinjaButton(
            variant: NinjaButtonVariant.destructive,
            onPress: () async {
              Navigator.pop(dialogContext);
              try {
                await ref.read(placeCommandsProvider).leave(sessionId);
                if (!mounted) return;

                unawaited(ref.read(myStaysProvider.notifier).refresh());
                final branchId = ref.read(selectedBranchIdProvider);
                if (branchId != null) ref.invalidate(placesProvider(branchId));

                showIsland(
                  context: context,
                  title: Text(l10n.leftSession),
                  icon: Icon(LucideIcons.check, color: NinjaColors.success),
                );
              } catch (e) {
                if (mounted) {
                  showIsland(
                    context: context,
                    title: Text(l10n.failedToLeaveSession),
                    icon: Icon(LucideIcons.circleX, color: context.theme.colors.destructive),
                  );
                }
              }
            },
            child: AppText(l10n.yesLeave),
          ),
        ],
      ),
    );
  }
}

class StayClock extends ConsumerWidget {
  final Stay stay;

  const StayClock({super.key, required this.stay});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final self = ref.read(authServiceProvider).userId;
    final caption = context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: c.foreground));
    // The owner first, then in the order they joined
    final members = [...stay.members]..sort((a, b) => a.isOwner == b.isOwner ? 0 : (a.isOwner ? -1 : 1));
    return Stack(
      clipBehavior: Clip.none,
      children: [
        // The place's kind drawn big behind the clock
        PositionedDirectional(
          end: -24,
          top: -20,
          child: Transform.rotate(angle: 0.21, child: Icon(stay.placeKind.icon, size: 176, color: c.foreground.withValues(alpha: 0.07))),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(width: 8, height: 8, decoration: const BoxDecoration(color: NinjaColors.success, shape: BoxShape.circle)),
                const SizedBox(width: 8),
                Expanded(child: Text(l10n.bookClockRunning, style: caption)),
                if (stay.hasOptions && stay.currentOptionName != null)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: ShapeDecoration(color: c.muted, shape: const StadiumBorder()),
                    child: Text(stay.currentOptionName!.localized(context), style: caption.copyWith(fontWeight: FontWeight.w700)),
                  ),
              ],
            ),
            const SizedBox(height: 20),
            // A clock reads hours first in either language
            Text(
              stay.formattedDuration,
              textDirection: TextDirection.ltr,
              style: TextStyle(
                fontFamily: theme.typography.display.fontFamily,
                fontSize: 52,
                height: 1,
                fontWeight: FontWeight.w800,
                letterSpacing: -1,
                color: c.foreground,
                fontFeatures: NinjaTypography.tabular,
              ),
            ),
            // Who is in the room: the owner first, you filled in
            if (members.isNotEmpty) ...[
              const SizedBox(height: 20),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final member in members)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      decoration: ShapeDecoration(color: member.customerId == self ? c.foreground : c.muted, shape: const StadiumBorder()),
                      child: Text(
                        member.customerId == self ? l10n.payYou : (member.customerName?.trim() ?? '').split(' ').first,
                        style: caption.copyWith(color: member.customerId == self ? c.background : c.foreground),
                      ),
                    ),
                ],
              ),
            ],
          ],
        ),
      ],
    );
  }
}
