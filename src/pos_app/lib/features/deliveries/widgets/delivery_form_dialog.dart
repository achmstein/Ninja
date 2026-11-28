import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/models/money.dart';
import '../../../core/services/branch_names.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/utils/phone.dart';
import '../../../core/utils/whatsapp.dart';
import '../../../core/widgets/pos_dialog.dart';
import '../../../l10n/app_localizations.dart';
import '../../customers/dialogs/app_link_dialog.dart' show customerOrigin;
import '../../customers/data/customer_search_repository.dart' show IdentityUser;
import '../../orders/models/order.dart' show PinSource;
import '../../sale/models/sale_delivery.dart';
import '../../sale/models/sale_line.dart';
import '../models/delivery_order.dart';
import '../providers/delivery_form_controller.dart';
import 'address_search_field.dart';
import 'area_picker_field.dart';
import 'delivery_details.dart';
import 'pin_quality.dart';
import '../../../core/theme/type_roles.dart';
import 'delivery_form_parts.dart';

part 'delivery_form_who.dart';
part 'delivery_form_where.dart';
part 'delivery_form_check.dart';

/// The delivery a cashier took down, and who it is for: the account found
/// (or already on the sale), else the name the caller gave
typedef DeliveryFormResult = ({SaleDelivery delivery, SaleCustomer customer});

/// A delivery the till takes over the phone, in the order the call goes.
/// First the number: a caller who had deliveries before is found by it, with
/// their name when they have an account, and an earlier address is one tap
/// to the last step; who the number is (a customer, someone delivered to
/// before, a new caller) is said under it as it is typed. A sale that already
/// says who it is for opens on the next step, with that customer's addresses
/// at its top. Then, for a new address, where it goes: the branch's
/// named area (which sets the fee) and the street, building, floor and flat
/// as the caller says them, whatever Google knows. A pin on the map is an
/// extra for the rider, folded away with the directions, and never changes
/// the area; Ask for their location sends the caller a link on WhatsApp, and
/// the point their phone shares comes into the form while it is open (or
/// reaches the order after it is placed). Last, everything on one screen: the fee, anything to watch out
/// for, a nearer branch that could make it, and the rider to give it to.
Future<DeliveryFormResult?> showDeliveryFormDialog(
  BuildContext context, {
  SaleDelivery? initial,
  SaleCustomer? customer,
  required double itemsTotal,
}) =>
    showPosDialog<DeliveryFormResult>(
      context,
      size: DialogSize.lg,
      builder: (_) => _DeliveryForm(initial: initial, customer: customer, itemsTotal: itemsTotal),
    );

class _DeliveryForm extends ConsumerStatefulWidget {
  final SaleDelivery? initial;
  final SaleCustomer? customer;
  final double itemsTotal;

  const _DeliveryForm({this.initial, this.customer, required this.itemsTotal});

  @override
  ConsumerState<_DeliveryForm> createState() => _DeliveryFormState();
}

class _DeliveryFormState extends ConsumerState<_DeliveryForm> {
  late final _name = TextEditingController(text: widget.customer?.name ?? '');
  late final _phone = TextEditingController(text: widget.initial?.phone ?? widget.customer?.phone ?? '');
  late final _street = TextEditingController(text: widget.initial?.address ?? '');
  late final _building = TextEditingController(text: widget.initial?.building ?? '');
  late final _floor = TextEditingController(text: widget.initial?.floor ?? '');
  late final _apartment = TextEditingController(text: widget.initial?.apartment ?? '');
  late final _directions = TextEditingController(text: widget.initial?.directions ?? '');
  late final _location = TextEditingController(text: widget.initial?.location ?? '');

  /// Changing a delivery already made opens on its last step: everything is there to look over.
  /// The sale already says who it is for, number and all: nobody is asked twice, the form opens on where
  late DeliveryStep _step = firstDeliveryStep(
    changing: widget.initial != null,
    customerName: widget.customer?.name,
    customerPhone: widget.customer?.phone,
  );

