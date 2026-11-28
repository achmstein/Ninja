import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:shimmer/shimmer.dart';
import '../../../core/models/dates.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../places/models/place.dart';
import '../../places/status.dart';
import '../../../core/theme/type_roles.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../orders/models/order.dart';
import '../../orders/widgets/pending_orders.dart';

/// An ended session's time where its clock stood, stopped at the whole
/// stay: when it ended under it, and the split by rate once more than one
/// was played. No money: the time is a line on the bill now
class EndedTimeCard extends StatelessWidget {
  final Stay session;

  const EndedTimeCard({super.key, required this.session});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final end = session.endedAt ?? DateTime.now();
    final used = session.usedOptions(end);
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.body.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(formatClock(session.elapsedSeconds(end)),
            style: theme.type.figure),
        Text(
          session.endedAt == null ? l10n.sessionEnded : '${l10n.sessionEnded} · ${formatTime(context, session.endedAt!)}',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: muted,
        ),
        if (used.length > 1)
          Text(
            used.map((o) => '${o.name.localized(context)} ${formatClock(session.optionSeconds(o.code, end))}').join(' · '),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: theme.type.detail.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular),
          ),
      ],
    );
  }
}

/// A shimmer stand-in for the room card while the session loads, so opening
/// a room ticket shows the card's shape at once instead of a blank gap.
class StayPanelSkeleton extends StatelessWidget {
  const StayPanelSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Shimmer.fromColors(
      baseColor: theme.colors.muted,
      highlightColor: theme.colors.background,
      child: Container(
        height: 180,
        decoration: BoxDecoration(color: theme.colors.muted, borderRadius: BorderRadius.circular(Sizes.radiusCard)),
      ),
    );
  }
}

class TicketSkeleton extends StatelessWidget {
  const TicketSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: const BoxConstraints(),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Shimmer.fromColors(
            baseColor: theme.colors.muted,
            highlightColor: theme.colors.background,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 256,
                  height: 48,
                  decoration: BoxDecoration(color: theme.colors.muted, borderRadius: BorderRadius.circular(Sizes.radius)),
                ),
                const SizedBox(height: 12),
                Container(
                  height: 256,
                  decoration: BoxDecoration(color: theme.colors.muted, borderRadius: BorderRadius.circular(Sizes.radiusCard)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class BillNotFound extends StatelessWidget {
  final AppLocalizations l10n;
  final String backTo;

  const BillNotFound({super.key, required this.l10n, required this.backTo});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 96),
      child: Column(
        children: [
          Text(l10n.ticketNotFound, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
          const SizedBox(height: 16),
          SizedBox(
            height: Sizes.control,
            child: FButton(
              mainAxisSize: MainAxisSize.min,
              onPress: () => context.go(backTo),
              child: Text(backTo == '/' ? l10n.backToFloor : l10n.goBack, style: theme.type.button),
            ),
          ),
        ],
      ),
    );
  }
}

/// Orders still waiting to be confirmed for this bill. Confirmed here, they
/// land on it, which is why the guard stops a settle while any are waiting
class WaitingOrdersCard extends StatelessWidget {
  final List<Order> orders;

  const WaitingOrdersCard({super.key, required this.orders});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    return Container(
      padding: const EdgeInsets.all(Sizes.gap),
      decoration: BoxDecoration(
        color: AppColors.amber500.withValues(alpha: 0.1),
        border: Border.all(color: AppColors.amber500.withValues(alpha: 0.5)),
        borderRadius: BorderRadius.circular(Sizes.radiusCard),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(FIcons.clock, size: Sizes.icon, color: AppColors.amber(theme.colors.brightness)),
              const SizedBox(width: Sizes.gapSm),
              Expanded(
                child: Text(l10n.ticketPendingOrders(orders.length),
                    style: theme.type.heading),
              ),
            ],
          ),
          const SizedBox(height: Sizes.gapSm),
          PendingOrders(orders: orders),
        ],
      ),
    );
  }
}
