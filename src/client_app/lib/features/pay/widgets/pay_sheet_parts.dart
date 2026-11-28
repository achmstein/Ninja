import 'package:flutter/material.dart';
import '../../../core/ui/ui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/utils/money.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../models/pay_view.dart';

class PayTitle extends StatelessWidget {
  final String title;
  final String? subtitle;
  final VoidCallback? onBack;

  const PayTitle({super.key, required this.title, this.subtitle, this.onBack});

  @override
  Widget build(BuildContext context) {
    final colors = context.theme.colors;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return Row(
      children: [
        if (onBack != null) ...[
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onBack,
            child: Padding(
              padding: const EdgeInsetsDirectional.only(end: 8),
              child: Icon(rtl ? LucideIcons.arrowRight : LucideIcons.arrowLeft, size: 24, color: colors.foreground),
            ),
          ),
        ],
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(title, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: colors.foreground)),
              if (subtitle != null)
                AppText(subtitle!, style: TextStyle(fontSize: 14, color: colors.mutedForeground)),
            ],
          ),
        ),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => Navigator.of(context).pop(),
          child: Icon(LucideIcons.x, size: 24, color: colors.mutedForeground),
        ),
      ],
    );
  }
}

class PayAmountRow extends StatelessWidget {
  final String label;
  final String value;
  final bool strong;
  final bool big;
  final Color? color;

  const PayAmountRow({super.key, required this.label, required this.value, this.strong = false, this.big = false, this.color});

  @override
  Widget build(BuildContext context) {
    final colors = context.theme.colors;
    final style = TextStyle(
      fontSize: big ? 18 : 15,
      fontWeight: strong ? FontWeight.bold : FontWeight.normal,
      color: color ?? (strong ? colors.foreground : colors.mutedForeground),
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.baseline,
        textBaseline: TextBaseline.alphabetic,
        children: [
          Expanded(child: AppText(label, style: style)),
          const SizedBox(width: 8),
          AppText(value, style: style.copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
        ],
      ),
    );
  }
}

String _qty(double qty) => qty == qty.roundToDouble() ? qty.toStringAsFixed(0) : qty.toString();

class PayBillLineRow extends StatelessWidget {
  final PayLine line;
  final MoneyFormat money;

  const PayBillLineRow({super.key, required this.line, required this.money});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final ink = line.claimed ? colors.mutedForeground : colors.foreground;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.baseline,
        textBaseline: TextBaseline.alphabetic,
        children: [
          AppText('${_qty(line.qty)}x', style: TextStyle(fontSize: 14, color: colors.mutedForeground)),
          const SizedBox(width: 6),
          Expanded(child: AppText(line.description.localized(context), style: TextStyle(fontSize: 14, color: ink))),
          if (line.claimed) ...[
            const SizedBox(width: 6),
            NinjaBadge(variant: NinjaBadgeVariant.secondary, child: Text(l10n.payItemTaken)),
          ],
          const SizedBox(width: 8),
          AppText(money(line.total),
              style: TextStyle(fontSize: 14, color: ink, fontFeatures: const [FontFeature.tabularFigures()])),
        ],
      ),
    );
  }
}

class PayShareRow extends StatelessWidget {
  final PayShare share;
  final MoneyFormat money;

  /// The guest's own share in checkout: let it go (null while it goes)
  final VoidCallback? onCancel;

  /// A demo business's pretend checkout, opened again
  final VoidCallback? onContinue;
  final bool showContinue;

