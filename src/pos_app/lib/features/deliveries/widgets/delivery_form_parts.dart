import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../l10n/app_localizations.dart';
import '../../sale/models/sale_delivery.dart';
import '../models/delivery_order.dart';
import '../providers/deliveries_provider.dart';
import '../providers/delivery_form_controller.dart';
import 'delivery_details.dart';
import '../../../core/theme/type_roles.dart';

/// Where in the three steps the call is, seen at a glance: "Step 1 of 3",
/// then a bar per step with its icon and name under it. The bars of the step
/// now and the ones behind are filled; the ones behind are ticked, say what
/// was entered there (the caller, the area and street) and are a tap away to
/// change it.
class DeliveryStepBar extends StatelessWidget {
  final DeliveryStep step;

  /// What each step behind holds, said under its name
  final Map<DeliveryStep, String> done;
  final void Function(DeliveryStep step) onGo;

  const DeliveryStepBar({super.key, required this.step, required this.done, required this.onGo});

  static const _bar = 6.0;
  static const _icons = [FIcons.userRound, FIcons.mapPin, FIcons.send];

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final labels = [l10n.deliveryStepWho, l10n.deliveryStepWhere, l10n.deliveryStepCheck];
    final at = step.index;

    Widget one(int i) {
      final past = i < at;
      final now = i == at;
      final lit = past || now;
      final held = past ? done[DeliveryStep.values[i]] ?? '' : '';
      final body = Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // The step's bar: filled behind and now
          Container(
            height: _bar,
            decoration: BoxDecoration(
              color: lit ? theme.colors.primary : theme.colors.muted,
              borderRadius: BorderRadius.circular(_bar / 2),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Icon(
                past ? FIcons.check : _icons[i],
                size: Sizes.iconSmall,
                color: lit ? theme.colors.primary : theme.colors.mutedForeground.withValues(alpha: 0.6),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  labels[i],
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.type.detail.copyWith(
                    color: lit ? theme.colors.foreground : theme.colors.mutedForeground,
                    fontWeight: now ? FontWeight.w600 : (past ? FontWeight.w500 : null),
                  ),
                ),
              ),
            ],
          ),
          if (held.isNotEmpty)
            Padding(
              padding: const EdgeInsetsDirectional.only(start: Sizes.iconSmall + 6, top: 2),
              child: Text(
                held,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.type.caption.copyWith(color: theme.colors.mutedForeground),
              ),
            ),
        ],
      );
      return past ? FTappable(semanticsLabel: labels[i], onPress: () => onGo(DeliveryStep.values[i]), child: body) : body;
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Said in words first, so a glance knows there is more to come
        TypeLabel(l10n.deliveryStepOf(at + 1, labels.length)),
        const SizedBox(height: 8),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var i = 0; i < labels.length; i++) ...[
              if (i > 0) const SizedBox(width: 8),
              Expanded(child: one(i)),
            ],
          ],
        ),
      ],
    );
  }
}

/// Who takes it, picked while the call is still on: the branch's riders, free
/// ones first, or Later to give it from Deliveries once it is ready
class DeliveryRiderChoice extends ConsumerWidget {
  final SaleDeliveryRider? value;
  final void Function(SaleDeliveryRider? rider) onChange;

  const DeliveryRiderChoice({super.key, required this.value, required this.onChange});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final riders = ref.watch(tillRidersProvider);
    final list = [...?riders.value]..sort((a, b) => _rank(a).compareTo(_rank(b)));
    if (riders.isLoading && list.isEmpty) return const Center(child: FCircularProgress());
    if (list.isEmpty) return const SizedBox.shrink();

    Widget chip({required bool chosen, required String title, String? status, bool? free, required VoidCallback onPress}) => FTappable(
          semanticsLabel: title,
          selected: chosen,
          onPress: onPress,
          builder: (context, states, child) => Container(
            constraints: const BoxConstraints(minHeight: 48),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: chosen ? theme.colors.primary.withValues(alpha: 0.06) : null,
              border: Border.all(color: chosen ? theme.colors.primary : theme.colors.border, width: chosen ? 1.5 : 1),
              borderRadius: BorderRadius.circular(Sizes.radius),
            ),
            child: child,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (free != null) ...[
                    Container(
                      width: 8,
                      height: 8,
                      decoration: BoxDecoration(shape: BoxShape.circle, color: free ? AppColors.emerald500 : theme.colors.mutedForeground),
                    ),
                    const SizedBox(width: 6),
                  ],
                  Text(title, style: theme.type.detail.copyWith(fontWeight: FontWeight.w600)),
                ],
              ),
              if (status != null) Text(status, style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
            ],
          ),
        );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(l10n.deliveryGiveTo, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground, fontWeight: FontWeight.w500)),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            chip(chosen: value == null, title: l10n.deliveryRiderLater, onPress: () => onChange(null)),
            for (final r in list)
              chip(
                chosen: value?.userId == r.userId,
                title: r.name,
                status: !r.signedIn
                    ? l10n.riderNotSignedIn
                    : !r.onDuty
                        ? l10n.riderOffDuty
                        : r.out > 0
                            ? l10n.riderOut(r.out)
                            : l10n.riderFree,
                free: r.onDuty && r.out == 0,
                onPress: () => onChange(SaleDeliveryRider.of(r)),
              ),
          ],
        ),
      ],
    );
  }

  /// Free and on duty first, then on duty and out, then the rest
  static int _rank(TillRider r) => !r.onDuty || !r.signedIn ? 2 : (r.out > 0 ? 1 : 0);
}

