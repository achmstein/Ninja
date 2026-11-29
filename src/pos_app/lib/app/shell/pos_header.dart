import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import '../../l10n/app_localizations.dart';
import '../../core/auth/auth_service.dart';
import '../../features/auth/cashier_roster.dart';
import '../../features/auth/pin_dialogs.dart';
import 'package:ninja_app_core/providers/locale_provider.dart';
import '../../features/shifts/widgets/shift_chip.dart';
import '../../features/shifts/widgets/trading_chip.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../core/layout/breakpoints.dart';
import 'branch_switcher.dart';
import 'compact_status_chips.dart';
import '../../features/offline/offline_chip.dart';
import '../../features/sending/sending_chip.dart';
import '../../core/theme/type_roles.dart';

/// The single app-chrome row: brand + branch on the start side, drawer
/// shift status on the end side. Language, theme and sign-out are a
/// shift's worth of taps apart in practice, so they live behind the
/// settings menu instead of spending header width all day. All targets
/// ≥ 48 dp for gloved, hurried fingers — menu rows included.
class PosHeader extends ConsumerStatefulWidget {
  const PosHeader({super.key});

  @override
  ConsumerState<PosHeader> createState() => _PosHeaderState();
}

class _PosHeaderState extends ConsumerState<PosHeader> with SingleTickerProviderStateMixin {
  late final FPopoverController _menu = FPopoverController(vsync: this);

  @override
  void dispose() {
    _menu.dispose();
    super.dispose();
  }

  /// Picking a row closes the menu first, like shadcn's DropdownMenu
  void _pick(VoidCallback action) {
    _menu.hide();
    action();
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final locale = ref.watch(localeProvider);
    final themeState = ref.watch(themeProvider);
    final isDark = themeState.resolveBrightness(context) == Brightness.dark;

    final rowStyle = theme.type.body;
    // The names the sign-in screen offers, kept current while someone is here
    ref.watch(cashierRosterKeeperProvider);

    // A phone has no room for four chips that say what they are: each keeps
    // its sign and loses its words (pos_web's `max-sm:`)
    final compact = context.isCompact;

    return Container(
      height: Sizes.header,
      padding: EdgeInsets.symmetric(horizontal: compact ? 8 : 12),
      decoration: BoxDecoration(
        color: theme.colors.background,
        border: Border(bottom: BorderSide(color: theme.colors.border)),
      ),
      child: Row(
        children: [
          // The brand takes what the chips leave, so a long business or
          // branch name is cut short instead of pushing them off the edge
          const Expanded(
            child: Align(alignment: AlignmentDirectional.centerStart, child: BranchSwitcher()),
          ),
          const SendingChip(),
          const OfflineChip(),
          // Whether customers can order and reserve, and the switches for it
          if (compact) const CompactTradingChip() else const TradingChip(),
          const SizedBox(width: 4),
          if (compact) const CompactShiftChip() else const ShiftChip(),
          const SizedBox(width: 4),
          FPopoverMenu(
            control: FPopoverControl.managed(controller: _menu),
            menuAnchor: AlignmentDirectional.topEnd,
            childAnchor: AlignmentDirectional.bottomEnd,
            menu: [
              FItemGroup(
                children: [
                  // Two languages, two themes: each row states where it
                  // stands and flips on tap — no submenu to chase on a
                  // touchscreen
                  FItem(
                    prefix: const Icon(FIcons.languages, size: Sizes.icon),
                    title: Text(l10n.language, style: rowStyle),
                    suffix: Text(
                      locale.languageCode == 'ar' ? 'العربية' : 'English',
                      style: rowStyle.copyWith(color: theme.colors.mutedForeground),
                    ),
                    onPress: () => _pick(ref.read(localeProvider.notifier).toggleLocale),
                  ),
                  FItem(
                    prefix: Icon(isDark ? FIcons.moon : FIcons.sun, size: Sizes.icon),
                    title: Text(l10n.theme, style: rowStyle),
                    suffix: Text(
                      isDark ? l10n.themeDark : l10n.themeLight,
                      style: rowStyle.copyWith(color: theme.colors.mutedForeground),
                    ),
                    onPress: () => _pick(() => ref.read(themeProvider.notifier).setThemeMode(
                          isDark ? AppThemeMode.light : AppThemeMode.dark,
                        )),
                  ),
                  FItem(
                    prefix: const Icon(FIcons.printer, size: Sizes.icon),
                    title: Text(l10n.settings, style: rowStyle),
                    onPress: () => _pick(() => context.go('/settings')),
                  ),
                ],
              ),
              // The till changes hands here: Switch cashier signs out to the
              // names on the sign-in screen, where the next one taps theirs
              // and types their PIN; Set my PIN is where they choose it, after
              // their password
              FItemGroup(
                children: [
                  FItem(
                    prefix: const Icon(FIcons.users, size: Sizes.icon),
                    title: Text(l10n.switchCashier, style: rowStyle),
                    onPress: () => _pick(ref.read(authServiceProvider.notifier).signOut),
                  ),
                  FItem(
                    prefix: const Icon(FIcons.keyRound, size: Sizes.icon),
                    title: Text(l10n.setMyPin, style: rowStyle),
                    onPress: () => _pick(() => showChoosePin(context)),
                  ),
                ],
              ),
              FItemGroup(
                children: [
                  FItem(
                    prefix: Icon(FIcons.logOut, size: Sizes.icon, color: theme.colors.destructive),
                    title: Text(
                      l10n.signOut,
                      style: rowStyle.copyWith(color: theme.colors.destructive),
                    ),
                    onPress: () => _pick(ref.read(authServiceProvider.notifier).signOut),
                  ),
                ],
              ),
            ],
            builder: (context, controller, _) => SizedBox.square(
              dimension: Sizes.control,
              child: FButton.icon(
                variant: FButtonVariant.ghost,
                onPress: controller.toggle,
                child: const Icon(FIcons.settings, size: Sizes.icon),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