  const PayShareRow({super.key, required this.share, required this.money, this.onCancel, this.onContinue, this.showContinue = false});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final name = share.isMine
        ? l10n.payYou
        : (share.payerName ?? '').trim().isNotEmpty
            ? share.payerName!.trim()
            : l10n.payGuest;
    final row = Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Icon(share.isPaid ? LucideIcons.circleCheck : LucideIcons.clock,
              size: 16, color: share.isPaid ? NinjaColors.success : colors.mutedForeground),
          const SizedBox(width: 8),
          Expanded(child: AppText(name, style: TextStyle(fontSize: 14, color: colors.foreground))),
          if (!share.isPaid) ...[
            AppText(l10n.payPaying, style: TextStyle(fontSize: 12, color: colors.mutedForeground)),
            const SizedBox(width: 8),
          ],
          AppText(money(share.amount),
              style: TextStyle(fontSize: 14, color: colors.foreground, fontFeatures: const [FontFeature.tabularFigures()])),
        ],
      ),
    );
    if (!share.isMyPending) return row;
    final key = share.key!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        row,
        Padding(
          padding: const EdgeInsetsDirectional.only(start: 24, bottom: 4),
          child: Wrap(
            spacing: 8,
            runSpacing: 4,
            children: [
              if (showContinue)
                NinjaButton(
                  key: ValueKey('share-continue-$key'),
                  variant: NinjaButtonVariant.outline,
                  size: NinjaButtonSize.sm,
                  mainAxisSize: MainAxisSize.min,
                  onPress: onContinue,
                  prefix: const Icon(LucideIcons.externalLink),
                  child: Text(l10n.payContinueShare),
                ),
              NinjaButton(
                key: ValueKey('share-cancel-$key'),
                variant: NinjaButtonVariant.ghost,
                size: NinjaButtonSize.sm,
                mainAxisSize: MainAxisSize.min,
                onPress: onCancel,
                prefix: Icon(LucideIcons.x, color: colors.destructive),
                child: Text(l10n.payCancelShare, style: TextStyle(color: colors.destructive)),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class PayItemCheck extends StatelessWidget {
  final PayLine line;
  final MoneyFormat money;
  final bool checked;
  final VoidCallback? onToggle;

  const PayItemCheck({super.key, required this.line, required this.money, required this.checked, this.onToggle});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final disabled = onToggle == null;
    final details = line.details?.localized(context);
    final ink = disabled ? colors.mutedForeground : colors.foreground;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onToggle,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            Container(
              width: 22,
              height: 22,
              decoration: BoxDecoration(
                color: checked && !disabled ? colors.primary : null,
                border: Border.all(color: checked && !disabled ? colors.primary : colors.border, width: 1.5),
                borderRadius: BorderRadius.circular(6),
              ),
              child: checked && !disabled ? Icon(LucideIcons.check, size: 16, color: colors.primaryForeground) : null,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AppText('${_qty(line.qty)}x ${line.description.localized(context)}',
                      style: TextStyle(fontSize: 15, color: ink)),
                  if (details != null && details.isNotEmpty)
                    AppText(details, style: TextStyle(fontSize: 12, color: colors.mutedForeground)),
                ],
              ),
            ),
            const SizedBox(width: 8),
            if (line.claimed)
              NinjaBadge(variant: NinjaBadgeVariant.secondary, child: Text(l10n.payItemTaken))
            else
              AppText(money(line.share),
                  style: TextStyle(fontSize: 15, color: ink, fontFeatures: const [FontFeature.tabularFigures()])),
          ],
        ),
      ),
    );
  }
}

class PayStepper extends StatelessWidget {
  final String label;
  final String value;
  final VoidCallback? onMinus;
  final VoidCallback? onPlus;

  const PayStepper({super.key, required this.label, required this.value, this.onMinus, this.onPlus});

  @override
  Widget build(BuildContext context) {
    final colors = context.theme.colors;
    return Row(
      children: [
        Expanded(child: AppText(label, style: TextStyle(fontSize: 15, color: colors.foreground))),
        SizedBox.square(
          dimension: 40,
          child: NinjaButton.icon(variant: NinjaButtonVariant.outline, onPress: onMinus, child: const Icon(LucideIcons.minus)),
        ),
        SizedBox(
          width: 96,
          child: AppText(value,
              textAlign: TextAlign.center,
              style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: colors.foreground,
                  fontFeatures: const [FontFeature.tabularFigures()])),
        ),
        SizedBox.square(
          dimension: 40,
          child: NinjaButton.icon(variant: NinjaButtonVariant.outline, onPress: onPlus, child: const Icon(LucideIcons.plus)),
        ),
      ],
    );
  }
}

class PayCentered extends StatelessWidget {
  final String text;
  final bool strong;

  const PayCentered(this.text, {super.key, this.strong = false});

  @override
  Widget build(BuildContext context) {
    final colors = context.theme.colors;
    return AppText(
      text,
      textAlign: TextAlign.center,
      style: TextStyle(
        fontSize: strong ? 18 : 14,
        fontWeight: strong ? FontWeight.bold : FontWeight.normal,
        color: strong ? colors.foreground : colors.mutedForeground,
      ),
    );
  }
}

/// Why this bill cannot be paid from the phone right now
class PayWhyNot extends StatelessWidget {
  final String? why;

  const PayWhyNot({super.key, required this.why});

  @override
  Widget build(BuildContext context) {
    final text = payWhyText(AppLocalizations.of(context)!, why);
    if (text == null) return const SizedBox.shrink();
    final colors = context.theme.colors;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: colors.muted, borderRadius: BorderRadius.circular(12)),
      child: AppText(text, textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: colors.foreground)),
    );
  }
}

/// The server's reason a bill cannot be paid now, in the guest's words;
/// null for the reasons the guest is not told (the business takes no payments)
String? payWhyText(AppLocalizations l10n, String? why) => switch (why) {
      'closed' => l10n.payWhyClosed,
      'clock-running' => l10n.payWhyClockRunning,
      'empty' => l10n.payWhyEmpty,
      'paid' => l10n.payWhyPaid,
      'being-paid' => l10n.payWhyBeingPaid,
      _ => null,
    };
