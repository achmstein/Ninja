import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/theme/type_roles.dart';
import '../../../l10n/app_localizations.dart';

/// The open bills' header: the places toggle (none without places), the
/// title, then a new sale, a named tab (here only when there are no places to
/// open one from), the receipts, finding a customer (with tabs or points to
/// find them for) and what is out of stock. On a tablet one row, the worded
/// buttons as wide as their words; on a phone ([compact]) the buttons go on a
/// row of their own under the title and stretch over what the icons leave.
class FloorHeader extends StatelessWidget {
  final bool compact;
  final bool placesOpen;

  /// No places: a cloud kitchen, whose till is the open bills and the counter
  final bool noPlaces;
  final bool canFindCustomer;
  final VoidCallback onTogglePlaces;
  final VoidCallback onNewSale;
  final VoidCallback onNewTab;
  final VoidCallback onReceipts;
  final VoidCallback onFindCustomer;
  final VoidCallback onAvailability;

  const FloorHeader({
    super.key,
    required this.compact,
    required this.placesOpen,
    required this.noPlaces,
    required this.canFindCustomer,
    required this.onTogglePlaces,
    required this.onNewSale,
    required this.onNewTab,
    required this.onReceipts,
    required this.onFindCustomer,
    required this.onAvailability,
  });

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final rtl = Directionality.of(context) == TextDirection.rtl;

    final toggle = SizedBox.square(
      dimension: Sizes.controlSmall,
      child: FButton.icon(
        variant: FButtonVariant.ghost,
        onPress: onTogglePlaces,
        child: Icon(
          // Lucide's panel icons do not mirror with the text direction (the
          // arrows do), so pick the side by hand: the places list sits at the
          // start, which is the right in Arabic
          placesOpen
              ? (rtl ? FIcons.panelRightClose : FIcons.panelLeftClose)
              : (rtl ? FIcons.panelRightOpen : FIcons.panelLeftOpen),
          size: Sizes.icon,
          color: theme.colors.mutedForeground,
        ),
      ),
    );
    final title = Text(l10n.openBills, style: theme.type.title);
    Widget saleButton({bool stretch = false}) => SizedBox(
          height: Sizes.control,
          child: FButton(
            mainAxisSize: stretch ? MainAxisSize.max : MainAxisSize.min,
            onPress: onNewSale,
            prefix: const Icon(FIcons.shoppingCart, size: Sizes.icon),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(l10n.newSale, style: theme.type.button),
            ),
          ),
        );
    Widget tabButton({bool stretch = false}) => SizedBox(
          height: Sizes.control,
          child: FButton(
            variant: FButtonVariant.outline,
            mainAxisSize: stretch ? MainAxisSize.max : MainAxisSize.min,
            onPress: onNewTab,
            prefix: const Icon(FIcons.plus, size: Sizes.icon),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Text(l10n.newTab, style: theme.type.button),
            ),
          ),
        );
    Widget iconButton(IconData icon, VoidCallback onPress) => SizedBox.square(
          dimension: Sizes.control,
          child: FButton.icon(
            variant: FButtonVariant.outline,
            onPress: onPress,
            child: Icon(icon, size: Sizes.icon),
          ),
        );
    final receipts = iconButton(FIcons.receiptText, onReceipts);
    // The customer who walked in only to pay their tab: search, then their card, no sale
    final findCustomer = iconButton(FIcons.idCard, onFindCustomer);
    final availability = iconButton(FIcons.packageCheck, onAvailability);

    if (!compact) {
      return Row(
        children: [
          if (!noPlaces) toggle,
          if (!noPlaces) const SizedBox(width: 8),
          title,
          const Spacer(),
          saleButton(),
          if (noPlaces) ...[
            const SizedBox(width: 8),
            tabButton(),
          ],
          const SizedBox(width: 8),
          receipts,
          const SizedBox(width: 8),
          if (canFindCustomer) ...[
            findCustomer,
            const SizedBox(width: 8),
          ],
          availability,
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            if (!noPlaces) toggle,
            if (!noPlaces) const SizedBox(width: 8),
            Expanded(child: title),
          ],
        ),
        const SizedBox(height: 12),
        if (noPlaces) ...[
          // Two worded buttons and three icons are more than one row holds
          Row(
            children: [
              Expanded(child: saleButton(stretch: true)),
              const SizedBox(width: 8),
              Expanded(child: tabButton(stretch: true)),
            ],
          ),
          const SizedBox(height: 8),
          Row(children: [receipts, const SizedBox(width: 8), findCustomer, const SizedBox(width: 8), availability]),
        ] else
          Row(
            children: [
              Expanded(child: saleButton(stretch: true)),
              const SizedBox(width: 8),
              receipts,
              const SizedBox(width: 8),
              findCustomer,
              const SizedBox(width: 8),
              availability,
            ],
          ),
      ],
    );
  }
}