  /// Opened past the first step, for a customer the sale already had: their addresses are offered on the second
  late final bool _cameWithCustomer;

  /// The name the field holds because the number is an account's: it goes when the number is no longer theirs
  String? _filledName;

  /// A step's mistakes show once its Next was pressed, and then as they are put right
  bool _triedWho = false;
  bool _triedWhere = false;

  /// Directions and the pin are folded away until wanted (or already filled)
  late bool _more = (widget.initial?.directions ?? '').isNotEmpty || (widget.initial?.location ?? '').isNotEmpty;

  /// The branch nearer the caller the cashier chose to send it to
  late DeliveryAlternative? _sendTo = widget.initial?.sendTo;

  /// The rider picked while the call is on; null gives it later
  late SaleDeliveryRider? _rider = widget.initial?.rider;

  /// Where the pin in [_location] came from: an earlier address's own
  /// source, a map search, or the caller sharing it; null with no pin or an
  /// older sale's pin whose source was never said
  late PinSource? _pinSource = widget.initial?.pinSource;

  /// For the step builders in the part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  String get _country => ref.read(brandProvider).locale.country;
  bool get _hasAccount => (widget.customer?.id ?? '').isNotEmpty;
  DeliveryFormController get _controller => ref.read(deliveryFormControllerProvider.notifier);

  String get _lookupPhone => phoneDigitCount(_phone.text) >= minDeliveryPhoneDigits ? normalizePhone(_phone.text, _country) : '';

  @override
  void initState() {
    super.initState();
    _cameWithCustomer = _step == DeliveryStep.where;
    // Once this build is over: what the form knows may not change while the screen is being built
    unawaited(Future.microtask(_start));
    // The account's name stands in the empty field until the cashier types another
    ref.listenManual(deliveryFormControllerProvider.select((f) => f.account), (before, account) {
      if (!mounted || _hasAccount) return;
      final theirs = _name.text.trim().isEmpty || _name.text == _filledName;
      if (account != null) {
        if (theirs) _name.text = account.displayName;
        _filledName = _name.text == account.displayName ? account.displayName : null;
      } else {
        if (_filledName != null && theirs) _name.clear();
        _filledName = null;
      }
    });
    _location.addListener(() => _controller.locationChanged(_location.text));
    // The caller shared: their point is the pin, said as coordinates like any other
    ref.listenManual(deliveryFormControllerProvider.select((f) => f.shared), (before, shared) {
      if (shared == null || before != null || !mounted) return;
      setState(() {
        _location.text = '${shared.latitude}, ${shared.longitude}';
        _pinSource = PinSource.shared;
        _more = true;
      });
    });
    _phone.addListener(() {
      _controller.phoneChanged(
          customerUserId: widget.customer?.id, normalizedPhone: _lookupPhone, typed: _phone.text, country: _country);
      // Who the number is follows every digit
      setState(() {});
    });
    for (final c in [_name, _street]) {
      c.addListener(() {
        if (_triedWho || _triedWhere) setState(() {});
      });
    }
  }

  /// What the form asks as it opens: the branch's terms, the customer's
  /// earlier addresses, whose number it is, and a location link still out
  void _start() {
    if (!mounted) return;
    // The terms (and any pin already there) at once, then on every new text
    final area = widget.initial?.zoneId == null ? null : widget.initial!.zone;
    _controller.locationChanged(
      _location.text,
      debounce: Duration.zero,
      // The area the sale already goes to stays picked; the branch's answer brings it up to date
      startWith: area == null
          ? null
          : DeliveryZone(
              zoneId: area.id,
              branchId: 0,
              name: area.name,
              fee: area.fee,
              minimumOrder: area.minimumOrder,
              etaMinutes: area.etaMinutes,
            ),
    );
    unawaited(_controller.lookUpKnown(customerUserId: widget.customer?.id, normalizedPhone: _lookupPhone));
    if (!_hasAccount) unawaited(_controller.lookUpCaller(typed: _phone.text, normalizedPhone: _lookupPhone, country: _country));
    // A link sent for this delivery before the form was closed still brings the caller's point
    final token = widget.initial?.locationShareToken;
    if (token != null && widget.initial?.pinSource != PinSource.shared) _controller.watchShare(token);
  }

