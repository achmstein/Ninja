part of 'delivery_form_dialog.dart';

/// The delivery form's check step, drawn from the form's own state
extension _CheckStep on _DeliveryFormState {
  /// Step three: all of it on one screen, the rider to give it to, and Send
  Widget _check(BuildContext context, DeliveryFormState form) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final quote = form.quote;
    final reading = form.reading;
    final pinned = form.pinFor(_location.text) != null;
    // The other branches that deliver to this pin, and the one chosen while it
    // is still offered. None in a business with a call centre: its calls come
    // through the hotline (the server says so too; this covers an older answer)
    final alternatives = offeredAlternatives(quote, pinned: pinned, callCentre: ref.watch(featuresProvider.select((f) => f.callCentre)));
    final sending = keptSendTo(_sendTo, alternatives, pinned: pinned);
    final branches = ref.watch(allBranchesProvider).value;
    final zone = sending == null ? form.zone : null;
    final zones = quote?.zones ?? const <DeliveryZone>[];
    final minimum = sending?.minimumOrder ?? quote?.minimumOrder ?? 0;
    final fee = sending?.fee ?? quote?.fee ?? 0;
    final phone = normalizePhone(_phone.text, _country);
    final directions = _directions.text.trim();

    Widget row(List<Widget> children, VoidCallback onEdit) => Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: children)),
              FButton(
                variant: FButtonVariant.ghost,
                mainAxisSize: MainAxisSize.min,
                prefix: const Icon(FIcons.pencil),
                onPress: onEdit,
                child: Text(l10n.deliveryEdit),
              ),
            ],
          ),
        );

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          decoration: BoxDecoration(
            border: Border.all(color: theme.colors.border),
            borderRadius: BorderRadius.circular(Sizes.radius),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              row([
                Text(_shownName(form), style: theme.type.heading),
                Text(plainPhone(phone), textDirection: TextDirection.ltr, style: muted),
              ], () => _update(() => _step = DeliveryStep.who)),
              Divider(height: 1, color: theme.colors.border),
              row([
                if (zone != null) Text(zone.name.localized(context), style: muted.copyWith(fontWeight: FontWeight.w600)),
                Text(_street.text.trim(), style: theme.type.heading),
                if ([_building, _floor, _apartment].any((c) => c.text.trim().isNotEmpty))
                  Text(_addressLine(l10n, '', _building.text.trim(), _floor.text.trim(), _apartment.text.trim()), style: muted),
                if (directions.isNotEmpty) Text('"$directions"', style: muted.copyWith(fontStyle: FontStyle.italic)),
                const SizedBox(height: 4),
                PinQualityLabel(quality: pinned ? PinSource.of(_pinSource ?? PinSource.search, hasPin: true) : PinSource.none),
                if (!pinned && form.shareWaiting) Text(l10n.deliveryShareWaiting, style: muted),
              ], () => _update(() => _step = DeliveryStep.where)),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (zones.isNotEmpty && zone == null && sending == null)
          DeliveryWarning(
            text: l10n.deliveryNoAreaPicked,
            action: FButton(
              variant: FButtonVariant.outline,
              mainAxisSize: MainAxisSize.min,
              onPress: () => _update(() => _step = DeliveryStep.where),
              child: Text(l10n.deliveryPickArea),
            ),
          ),
        // Said, not refused: the cashier knows the streets and the regulars
        if (quote != null && !reading) ...[
          // A named area is delivered to wherever it is drawn: only a pin in none is out of reach
          if (pinned && !quote.inRange && sending == null && zone == null && !form.pinInOffArea) DeliveryWarning(text: outOfRangeWarning(l10n, quote)),
          if (sending == null && ((zone != null && !zone.on) || form.pinInOffArea)) DeliveryWarning(text: l10n.deliveryAreaOffNow),
          if (minimum > 0 && widget.itemsTotal < minimum) DeliveryWarning(text: l10n.deliveryUnderMinimum(money(context, minimum))),
        ],
        Row(
          children: [
            Expanded(
              child: Text(
                zone?.etaMinutes == null ? l10n.deliveryFee : '${l10n.deliveryFee} · ${l10n.deliveryAboutMinutes(zone!.etaMinutes!)}',
                style: muted,
              ),
            ),
            if (reading)
              const SizedBox.square(dimension: Sizes.iconSmall, child: FCircularProgress())
            else
              Text(fee > 0 ? money(context, fee) : l10n.deliveryFree,
                  style: theme.type.detail.copyWith(fontWeight: FontWeight.w600, fontFeatures: const [FontFeature.tabularFigures()])),
          ],
        ),
        if (!reading && alternatives.isNotEmpty) ...[
          const SizedBox(height: 12),
          NearerBranches(
            alternatives: alternatives,
            chosen: sending?.branchId,
            branchName: (id) => branchNameOf(branches, id, context),
            onChoose: (a) {
              _update(() => _sendTo = a);
              // Sent to another branch, the area picked here no longer holds
              if (a != null) _controller.pickZone(null);
            },
          ),
        ],
        if (sending == null) ...[
          const SizedBox(height: 12),
          DeliveryRiderChoice(value: _rider, onChange: (r) => _update(() => _rider = r)),
        ],
        const SizedBox(height: 16),
        _bigButton(
          sending != null ? l10n.deliverySaveSend(branchNameOf(branches, sending.branchId, context)) : l10n.deliverySave,
          reading ? null : () => _save(form),
        ),
      ],
    );
  }
}
