part of 'delivery_form_dialog.dart';

/// The delivery form's where step, drawn from the form's own state
extension _WhereStep on _DeliveryFormState {
  /// Step two: the area (its fee) and the street as the caller says it; directions and the pin folded away
  Widget _where(BuildContext context, DeliveryFormState form) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final quote = form.quote;
    final zones = quote?.zones ?? const <DeliveryZone>[];
    final pinned = form.pinFor(_location.text) != null;
    final pinZone = form.pinZone;
    void pick(DeliveryZone? zone) {
      if (zone != null) _update(() => _sendTo = null);
      _controller.pickZone(zone);
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // The sale already said who it is for, so the first step was passed over: their addresses are offered here
        if (_cameWithCustomer && form.known.isNotEmpty) ...[
          _knownAddresses(context, form),
          const SizedBox(height: 8),
        ],
        if (zones.isNotEmpty) ...[
          AreaChoice(zones: zones, picked: form.zone, onPick: pick),
          const SizedBox(height: 12),
        ],
        _field(_street, l10n.deliveryStreetLabel,
            autofocus: zones.isEmpty && _street.text.isEmpty, error: _triedWhere && !_streetOk ? l10n.deliveryNeedsStreet : null),
        const SizedBox(height: 12),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: _field(_building, l10n.deliveryBuildingLabel)),
            const SizedBox(width: 8),
            Expanded(child: _field(_floor, l10n.deliveryFloorLabel)),
            const SizedBox(width: 8),
            Expanded(child: _field(_apartment, l10n.deliveryApartmentLabel)),
          ],
        ),
        const SizedBox(height: 12),
        _shareLocation(context, form),
        const SizedBox(height: 8),
        if (!_more)
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: FButton(
              variant: FButtonVariant.ghost,
              mainAxisSize: MainAxisSize.min,
              prefix: const Icon(FIcons.chevronDown),
              onPress: () => _update(() => _more = true),
              // Wider than a phone's dialog in one line: the words shorten instead of running over
              child: Flexible(child: Text(l10n.deliveryMoreForRider, maxLines: 1, overflow: TextOverflow.ellipsis)),
            ),
          )
        else
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              border: Border.all(color: theme.colors.border),
              borderRadius: BorderRadius.circular(Sizes.radius),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _field(_directions, l10n.deliveryDirectionsLabel, hint: l10n.deliveryDirectionsHint),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Icon(FIcons.mapPinned, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                    const SizedBox(width: 6),
                    Expanded(child: Text(l10n.deliveryPinLabel, style: muted)),
                  ],
                ),
                const SizedBox(height: 6),
                // A pin for the rider: it never fills in the area, and the street only when it is empty
                if (ref.watch(brandProvider.select((b) => b.addressSearch)))
                  AddressSearchField(
                    onPick: (place) {
                      _pinSource = PinSource.search;
                      _location.text = place.locationText;
                      if (_street.text.trim().isEmpty && place.address != null) _street.text = place.address!;
                    },
                  ),
                const SizedBox(height: 6),
                if (form.reading && _location.text.trim().isNotEmpty)
                  Row(
                    children: [
                      const SizedBox.square(dimension: Sizes.iconSmall, child: FCircularProgress()),
                      const SizedBox(width: 6),
                      Text(l10n.deliveryLocationReading, style: muted),
                    ],
                  )
                else if (pinned)
                  Row(
                    children: [
                      Icon(FIcons.mapPin, size: Sizes.iconSmall, color: theme.colors.foreground),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          l10n.deliveryLocationFound(quote?.distanceMeters == null ? '' : distanceLabel(l10n, quote!.distanceMeters!)),
                          style: theme.type.detail,
                        ),
                      ),
                      FButton(
                        variant: FButtonVariant.ghost,
                        mainAxisSize: MainAxisSize.min,
                        onPress: () {
                          _pinSource = null;
                          _location.clear();
                        },
                        child: Text(l10n.deliveryPinRemove),
                      ),
                    ],
                  )
                else if (_location.text.trim().isNotEmpty && form.quoteFailed)
                  Text(l10n.deliveryLocationNotChecked, style: muted)
                else
                  Text(l10n.deliveryPinOptional, style: muted),
              ],
            ),
          ),
        if (pinZone != null) ...[
          const SizedBox(height: 12),
          DeliveryWarning(
            text: l10n.deliveryPinInOtherArea(pinZone.name.localized(context)),
            action: FButton(
              variant: FButtonVariant.outline,
              mainAxisSize: MainAxisSize.min,
              onPress: () => pick(pinZone),
              child: Text(l10n.deliveryUseArea(pinZone.name.localized(context))),
            ),
          ),
        ],
        const SizedBox(height: 16),
        Row(
          children: [
            SizedBox(
              height: Sizes.controlLarge,
              width: Sizes.controlLarge,
              child: Semantics(
                label: l10n.goBack,
                button: true,
                child: FButton.icon(
                  variant: FButtonVariant.outline,
                  onPress: () => _update(() => _step = DeliveryStep.who),
                  child: Icon(FIcons.arrowLeft),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(child: _bigButton(l10n.deliveryNextTo(l10n.deliveryStepCheck), _toCheck, suffix: Icon(_forwardIcon(context)))),
          ],
        ),
      ],
    );
  }

  /// Sends the caller the location link on WhatsApp: the one already waiting,
  /// else a new one (the first, or after the last expired)
  Future<void> _askLocation() async {
    final l10n = AppLocalizations.of(context)!;
    final form = ref.read(deliveryFormControllerProvider);
    final token = form.shareWaiting ? form.shareToken : (await _controller.makeShareLink())?.token;
    if (token == null || !mounted) return;
    final url = LocationShareLink(token, DateTime.now()).url(customerOrigin(ref));
    await openOrSay(context, whatsAppLink(_phone.text, country: _country, text: l10n.deliveryShareMessage(url.toString())),
        l10n.couldNotOpenWhatsApp);
  }

  /// The caller's own point, asked for over WhatsApp: the button, then
  /// waiting (with Send again), then received
  Widget _shareLocation(BuildContext context, DeliveryFormState form) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    if (_pinSource == PinSource.shared && _location.text.trim().isNotEmpty) {
      final green = AppColors.emerald(theme.colors.brightness);
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: green.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(Sizes.radius)),
        child: Row(
          children: [
            Icon(FIcons.circleCheck, size: Sizes.icon, color: green),
            const SizedBox(width: 8),
            Expanded(child: Text(l10n.deliveryShareReceived, style: theme.type.detail.copyWith(color: green, fontWeight: FontWeight.w600))),
          ],
        ),
      );
    }
    if (form.shareWaiting) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(border: Border.all(color: theme.colors.border), borderRadius: BorderRadius.circular(Sizes.radius)),
        child: Row(
          children: [
            const SizedBox.square(dimension: Sizes.iconSmall, child: FCircularProgress()),
            const SizedBox(width: 8),
            Expanded(child: Text(l10n.deliveryShareWaiting, style: theme.type.detail)),
            FButton(
              variant: FButtonVariant.ghost,
              mainAxisSize: MainAxisSize.min,
              prefix: const Icon(FIcons.send),
              onPress: () => unawaited(_askLocation()),
              child: Text(l10n.deliveryShareSendAgain),
            ),
          ],
        ),
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _bigButton(
          l10n.deliveryAskLocation,
          form.shareMaking ? null : () => unawaited(_askLocation()),
          outline: true,
          prefix: form.shareMaking
              ? const SizedBox.square(dimension: Sizes.iconSmall, child: FCircularProgress())
              : const Icon(FIcons.mapPinHouse),
        ),
        const SizedBox(height: 4),
        if (form.shareFailed)
          Text(l10n.deliveryShareFailed, style: theme.type.detail.copyWith(color: theme.colors.destructive))
        else if (form.shareExpired)
          Text(l10n.deliveryShareExpired, style: theme.type.detail.copyWith(color: AppColors.amber(theme.colors.brightness)))
        else
          Text(l10n.deliveryAskLocationHint, style: muted),
      ],
    );
  }
}
