import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import '../../../core/layout/breakpoints.dart';
import '../../../core/models/dates.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/network/network_status.dart';
import '../../../core/offline/offline_queue.dart';
import '../../../core/offline/offline_sale.dart';
import 'package:ninja_app_core/services/update_service.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/widgets/settings_list.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/theme/type_roles.dart';

/// The shared row with buttons, stacked by the till's own measure (a tablet
/// told it is a phone, or the other way round, is taken at its word)
class ActionRow extends StatelessWidget {
  final String title;
  final String? hint;
  final String? subtitle;
  final Color? subtitleColor;
  final List<Widget> actions;

  const ActionRow({super.key, required this.title, this.hint, this.subtitle, this.subtitleColor, required this.actions});

  @override
  Widget build(BuildContext context) => SettingsActionRow(
        title: title,
        hint: hint,
        subtitle: subtitle,
        subtitleColor: subtitleColor,
        actions: actions,
        stacked: context.isCompact,
      );
}

/// The build on this tablet and the newest one on the platform's download page
class UpdateRow extends ConsumerWidget {
  const UpdateRow({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final update = ref.watch(updateProvider);
    final notifier = ref.read(updateProvider.notifier);
    final installed = update.installedVersion;
    final status = switch (update.phase) {
      UpdatePhase.checking => l10n.updateChecking,
      UpdatePhase.downloading => l10n.updateDownloading((update.progress * 100).round()),
      UpdatePhase.ready => l10n.updateReady(update.available?.version ?? ''),
      UpdatePhase.installing => l10n.updateInstalling,
      UpdatePhase.needsPermission => l10n.updateNeedsPermission,
      UpdatePhase.failed => l10n.updateFailed,
      UpdatePhase.upToDate || UpdatePhase.idle => l10n.updateUpToDate,
    };
    final canInstall = update.phase == UpdatePhase.ready || update.phase == UpdatePhase.needsPermission;
    final busy = update.phase == UpdatePhase.checking || update.phase == UpdatePhase.downloading || update.phase == UpdatePhase.installing;

    return ActionRow(
      title: l10n.appVersion,
      hint: l10n.appVersionHint,
      subtitle: [if (installed != null) l10n.appVersionInstalled(installed, update.installedBuild ?? 0), status].join(' · '),
      subtitleColor: update.phase == UpdatePhase.failed ? theme.colors.destructive : null,
      actions: [
        SizedBox(
          height: Sizes.control,
          child: FButton(
            variant: canInstall ? null : FButtonVariant.outline,
            mainAxisSize: MainAxisSize.min,
            onPress: busy ? null : (canInstall ? notifier.install : notifier.check),
            prefix: Icon(canInstall ? FIcons.download : FIcons.refreshCw, size: Sizes.icon),
            child: Text(canInstall ? l10n.installUpdate : l10n.checkForUpdates, style: theme.type.button),
          ),
        ),
      ],
    );
  }
}

/// What was sold while the network was down, and what became of it
class OfflineSales extends ConsumerWidget {
  const OfflineSales({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final sales = ref.watch(offlineQueueProvider);
    final online = ref.watch(onlineProvider);
    final queued = sales.where((s) => s.status == OfflineSaleStatus.queued).length;
    const tabular = [FontFeature.tabularFigures()];

    Widget button(String label, VoidCallback onPress, {bool primary = false, Color? color}) => ConstrainedBox(
          constraints: const BoxConstraints(minHeight: Sizes.controlSmall),
          child: FButton(
            variant: primary ? null : FButtonVariant.outline,
            mainAxisSize: MainAxisSize.min,
            onPress: onPress,
            child: Text(label, style: theme.type.buttonSmall.copyWith(color: color)),
          ),
        );

    return SettingsSection(
      title: l10n.offlineSales,
      children: [
        if (sales.isEmpty)
          SettingsRow(title: l10n.nothingQueued, hint: l10n.offlineSalesHint)
        else ...[
          for (final sale in sales)
            if (sale.status == OfflineSaleStatus.failed)
              ActionRow(
                title: '${sale.provisionalReceiptNumber} · ${money(context, sale.total)}',
                subtitle: sale.error ?? l10n.somethingWentWrong,
                subtitleColor: theme.colors.destructive,
                actions: [
                  button(l10n.retrySync, () => ref.read(offlineQueueProvider.notifier).retry(sale.id)),
                  button(l10n.discardSale, () => ref.read(offlineQueueProvider.notifier).discard(sale.id), color: theme.colors.destructive),
                ],
              )
            else
              SettingsRow(
                title: '${sale.provisionalReceiptNumber} · ${money(context, sale.total)}',
                subtitle: formatDateTimeShort(context, sale.placedAt),
                trailing: Text(online ? l10n.syncingSales(1) : l10n.offlineQueued(1),
                    style: theme.type.detail.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular)),
              ),
          if (queued > 0 && online)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Align(
                alignment: AlignmentDirectional.centerEnd,
                child: button(l10n.retrySync, () => ref.read(offlineQueueProvider.notifier).drain(), primary: true),
              ),
            ),
        ],
      ],
    );
  }
}
