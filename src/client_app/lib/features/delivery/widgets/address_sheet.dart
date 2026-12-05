import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../models/delivery_address.dart';
import '../providers/delivery_providers.dart';
import 'pin_map_screen.dart';
import 'address_form.dart';

/// A language's list comma: ", " in English, "، " in Arabic
String listSeparator(BuildContext context) => Localizations.localeOf(context).languageCode == 'ar' ? '، ' : ', ';

/// An address on one line in the customer's language: "Tahrir St · Bldg 12, Floor 3"
String addressLineOf(BuildContext context, DeliveryAddress address) {
  final l10n = AppLocalizations.of(context)!;
  return address.line(
    building: l10n.deliveryBuildingShort,
    floor: l10n.deliveryFloorShort,
    apartment: l10n.deliveryApartmentShort,
    separator: listSeparator(context),
  );
}

/// The address as a row shows it: its name over the whole address, or its
/// street over the rest of it, never the street twice ([DeliveryAddress.row])
({String title, String line}) addressRowOf(BuildContext context, DeliveryAddress address) {
  final l10n = AppLocalizations.of(context)!;
  return address.row(
    name: shownLabel(address.label, home: l10n.deliveryLabelHome, work: l10n.deliveryLabelWork),
    building: l10n.deliveryBuildingShort,
    floor: l10n.deliveryFloorShort,
    apartment: l10n.deliveryApartmentShort,
    separator: listSeparator(context),
  );
}

/// Where the order is brought: the customer's saved addresses, one tap to
/// pick (client_web's address-sheet.tsx). A new one is the delivery apps'
/// way: the whole screen a map to put the pin on the door ([pickPinOnMap]),
/// then this sheet for the words that find it. Opened from the tray, and from
/// the You page's "My addresses" ([manage]: picking one there edits it rather
/// than choosing it). From the tray, a customer with none goes straight to the map.
Future<void> showAddressSheet(BuildContext context, {bool manage = false}) async {
  PinnedPoint? pin;
  final saved = ProviderScope.containerOf(context).read(myAddressesProvider);
  if (!manage && saved.hasValue && saved.value!.isEmpty) {
    pin = await pickPinOnMap(context);
    if (pin == null || !context.mounted) return;
  }
  await showNinjaSheet<void>(
    context: context,
    padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
    builder: (_) => _AddressSheet(manage: manage, firstPin: pin),
  );
}

class _AddressSheet extends ConsumerStatefulWidget {
  final bool manage;

  /// The pin of a new address put on the map before the sheet opened
  final PinnedPoint? firstPin;

  const _AddressSheet({required this.manage, this.firstPin});

  @override
  ConsumerState<_AddressSheet> createState() => _AddressSheetState();
}

class _AddressSheetState extends ConsumerState<_AddressSheet> {
  /// The details, for a new address (its pin put on the map) or one being changed; unset shows the list
  late ({DeliveryAddress? address, PinnedPoint? pin})? _editing = widget.firstPin == null ? null : (address: null, pin: widget.firstPin);

  /// The map was opened on its own for a customer found to have none
  bool _mapOpened = false;

  /// A new address: the map first, then its details here; back from the map leaves the list as it was
  Future<void> _addNew({bool closeIfNone = false}) async {
    final pin = await pickPinOnMap(context);
    if (!mounted) return;
    if (pin == null) {
      if (closeIfNone) Navigator.of(context).pop();
      return;
    }
    setState(() => _editing = (address: null, pin: pin));
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final saved = ref.watch(myAddressesProvider);
    final chosen = ref.watch(deliveryChoiceProvider).address;
    final list = saved.value ?? const <DeliveryAddress>[];
    final empty = saved.hasValue && list.isEmpty;
    // A customer with none goes straight to the map, from the tray: here when that was only known once the sheet was open
    if (empty && !widget.manage && _editing == null && !_mapOpened) {
      _mapOpened = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _addNew(closeIfNone: true);
      });
    }
    final form = _editing;
    final title = form == null
        ? (widget.manage ? l10n.myAddresses : l10n.deliveryAddressTitle)
        : form.address == null
        ? l10n.deliveryNewAddress
        : l10n.deliveryEditAddress;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
          child: AppText(
            title,
            style: context.localeText(theme.typography.headline.copyWith(fontWeight: FontWeight.w800, color: theme.colors.foreground)),
          ),
        ),
        if (form != null)
          AddressForm(
            key: ValueKey(form.address?.id ?? 'new'),
            initial: form.address,
            pin: form.pin,
            onDone: (address) {
              if (widget.manage) {
                setState(() => _editing = null);
                return;
              }
              if (address != null) {
                ref.read(deliveryChoiceProvider.notifier).setAddress(address);
                nudgeOrder();
              }
              Navigator.of(context).pop();
            },
          )
        else ...[
          if (saved.isLoading && !saved.hasValue)
            SizedBox(
              height: 96,
              child: Center(
                child: SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2, color: theme.colors.mutedForeground),
                ),
              ),
            )
          else
            for (final address in list)
              _AddressRow(
                address: address,
                selected: !widget.manage && chosen != null && chosen.sameAs(address),
                manage: widget.manage,
                onTap: () {
                  if (widget.manage) {
                    setState(() => _editing = (address: address, pin: null));
                    return;
                  }
                  ref.read(deliveryChoiceProvider.notifier).setAddress(address);
                  nudgeOrder();
                  Navigator.of(context).pop();
                },
              ),
          if (widget.manage && empty)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 16),
              child: AppText(
                l10n.myAddressesEmpty,
                style: context.localeText(theme.typography.note.copyWith(color: theme.colors.mutedForeground)),
              ),
            ),
          Pressable(
            onTap: _addNew,
            child: SizedBox(
              height: 56,
              child: Row(
                children: [
                  const SizedBox(width: 16),
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: theme.colors.primary, shape: BoxShape.circle),
                    child: Icon(LucideIcons.plus, size: 20, color: theme.colors.primaryForeground),
                  ),
                  const SizedBox(width: 12),
                  AppText(
                    l10n.deliveryNewAddress,
                    style: context.localeText(theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: theme.colors.foreground)),
                  ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _AddressRow extends StatelessWidget {
  final DeliveryAddress address;
  final bool selected;
  final bool manage;
  final VoidCallback onTap;

  const _AddressRow({required this.address, required this.selected, required this.manage, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final icon = switch (labelKind(address.label)) {
      LabelKind.home => LucideIcons.house,
      LabelKind.work => LucideIcons.briefcase,
      LabelKind.other => LucideIcons.mapPin,
    };
    final row = addressRowOf(context, address);
    return Semantics(
      selected: selected,
      button: true,
      child: Pressable(
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 64),
          margin: const EdgeInsets.only(bottom: 6),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(color: selected ? theme.colors.muted : null, borderRadius: BorderRadius.circular(20)),
          child: Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(color: selected ? theme.colors.background : theme.colors.muted, shape: BoxShape.circle),
                child: Icon(icon, size: 20, color: theme.colors.foreground),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      row.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.localeText(
                        theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: theme.colors.foreground),
                      ),
                    ),
                    // Only when there is more to say than the line above already does
                    if (row.line.isNotEmpty)
                      AppText(
                        row.line,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.caption.copyWith(color: theme.colors.mutedForeground)),
                      ),
                  ],
                ),
              ),
              if (selected)
                Icon(LucideIcons.check, size: 20, color: theme.colors.foreground)
              else if (manage)
                Icon(
                  Directionality.of(context) == TextDirection.rtl ? LucideIcons.chevronLeft : LucideIcons.chevronRight,
                  size: 16,
                  color: theme.colors.mutedForeground,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
