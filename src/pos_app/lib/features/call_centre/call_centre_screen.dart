import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/models/branch.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../core/brand/brand_provider.dart';
import '../../core/config/app_config.dart';
import '../../core/models/money.dart';
import '../../core/utils/bidi.dart';
import 'package:ninja_app_core/utils/phone.dart';
import '../../core/widgets/pos_dialog.dart';
import '../../l10n/app_localizations.dart';
import '../deliveries/models/delivery_order.dart';
import '../deliveries/widgets/address_search_field.dart';
import '../deliveries/widgets/area_picker_field.dart';
import '../deliveries/widgets/delivery_details.dart';
import '../deliveries/widgets/pin_quality.dart';
import '../orders/models/order.dart' show PinSource;
import '../sale/models/sale_delivery.dart';
import '../sale/models/sale_line.dart';
import 'call_centre_controller.dart';
import '../../core/theme/type_roles.dart';

part 'call_centre_screen_view.dart';

/// Enough digits to be worth looking the caller up
const _minPhoneDigits = 8;

/// The call centre's home: "next caller". Every sale starts from the caller,
/// not from a branch: their number (their account and the addresses any
/// branch delivered to before), then where it goes, which picks the branch
/// that delivers there (the agent may choose another), or a pickup at a
/// branch they name. The till then works as that branch for the one order.
class CallCentreScreen extends ConsumerStatefulWidget {
  const CallCentreScreen({super.key});

  @override
  ConsumerState<CallCentreScreen> createState() => _CallCentreScreenState();
}

class _CallCentreScreenState extends ConsumerState<CallCentreScreen> {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _street = TextEditingController();
  final _building = TextEditingController();
  final _floor = TextEditingController();
  final _apartment = TextEditingController();
  final _directions = TextEditingController();
  final _location = TextEditingController();
  Timer? _phonePause;
  bool _tried = false;

  /// The paused branch whose pick was tapped once
  int? _confirming;

  /// Where the point on the map came from: an earlier address's own, or a search
  PinSource? _pinSource;

  String get _country => ref.read(brandProvider).locale.country;
  CallCentreController get _controller => ref.read(callCentreControllerProvider.notifier);

  @override
  void initState() {
    super.initState();
    // Each call starts clean: nothing of the last caller is kept
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _controller.reset();
    });
    _phone.addListener(() {
      _phonePause?.cancel();
      final digits = phoneDigitCount(_phone.text);
      _phonePause = Timer(AppConfig.deliveryLookupDebounce,
          () => _controller.lookUp(digits >= _minPhoneDigits ? normalizePhone(_phone.text, _country) : ''));
      if (_tried) setState(() {});
    });
    for (final c in [_name, _street]) {
      c.addListener(() {
        if (_tried) setState(() {});
      });
    }
  }

  @override
  void dispose() {
    _phonePause?.cancel();
    for (final c in [_name, _phone, _street, _building, _floor, _apartment, _directions, _location]) {
      c.dispose();
    }
    super.dispose();
  }

  void _pickKnown(KnownAddress a) {
    _street.text = a.address;
    _building.text = a.building ?? '';
    _floor.text = a.floor ?? '';
    _apartment.text = a.apartment ?? '';
    _directions.text = a.directions ?? '';
    _location.text = a.latitude != null && a.longitude != null ? '${a.latitude}, ${a.longitude}' : '';
    _pinSource = a.pinSource;
    setState(() => _confirming = null);
    // With its point on the map the nearest branch is found; without one the agent picks
    unawaited(_controller.resolve(_location.text));
  }

  bool get _phoneOk => phoneDigitCount(_phone.text) >= _minPhoneDigits;

  SaleCustomer? _customer(CallCentreState call) {
    final account = call.customer;
    if (account != null) {
      return SaleCustomer(id: account.id, name: account.displayName, phone: account.phoneNumber, addedAtCounter: account.addedAtCounter);
    }
    final name = _name.text.trim();
    return name.isEmpty ? null : SaleCustomer(name: name, phone: normalizePhone(_phone.text, _country));
  }

  Future<void> _take({required int branchId, required bool delivery}) async {
    final call = ref.read(callCentreControllerProvider);
    setState(() => _tried = true);
    final customer = _customer(call);
    if (customer == null || !_phoneOk || (delivery && _street.text.trim().isEmpty)) return;
    final resolution = call.resolution;
    final pinned = resolution != null && call.resolvedFor == _location.text.trim() && resolution.pinned;
    // The named area, when the order goes to its own branch
    final zone = call.zone != null && call.zone!.branchId == branchId ? call.zone : null;
    await _controller.start(
      branchId: branchId,
      customer: customer,
      delivery: delivery
          ? SaleDelivery(
              address: _street.text.trim(),
              phone: normalizePhone(_phone.text, _country),
              building: _building.text.trim(),
              floor: _floor.text.trim(),
              apartment: _apartment.text.trim(),
              directions: _directions.text.trim(),
              location: _location.text.trim(),
              latitude: pinned ? resolution.latitude : null,
              longitude: pinned ? resolution.longitude : null,
              zone: zone == null ? null : SaleDeliveryZone.of(zone),
              pinSource: pinned ? (_pinSource == null || _pinSource == PinSource.none ? PinSource.search : _pinSource) : null,
            )
          : null,
    );
    if (mounted) context.go('/sale');
  }

  Future<void> _pickup(List<Branch> branches) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _tried = true);
    if (_customer(ref.read(callCentreControllerProvider)) == null || !_phoneOk) return;
    final branchId = await showPosDialog<int>(
      context,
      builder: (dialogContext) => DialogScroll(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(l10n.callCentrePickupAt, style: dialogContext.theme.type.title),
            const SizedBox(height: 12),
            for (final b in branches)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: SizedBox(
                  height: Sizes.control,
                  child: FButton(
                    variant: FButtonVariant.outline,
                    prefix: const Icon(FIcons.store),
                    onPress: () => Navigator.of(dialogContext, rootNavigator: true).pop(b.id),
                    child: Text(b.name.localized(dialogContext)),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
    if (branchId == null || !mounted) return;
    await _take(branchId: branchId, delivery: false);
  }

  @override
  Widget build(BuildContext context) => _screen(context);

}