  @override
  void dispose() {
    for (final c in [_name, _phone, _street, _building, _floor, _apartment, _directions, _location]) {
      c.dispose();
    }
    super.dispose();
  }

  /// Who it is for: the account on the sale, else the one the number belongs to
  SaleCustomer? _account(DeliveryFormState form) {
    if (_hasAccount) return widget.customer;
    final found = form.account;
    if (found == null) return null;
    return SaleCustomer(id: found.id, name: found.displayName, phone: found.phoneNumber, addedAtCounter: found.addedAtCounter);
  }

  /// The name shown: typed, else the account's
  String _shownName(DeliveryFormState form) => _name.text.trim().isNotEmpty ? _name.text.trim() : _account(form)?.name ?? '';

  bool _nameOk(DeliveryFormState form) => _account(form) != null || _name.text.trim().isNotEmpty;
  bool get _phoneOk => phoneDigitCount(_phone.text) >= minDeliveryPhoneDigits;
  bool get _streetOk => _street.text.trim().isNotEmpty;

  void _toWhere(DeliveryFormState form) {
    setState(() {
      _triedWho = true;
      if (_phoneOk && _nameOk(form)) _step = DeliveryStep.where;
    });
  }

  void _toCheck() {
    setState(() {
      _triedWhere = true;
      if (_streetOk) _step = DeliveryStep.check;
    });
  }

  void _pickKnown(KnownAddress a, DeliveryFormState form) {
    _street.text = a.address;
    _building.text = a.building ?? '';
    _floor.text = a.floor ?? '';
    _apartment.text = a.apartment ?? '';
    _directions.text = a.directions ?? '';
    if (_phone.text.trim().isEmpty) _phone.text = a.phone ?? '';
    // Its pin as coordinates, which reads back as the same pin
    _location.text = a.hasPin ? '${a.latitude}, ${a.longitude}' : '';
    _pinSource = a.hasPin ? a.pinSource : null;
    _sendTo = null;
    // Another address altogether: its own pin says the area again
    _controller.pickZone(null);
    setState(() {
      _triedWho = true;
      if (_phoneOk && _nameOk(form)) _step = DeliveryStep.check;
    });
  }

