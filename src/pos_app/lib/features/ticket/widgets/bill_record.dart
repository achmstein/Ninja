import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/models/dates.dart';
import '../../../core/models/money.dart';
import '../../../l10n/app_localizations.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/ticket_detail.dart';
import '../dialogs/change_tender_dialog.dart';
import '../tenders.dart';
import '../../../core/theme/type_roles.dart';

class VoidTombstone extends StatelessWidget {
  final TicketDetail ticket;

  const VoidTombstone({super.key, required this.ticket});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final reason = ticket.voidReason;
    final voidedAt = ticket.voidedAt;
    final who = [
      if (ticket.voidedBy != null) ticket.voidedBy!,
      if (voidedAt != null) formatDateTime(context, voidedAt),
    ].join(' · ');

    return _Rows(
      header: Row(
        children: [
          Icon(FIcons.ban, size: Sizes.icon, color: theme.colors.destructive),
          const SizedBox(width: 8),
          Text(l10n.voidedBadge,
              style: theme.type.heading.copyWith(color: theme.colors.destructive)),
        ],
      ),
      rows: [
        if (reason != null && reason.isNotEmpty) (l10n.reason, reason),
        if (who.isNotEmpty) (l10n.voidedBy, who),
      ],
    );
  }
}

/// A bordered block: an optional header row, then label/value rows with a
/// hairline between them — the till's way of listing facts about a bill
class _Rows extends StatelessWidget {
  final Widget? header;
  final List<(String, String)> rows;

  const _Rows({this.header, required this.rows});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    const pad = EdgeInsets.symmetric(horizontal: 12, vertical: 8);
    final children = <Widget>[
      if (header != null) Padding(padding: pad, child: header),
      for (final (label, value) in rows)
        Padding(
          padding: pad,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(label, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
              const SizedBox(width: 16),
              Expanded(
                child: Text(value,
                    textAlign: TextAlign.end,
                    style: theme.type.body.copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
              ),
            ],
          ),
        ),
    ];
    return Container(
      decoration: BoxDecoration(
        border: Border.all(color: theme.colors.border),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0) Container(height: 1, color: theme.colors.border),
            children[i],
          ],
        ],
      ),
    );
  }
}

/// One payment on a settled bill: its tender and amount, whose tab an
/// Account payment went on, the way to change a mistyped tender, and, once
/// changed, what it was and who changed it
class PaidPaymentCard extends StatelessWidget {
  final PaymentView payment;
  final VoidCallback? onChangeTender;

  const PaidPaymentCard({super.key, required this.payment, this.onChangeTender});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.caption.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular);
    final from = payment.tenderChangedFrom;
    final changedAt = payment.tenderChangedAt;
    String when(DateTime at) {
      final local = at.toLocal();
      final now = DateTime.now();
      final today = local.year == now.year && local.month == now.month && local.day == now.day;
      return today ? formatTime(context, at) : formatDateTimeShort(context, at);
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        border: Border.all(color: theme.colors.border),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(tenderIcon(payment.tender), size: Sizes.iconSmall, color: theme.colors.mutedForeground),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  [
                    tenderLabel(l10n, payment.tender),
                    if (payment.tender == PaymentTender.account && (payment.customerName ?? '').isNotEmpty)
                      payment.customerName!,
                  ].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.type.body.copyWith(fontWeight: FontWeight.w500),
                ),
              ),
              if (onChangeTender != null) ...[
                SizedBox(
                  height: Sizes.controlSmall,
                  child: FButton(
                    variant: FButtonVariant.ghost,
                    mainAxisSize: MainAxisSize.min,
                    onPress: onChangeTender,
                    child: Text(l10n.changeTenderAction,
                        style: theme.type.buttonSmall.copyWith(color: theme.colors.mutedForeground)),
                  ),
                ),
                const SizedBox(width: 8),
              ],
              Text(money(context, payment.amount),
                  style: theme.type.heading.copyWith(fontFeatures: tabular)),
            ],
          ),
          if (from != null) ...[
            const SizedBox(height: 2),
            Text(
              l10n.tenderChangedFrom(
                tenderLabel(l10n, from),
                payment.tenderChangedBy ?? '',
                changedAt == null ? '' : when(changedAt),
              ),
              style: muted,
            ),
          ],
        ],
      ),
    );
  }
}

/// Credit notes: money that went back, each with its reason
class RefundCard extends StatelessWidget {
  final RefundView refund;

  const RefundCard({super.key, required this.refund});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final refundedAt = refund.refundedAt;
    final meta = [
      refund.tender == PaymentTender.account ? l10n.account : l10n.cash,
      if (refund.customerName != null) refund.customerName!,
      refund.refundedBy,
      if (refundedAt != null) formatDateTime(context, refundedAt),
    ].join(' · ');

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        border: Border.all(color: theme.colors.border),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Expanded(
                child: Text(l10n.creditNote(refund.number),
                    style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
              ),
              Text('−${money(context, refund.amount)}',
                  style: theme.type.body.copyWith(
                    fontWeight: FontWeight.w600,
                    color: theme.colors.destructive,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  )),
            ],
          ),
          const SizedBox(height: 2),
          Text(refund.reason, style: theme.type.detail),
          const SizedBox(height: 2),
          Text(meta,
              style: theme.type.caption.copyWith(
                color: theme.colors.mutedForeground,
                fontFeatures: const [FontFeature.tabularFigures()],
              )),
        ],
      ),
    );
  }
}

/// A finished bill's money: what it was paid with (a Cash, Card or InstaPay
/// payment recorded under the wrong one can be put right, until a refund
/// leans on it), and the credit notes written against it
class BillRecord extends StatelessWidget {
  final TicketDetail ticket;

  const BillRecord({super.key, required this.ticket});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (ticket.isSettled && ticket.payments.isNotEmpty) ...[
          const SizedBox(height: Sizes.gapLg),
          TypeLabel(l10n.payments),
          for (final payment in ticket.payments) ...[
            const SizedBox(height: Sizes.gapSm),
            PaidPaymentCard(
              payment: payment,
              onChangeTender: ticket.refunds.isEmpty && payment.canChangeTender
                  ? () => showChangeTenderDialog(context, ticket, payment)
                  : null,
            ),
          ],
        ],
        if (ticket.refunds.isNotEmpty) ...[
          const SizedBox(height: Sizes.gapLg),
          TypeLabel(l10n.refundsTitle),
          for (final refund in ticket.refunds) ...[
            const SizedBox(height: Sizes.gapSm),
            RefundCard(refund: refund),
          ],
        ],
      ],
    );
  }
}
