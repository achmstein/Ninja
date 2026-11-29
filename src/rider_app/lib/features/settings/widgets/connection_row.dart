import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import '../../auth/sign_out.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import '../../../core/config/app_config.dart';
import 'package:ninja_app_core/tenant_connection.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/theme/text_styles.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/widgets/rider_sheet.dart';
import 'package:ninja_app_core/widgets/settings_list.dart';

/// Which business this phone is connected to, as a settings row, and the way out: a phone that
/// moves to another business (or was pointed at the wrong one) is signed out,
/// forgets what it cached, and starts over at the connect screen. A build
/// pinned to one stack has nothing to change and shows nothing.
class ConnectionRow extends ConsumerWidget {
  const ConnectionRow({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final connection = AppConfig.connection;
    if (AppConfig.isPinned || connection == null) return const SizedBox.shrink();
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;

    Future<void> change() async {
      final ok = await showRiderConfirm(
        context,
        title: l10n.changeBusiness,
        description: l10n.changeBusinessConfirm,
        actionLabel: l10n.changeBusiness,
        cancelLabel: l10n.cancel,
        destructive: true,
      );
      if (!ok) return;
      await signOutRider(ref);
      await forgetBranch();
      await forgetBrand();
      // The gate tears the app down and shows the connect screen
      await TenantConnection.clear();
    }

    // On a phone the button goes under the business, as the till lays it out
    return SettingsActionRow(
      title: connection.businessName.isEmpty ? l10n.connectedTo : connection.businessName,
      subtitle: connection.host,
      actions: [
        SizedBox(
          height: Sizes.control,
          child: FButton(
            variant: FButtonVariant.outline,
            mainAxisSize: MainAxisSize.min,
            onPress: change,
            child: Text(l10n.changeBusiness, style: theme.typography.base.forButton),
          ),
        ),
      ],
    );
  }
}
