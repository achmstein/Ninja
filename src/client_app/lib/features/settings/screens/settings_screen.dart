import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/ui/ui.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/widgets/app_text.dart';
import '../providers/settings_provider.dart';
import '../../../core/brand/brand_provider.dart';
import '../widgets/update_profile_sheet.dart';
import '../widgets/change_password_sheet.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  @override
  Widget build(BuildContext context) {
    final settingsState = ref.watch(settingsProvider);
    final themeState = ref.watch(themeProvider);
    // A business that writes one language speaks it, with nothing to switch
    final oneLanguage = ref.watch(brandProvider.select((b) => b.locale.writesOneLanguage));
    final authState = ref.watch(authServiceProvider);
    final locale = ref.watch(localeProvider);
    final l10n = AppLocalizations.of(context)!;

    Widget section(String label, List<Widget> tiles) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [SectionLabel(label), TileGroup(children: tiles)],
        );

    return NinjaPage(
      title: l10n.settings,
      back: true,
      children: [
        section(l10n.notifications, [
          NinjaTile(
            icon: LucideIcons.bell,
            title: AppText(l10n.orderStatusUpdates),
            trailing: NinjaSwitch(
              value: settingsState.preferences.orderStatusUpdates,
              onChange: (value) => ref.read(settingsProvider.notifier).updateNotificationPreference(orderStatusUpdates: value),
            ),
          ),
          NinjaTile(
            icon: LucideIcons.tag,
            title: AppText(l10n.promotionsAndOffers),
            trailing: NinjaSwitch(
              value: settingsState.preferences.promotionsAndOffers,
              onChange: (value) => ref.read(settingsProvider.notifier).updateNotificationPreference(promotionsAndOffers: value),
            ),
          ),
        ]),
        section(l10n.appearance, [
          // The web's ThemeSwitch, inline: the chosen one on the liquid pill
          NinjaTile(
            icon: LucideIcons.palette,
            title: AppText(l10n.theme),
            trailing: _ThemeSegments(
              mode: themeState.themeMode,
              onChanged: (mode) => ref.read(themeProvider.notifier).setThemeMode(mode),
            ),
          ),
          // Two languages: the row states where it stands and flips on tap
          if (!oneLanguage)
            NinjaTile(
              icon: LucideIcons.globe,
              title: AppText(l10n.language),
              value: AppText(locale.languageCode == 'ar' ? l10n.arabic : l10n.english),
              onPress: () => ref.read(localeProvider.notifier).setLocale(Locale(locale.languageCode == 'ar' ? 'en' : 'ar')),
            ),
        ]),
        if (authState.isAuthenticated)
          section(l10n.account, [
            NinjaTile(icon: LucideIcons.user, title: AppText(l10n.updateProfile), onPress: () => _showUpdateProfileSheet(context, ref)),
            if (!authState.isSocialLogin)
              NinjaTile(icon: LucideIcons.lock, title: AppText(l10n.changePassword), onPress: () => _showChangePasswordSheet(context, ref)),
            NinjaTile(
              icon: LucideIcons.trash2,
              destructive: true,
              title: AppText(l10n.deleteAccount),
              onPress: () => _showDeleteAccountDialog(context, ref),
            ),
          ]),
      ],
    );
  }

  void _showUpdateProfileSheet(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final authState = ref.read(authServiceProvider);

    showNinjaSheet<dynamic>(
      context: context,
      padding: EdgeInsets.zero,
      builder: (sheetContext) => UpdateProfileSheet(
        ref: ref,
        l10n: l10n,
        currentName: authState.nameParts,
        onSuccess: () {
          Navigator.pop(sheetContext);
          showIsland(
            context: context,
            title: AppText(l10n.profileUpdatedSuccessfully),
            icon: const Icon(LucideIcons.circleCheck, color: NinjaColors.success),
          );
        },
      ),
    );
  }

  void _showChangePasswordSheet(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;

    showNinjaSheet<dynamic>(
      context: context,
      padding: EdgeInsets.zero,
      builder: (sheetContext) => ChangePasswordSheet(
        ref: ref,
        l10n: l10n,
        onSuccess: () {
          Navigator.pop(sheetContext);
          showIsland(
            context: context,
            title: AppText(l10n.passwordChangedSuccessfully),
            icon: const Icon(LucideIcons.circleCheck, color: NinjaColors.success),
          );
        },
      ),
    );
  }

  void _showDeleteAccountDialog(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    showNinjaSheet<dynamic>(
      context: context,
      builder: (dialogContext) => NinjaDialog(
        title: AppText(l10n.deleteAccountQuestion, style: TextStyle(fontWeight: FontWeight.bold)),
        body: AppText(l10n.cannotBeUndone),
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

              final success = await ref.read(settingsProvider.notifier).deleteAccount();

              if (success && context.mounted) {
                // Sign out after account deletion
                await ref.read(authServiceProvider.notifier).signOut();
                if (context.mounted) {
                  showIsland(
                    context: context,
                    title: AppText(l10n.accountDeletedSuccessfully),
                    icon: Icon(LucideIcons.check, color: NinjaColors.success),
                  );
                }
              } else if (context.mounted) {
                showIsland(
                  context: context,
                  title: AppText(l10n.failedToDeleteAccount),
                  icon: Icon(LucideIcons.circleX, color: context.theme.colors.destructive),
                );
              }
            },
            child: AppText(l10n.delete),
          ),
        ],
      ),
    );
  }
}

/// Light / dark / system as three icons, the current one filled: the web's
/// ThemeSwitch, inline on the row instead of behind a sheet
class _ThemeSegments extends StatelessWidget {
  final AppThemeMode mode;
  final ValueChanged<AppThemeMode> onChanged;

  const _ThemeSegments({required this.mode, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    // The small segment that sits at the end of a tile, the chosen one on the liquid pill
    return SizedBox(
      width: 132,
      child: Segment<AppThemeMode>(
        compact: true,
        value: mode,
        onChange: onChanged,
        options: const [
          (value: AppThemeMode.light, label: Icon(LucideIcons.sun)),
          (value: AppThemeMode.dark, label: Icon(LucideIcons.moon)),
          (value: AppThemeMode.system, label: Icon(LucideIcons.monitor)),
        ],
      ),
    );
  }
}