/// A line said in place of the form: the branch doesn't deliver, or its terms couldn't be read
class SaidLine extends StatelessWidget {
  final String text;

  const SaidLine({super.key, required this.text});

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Text(text,
            textAlign: TextAlign.center, style: context.theme.type.detail.copyWith(color: context.theme.colors.mutedForeground)),
      );
}

/// The other branches the form offers to send the order to: those the quote
/// names for a pin, and none where a call centre takes the business's calls
List<DeliveryAlternative> offeredAlternatives(TillDeliveryQuote? quote, {required bool pinned, required bool callCentre}) =>
    pinned && !callCentre ? quote?.alternatives ?? const <DeliveryAlternative>[] : const <DeliveryAlternative>[];

/// What the till says of a pin the branch does not reach: its drawn area, or
/// the radius when it has none (a branch with only an area has a 0 km radius)
String outOfRangeWarning(AppLocalizations l10n, TillDeliveryQuote quote) {
  if (quote.hasArea) return l10n.deliveryOutOfArea;
  final km = quote.radiusKm;
  return l10n.deliveryOutOfRange(km == km.roundToDouble() ? km.toStringAsFixed(0) : km.toString());
}

/// The branches nearer the caller that deliver there, nearest first: how far
/// and for what fee, with Send. A paused branch says so and takes a second
/// tap. The one chosen says the order goes there, with the way back.
class NearerBranches extends StatefulWidget {
  final List<DeliveryAlternative> alternatives;
  final int? chosen;
  final String Function(int branchId) branchName;
  final void Function(DeliveryAlternative? sendTo) onChoose;

  const NearerBranches({super.key, required this.alternatives, required this.chosen, required this.branchName, required this.onChoose});

  @override
  State<NearerBranches> createState() => _NearerBranchesState();
}

class _NearerBranchesState extends State<NearerBranches> {
  /// The paused branch whose Send was tapped once
  int? _confirming;

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final amber = AppColors.amber(theme.colors.brightness);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        for (final a in widget.alternatives)
          if (widget.chosen == null || widget.chosen == a.branchId)
            Container(
              key: ValueKey(a.branchId),
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: widget.chosen == a.branchId ? theme.colors.primary.withValues(alpha: 0.06) : null,
                border: Border.all(color: widget.chosen == a.branchId ? theme.colors.primary : theme.colors.border),
                borderRadius: BorderRadius.circular(Sizes.radius),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Icon(FIcons.store, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text.rich(
                          TextSpan(children: [
                            TextSpan(
                              text: widget.chosen == a.branchId
                                  ? l10n.deliveryWillSend(widget.branchName(a.branchId))
                                  : l10n.deliveryNearerBranch(
                                      widget.branchName(a.branchId),
                                      distanceLabel(l10n, a.distanceMeters),
                                      a.fee > 0 ? money(context, a.fee) : l10n.deliveryFree,
                                    ),
                            ),
                            if (a.paused)
                              TextSpan(text: ' \u00b7 ${l10n.deliveryBranchPaused}', style: TextStyle(color: amber, fontWeight: FontWeight.w600)),
                          ]),
                          style: theme.type.detail,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: widget.chosen == a.branchId
                        ? FButton(
                            variant: FButtonVariant.outline,
                            mainAxisSize: MainAxisSize.min,
                            onPress: () => widget.onChoose(null),
                            child: Text(l10n.deliveryKeepHere),
                          )
                        : FButton(
                            variant: _confirming == a.branchId ? null : FButtonVariant.secondary,
                            mainAxisSize: MainAxisSize.min,
                            prefix: const Icon(FIcons.send),
                            onPress: () {
                              // A paused branch stopped its customers' orders: the cashier is asked once more
                              if (a.paused && _confirming != a.branchId) {
                                setState(() => _confirming = a.branchId);
                                return;
                              }
                              setState(() => _confirming = null);
                              widget.onChoose(a);
                            },
                            child: Flexible(
                              child: Text(
                                a.paused && _confirming == a.branchId
                                    ? l10n.deliverySendToPaused(widget.branchName(a.branchId))
                                    : l10n.deliverySendTo(widget.branchName(a.branchId)),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ),
                  ),
                ],
              ),
            ),
      ],
    );
  }
}

class DeliveryWarning extends StatelessWidget {
  final String text;

  /// The way to put it right, beside the words
  final Widget? action;

  const DeliveryWarning({super.key, required this.text, this.action});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final amber = AppColors.amber(theme.colors.brightness);
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(color: AppColors.amber500.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(Sizes.radius)),
      child: Row(
        children: [
          Icon(FIcons.triangleAlert, size: Sizes.iconSmall, color: amber),
          const SizedBox(width: 6),
          Expanded(child: Text(text, style: theme.type.detail.copyWith(color: amber))),
          if (action != null) ...[const SizedBox(width: 8), action!],
        ],
      ),
    );
  }
}