  void _save(DeliveryFormState form) {
    if (form.reading) return;
    if (!_phoneOk || !_nameOk(form)) return setState(() => _step = DeliveryStep.who);
    if (!_streetOk) return setState(() => _step = DeliveryStep.where);
    // The pin of the very text in the field, never one an earlier text answered
    final pin = form.pinFor(_location.text);
    final sending = keptSendTo(_sendTo, form.quote?.alternatives ?? const [], pinned: pin != null);
    // An area is this branch's own: an order sent to another branch has none
    final zone = sending == null ? form.zone : null;
    final phone = normalizePhone(_phone.text, _country);
    final account = _account(form);
    Navigator.of(context, rootNavigator: true).pop<DeliveryFormResult>((
      delivery: SaleDelivery(
        address: _street.text.trim(),
        phone: phone,
        building: _building.text.trim(),
        floor: _floor.text.trim(),
        apartment: _apartment.text.trim(),
        directions: _directions.text.trim(),
        location: _location.text.trim(),
        latitude: pin?.latitude,
        longitude: pin?.longitude,
        sendTo: sending,
        zone: zone == null ? null : SaleDeliveryZone.of(zone),
        // Another branch's riders are its own: one picked here never follows the order there
        rider: sending == null ? _rider : null,
        pinSource: pin == null ? null : _pinSource,
        // Placed with the order, a location the caller shares later still reaches it
        locationShareToken: form.shareToken,
      ),
      customer: account == null
          ? SaleCustomer(name: _name.text.trim(), phone: phone)
          : SaleCustomer(id: account.id, name: _shownName(form), phone: account.phone, addedAtCounter: account.addedAtCounter),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final form = ref.watch(deliveryFormControllerProvider);
    final quote = form.quote;

    // The branch's own answer says whether it delivers at all
    final Widget body;
    if (quote != null && !quote.delivers) {
      body = SaidLine(text: l10n.deliveryNotHere);
    } else if (quote == null && form.quoteFailed) {
      body = Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SaidLine(text: l10n.deliveryTermsUnknown),
          FButton(
            variant: FButtonVariant.outline,
            mainAxisSize: MainAxisSize.min,
            onPress: () => unawaited(_controller.readLocation(_location.text)),
            child: Text(l10n.retry),
          ),
        ],
      );
    } else if (quote == null) {
      body = const Padding(padding: EdgeInsets.all(24), child: Center(child: FCircularProgress()));
    } else {
      body = switch (_step) {
        DeliveryStep.who => _who(context, form),
        DeliveryStep.where => _where(context, form),
        DeliveryStep.check => _check(context, form),
      };
    }

    return DialogScroll(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(FIcons.bike, size: Sizes.icon),
              const SizedBox(width: 8),
              Expanded(child: Text(l10n.deliveryFormTitle, style: theme.type.title)),
            ],
          ),
          const SizedBox(height: 12),
          DeliveryStepBar(
            step: _step,
            done: {
              DeliveryStep.who: _name.text.trim().isNotEmpty ? _name.text.trim() : showPhone(_phone.text.trim()),
              DeliveryStep.where: [
                if (form.zone != null) form.zone!.name.localized(context),
                if (_street.text.trim().isNotEmpty) _street.text.trim(),
              ].join(l10n.listSeparator),
            },
            onGo: (step) => setState(() => _step = step),
          ),
          const SizedBox(height: 16),
          body,
        ],
      ),
    );
  }

  Widget _field(TextEditingController controller, String label,
          {String? hint, TextInputType? keyboard, TextDirection? direction, bool autofocus = false, String? error, VoidCallback? onSubmit}) =>
      Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          FTextField(
            control: FTextFieldControl.managed(controller: controller),
            label: Text(label),
            hint: hint,
            keyboardType: keyboard,
            textDirection: direction,
            autofocus: autofocus,
            onSubmit: onSubmit == null ? null : (_) => onSubmit(),
          ),
          if (error != null)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(error, style: context.theme.type.detail.copyWith(color: context.theme.colors.destructive)),
            ),
        ],
      );

  Widget _bigButton(String text, VoidCallback? onPress, {bool outline = false, Widget? prefix, Widget? suffix}) => SizedBox(
        height: Sizes.controlLarge,
        child: FButton(
          variant: outline ? FButtonVariant.outline : null,
          onPress: onPress,
          prefix: prefix,
          suffix: suffix,
          // A long branch name is wider than a phone's dialog: the words shorten instead of running over
          child: Flexible(
            child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.theme.type.mainAction),
          ),
        ),
      );

}

/// The street, then building, floor and flat, on one line in the till's words
String _addressLine(AppLocalizations l10n, String street, String? building, String? floor, String? apartment) => [
      if (street.isNotEmpty) street,
      if ((building ?? '').isNotEmpty) '${l10n.deliveryBuilding} $building',
      if ((floor ?? '').isNotEmpty) '${l10n.deliveryFloor} $floor',
      if ((apartment ?? '').isNotEmpty) '${l10n.deliveryApartment} $apartment',
    ].join(l10n.listSeparator);

/// The arrow that points on to the next step, whichever way the language reads
IconData _forwardIcon(BuildContext context) => FIcons.arrowRight;
