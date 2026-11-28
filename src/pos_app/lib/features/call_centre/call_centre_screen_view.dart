part of 'call_centre_screen.dart';

/// The call centre as drawn: the caller, their branches and what to send
extension _ViewPart on _CallCentreScreenState {
  Widget _screen(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final error = theme.type.detail.copyWith(color: theme.colors.destructive);
    final amber = AppColors.amber(theme.colors.brightness);
    final call = ref.watch(callCentreControllerProvider);
    final branches = ref.watch(branchProvider).branches;
    final resolution = call.resolvedFor == _location.text.trim() ? call.resolution : null;
    final chosen = resolution == null ? null : call.chosen;
    // The area the delivery goes to, picked by name or found by the point on the map
    final zone = chosen != null && call.zone?.branchId == chosen.branchId ? call.zone : null;

    String nameOf(int id) {
      for (final b in branches) {
        if (b.id == id) return b.name.localized(context);
      }
      return hashNumber(id);
    }

    Widget field(TextEditingController controller, String label, {String? hint, TextInputType? keyboard, TextDirection? direction}) =>
        FTextField(
          control: FTextFieldControl.managed(controller: controller),
          label: Text(label),
          hint: hint,
          keyboardType: keyboard,
          textDirection: direction,
        );

    Widget errorText(bool show, String text) =>
        _tried && show ? Padding(padding: const EdgeInsets.only(top: 4), child: Text(text, style: error)) : const SizedBox.shrink();

    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640),
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Row(
              children: [
                const Icon(FIcons.headset, size: Sizes.icon),
                const SizedBox(width: 8),
                Expanded(child: Text(l10n.callCentreNextCaller, style: theme.type.title)),
              ],
            ),
            const SizedBox(height: 4),
            Text(l10n.callCentreCallerHint, style: muted),
            const SizedBox(height: 16),
            field(_phone, l10n.deliveryPhoneLabel, keyboard: TextInputType.phone, direction: TextDirection.ltr),
            errorText(!_phoneOk, l10n.deliveryPhoneInvalid),
            const SizedBox(height: 12),
            // An account brings its name; a caller without one says theirs
            if (call.customer != null)
              Row(
                children: [
                  Icon(FIcons.userCheck, size: Sizes.iconSmall, color: theme.colors.primary),
                  const SizedBox(width: 6),
                  Expanded(child: Text(call.customer!.displayName, style: theme.type.heading)),
                ],
              )
            else ...[
              field(_name, l10n.deliveryCustomerName),
              errorText(_name.text.trim().isEmpty, l10n.deliveryNeedsName),
            ],
            if (call.known.isNotEmpty) ...[
              const SizedBox(height: 12),
              Text(l10n.deliveryKnownAddresses, style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
              const SizedBox(height: 6),
              for (final a in call.known)
                Padding(
                  key: ValueKey(a.identity),
                  padding: const EdgeInsets.only(bottom: 6),
                  child: FTappable(
                    onPress: () => _update(() => _pickKnown(a)),
                    builder: (context, states, child) => Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        border: Border.all(color: a.address == _street.text.trim() ? theme.colors.primary : theme.colors.border),
                        borderRadius: BorderRadius.circular(Sizes.radius),
                      ),
                      child: child,
                    ),
                    child: Row(
                      children: [
                        Icon(FIcons.mapPin, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            [
                              if ((a.label ?? '').isNotEmpty) a.label!,
                              a.address,
                              if ((a.building ?? '').isNotEmpty) '${l10n.deliveryBuilding} ${a.building}',
                            ].join(l10n.listSeparator),
                            style: theme.type.detail,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
            // The area the caller names, where the branches keep a list of them: picking one
            // picks its branch and its fee, with no point on the map needed
            if (call.zones.isNotEmpty) ...[
              const SizedBox(height: 12),
              AreaChoice(
                zones: call.zones,
                picked: zone,
                branchName: nameOf,
                onPick: (picked) {
                  _update(() => _confirming = null);
                  _controller.pickZone(picked);
                },
              ),
            ],
            // What a caller says first is the street or a landmark: a pick fills the location and
            // finds the branch at once, and the street when it is still empty. With Google Maps on
            if (ref.watch(brandProvider.select((b) => b.addressSearch))) ...[
              const SizedBox(height: 4),
              AddressSearchField(
                onPick: (place) {
                  _location.text = place.locationText;
                  _pinSource = PinSource.search;
                  if (_street.text.trim().isEmpty && place.address != null) _street.text = place.address!;
                  _update(() => _confirming = null);
                  _controller.resolve(_location.text);
                },
              ),
            ],
            const SizedBox(height: 12),
            field(_street, l10n.deliveryStreetLabel),
            errorText(_street.text.trim().isEmpty && chosen != null, l10n.deliveryNeedsStreet),
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: field(_building, l10n.deliveryBuildingLabel)),
                const SizedBox(width: 8),
                Expanded(child: field(_floor, l10n.deliveryFloorLabel)),
                const SizedBox(width: 8),
                Expanded(child: field(_apartment, l10n.deliveryApartmentLabel)),
              ],
            ),
            const SizedBox(height: 12),
            field(_directions, l10n.deliveryDirectionsLabel, hint: l10n.deliveryDirectionsHint),
            const SizedBox(height: 12),
            // On the map or not: a search pick or an earlier address put it there, and it can be taken off
            if (_location.text.trim().isEmpty)
              const Align(alignment: AlignmentDirectional.centerStart, child: PinQualityLabel(quality: PinSource.none))
            else
              Row(
                children: [
                  PinQualityLabel(quality: _pinSource == null || _pinSource == PinSource.none ? PinSource.search : _pinSource!),
                  const SizedBox(width: 4),
                  FTappable(
                    semanticsLabel: l10n.callCentreOffMap,
                    onPress: () {
                      _location.clear();
                      _pinSource = null;
                      _update(() => _confirming = null);
                      _controller.resolve('');
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(6),
                      child: Icon(FIcons.x, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                    ),
                  ),
                ],
              ),
            const SizedBox(height: 8),
            if (call.resolving)
              const Align(
                alignment: AlignmentDirectional.centerStart,
                child: SizedBox.square(dimension: Sizes.iconSmall, child: FCircularProgress()),
              )
            else if (call.resolveFailed) ...[
              Text(l10n.callCentreBranchesNotChecked, style: muted),
              const SizedBox(height: 8),
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: FButton(
                  variant: FButtonVariant.secondary,
                  mainAxisSize: MainAxisSize.min,
                  onPress: () => _controller.resolve(_location.text),
                  child: Text(l10n.retry),
                ),
              ),
            ] else if (resolution != null && zone != null && chosen != null)
              // The area says the branch: what it asks there, on one line
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: Icon(FIcons.circleCheck, size: Sizes.iconSmall, color: theme.colors.primary),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      [
                        l10n.callCentreBranchFee(nameOf(chosen.branchId), zone.fee > 0 ? money(context, zone.fee) : l10n.deliveryFree),
                        if (zone.minimumOrder > 0) l10n.deliveryAreaMinimum(money(context, zone.minimumOrder)),
                        if (zone.etaMinutes != null) l10n.deliveryAboutMinutes(zone.etaMinutes!),
                      ].join(' · '),
                      style: theme.type.detail.copyWith(fontWeight: FontWeight.w500),
                    ),
                  ),
                ],
              )
            else if (resolution != null) ...[
              if (resolution.offers.isEmpty)
                Text(l10n.callCentreNoBranch, style: muted.copyWith(color: amber))
              else ...[
                // The map chose nothing: the agent hears the area and knows the branch
                if (resolution.byHand) ...[
                  Text(
                    resolution.pinned
                        ? l10n.callCentreOutsideAreas
                        : ref.watch(brandProvider.select((b) => b.addressSearch))
                            ? l10n.callCentrePickBranchSearch
                            : l10n.callCentrePickBranch,
                    style: resolution.pinned ? muted.copyWith(color: amber) : muted,
                  ),
                  const SizedBox(height: 8),
                ],
                for (final b in resolution.offers)
                  Padding(
                    key: ValueKey(b.branchId),
                    padding: const EdgeInsets.only(bottom: 8),
                    child: FTappable(
                      onPress: () {
                        // A paused branch stopped its customers' orders: the agent is asked once more
                        if (b.paused && _confirming != b.branchId && chosen?.branchId != b.branchId) {
                          _update(() => _confirming = b.branchId);
                          return;
                        }
                        _update(() => _confirming = null);
                        _controller.choose(b);
                      },
                      builder: (context, states, child) => Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: chosen?.branchId == b.branchId ? theme.colors.primary.withValues(alpha: 0.06) : null,
                          border: Border.all(color: chosen?.branchId == b.branchId ? theme.colors.primary : theme.colors.border),
                          borderRadius: BorderRadius.circular(Sizes.radius),
                        ),
                        child: child,
                      ),
                      child: Row(
                        children: [
                          Icon(chosen?.branchId == b.branchId ? FIcons.circleCheck : FIcons.store, size: Sizes.iconSmall),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text.rich(
                              TextSpan(children: [
                                TextSpan(
                                  text: _confirming == b.branchId
                                      ? l10n.deliverySendToPaused(nameOf(b.branchId))
                                      : resolution.byHand
                                          ? l10n.callCentreBranchFee(
                                              nameOf(b.branchId),
                                              b.fee > 0 ? money(context, b.fee) : l10n.deliveryFree,
                                            )
                                          : l10n.callCentreBranchFor(
                                              nameOf(b.branchId),
                                              distanceLabel(l10n, b.distanceMeters),
                                              b.fee > 0 ? money(context, b.fee) : l10n.deliveryFree,
                                            ),
                                ),
                                if (b.paused && _confirming != b.branchId)
                                  TextSpan(text: ' · ${l10n.deliveryBranchPaused}', style: TextStyle(color: amber, fontWeight: FontWeight.w600)),
                              ]),
                              style: theme.type.detail,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ],
            const SizedBox(height: 16),
            if (chosen != null)
              SizedBox(
                height: Sizes.controlLarge,
                child: FButton(
                  prefix: const Icon(FIcons.bike),
                  onPress: () => _take(branchId: chosen.branchId, delivery: true),
                  // A long branch name is wider than a phone: as part of the
                  // button's row the words shorten instead of running over
                  child: Flexible(
                    child: Text(l10n.callCentreTakeAt(nameOf(chosen.branchId)),
                        maxLines: 1, overflow: TextOverflow.ellipsis, style: theme.type.mainAction),
                  ),
                ),
              ),
            const SizedBox(height: 8),
            SizedBox(
              height: Sizes.control,
              child: FButton(
                variant: FButtonVariant.outline,
                prefix: const Icon(FIcons.shoppingBag),
                onPress: branches.isEmpty ? null : () => _pickup(branches),
                child: Text(l10n.callCentrePickupAt),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
