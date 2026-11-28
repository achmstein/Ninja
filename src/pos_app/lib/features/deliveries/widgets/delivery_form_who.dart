part of 'delivery_form_dialog.dart';

/// The delivery form's who step, drawn from the form's own state
extension _WhoStep on _DeliveryFormState {
  /// A customer whose number holds the digits typed was tapped: the number and the name are theirs
  void _pickCaller(IdentityUser customer) {
    _name.text = customer.displayName;
    _phone.text = plainPhone(customer.phoneNumber);
  }

  /// Who the number is, said under it as it is typed: a customer with an
  /// account, the customers whose numbers hold its digits (a tap each),
  /// someone delivered to before, or a new caller
  Widget? _caller(BuildContext context, DeliveryFormState form, SaleCustomer? account) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    Widget line(IconData icon, String text, {Color? color, Color? fill, FontWeight? weight}) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(color: fill ?? theme.colors.muted, borderRadius: BorderRadius.circular(Sizes.radius)),
          child: Row(
            children: [
              Icon(icon, size: Sizes.iconSmall, color: color ?? theme.colors.mutedForeground),
              const SizedBox(width: 8),
              Expanded(
                child: Text(text, style: theme.type.detail.copyWith(color: color ?? theme.colors.mutedForeground, fontWeight: weight)),
              ),
            ],
          ),
        );

    if (account != null) {
      final green = AppColors.emerald(theme.colors.brightness);
      return line(
        FIcons.userRound,
        [if (account.name.isNotEmpty) account.name, l10n.deliveryKnownCustomer].join(' · '),
        color: green,
        fill: green.withValues(alpha: 0.1),
        weight: FontWeight.w600,
      );
    }
    if (form.suggestions.isNotEmpty) {
      return Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          border: Border.all(color: theme.colors.border),
          borderRadius: BorderRadius.circular(Sizes.radius),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (final (i, c) in form.suggestions.indexed) ...[
              if (i > 0) Divider(height: 1, color: theme.colors.border),
              FTappable(
                key: ValueKey(c.id),
                semanticsLabel: c.displayName,
                onPress: () => _pickCaller(c),
                child: Container(
                  constraints: const BoxConstraints(minHeight: 48),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  child: Row(
                    children: [
                      Icon(FIcons.userRound, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(c.displayName,
                            maxLines: 1, overflow: TextOverflow.ellipsis, style: theme.type.detail.copyWith(fontWeight: FontWeight.w600)),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        plainPhone(c.phoneNumber),
                        textDirection: TextDirection.ltr,
                        style: theme.type.detail
                            .copyWith(color: theme.colors.mutedForeground, fontFeatures: const [FontFeature.tabularFigures()]),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
      );
    }
    return switch (form.callerFor(_lookupPhone)) {
      DeliveryCaller.calledBefore => line(FIcons.history, l10n.deliveryCalledBefore, color: theme.colors.foreground, weight: FontWeight.w500),
      DeliveryCaller.newCaller => line(FIcons.plus, l10n.deliveryNewCaller),
      _ => null,
    };
  }

  /// A customer's earlier addresses, one tap each: the same address again is the commonest delivery there is
  Widget _knownAddresses(BuildContext context, DeliveryFormState form) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Icon(FIcons.history, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
            const SizedBox(width: 6),
            Text(l10n.deliveryKnownAddresses, style: muted),
          ],
        ),
        const SizedBox(height: 6),
        for (final a in form.known)
          Padding(
            key: ValueKey(a.identity),
            padding: const EdgeInsets.only(bottom: 8),
            child: FTappable(
              onPress: () => _pickKnown(a, form),
              builder: (context, states, child) => Container(
                constraints: const BoxConstraints(minHeight: 64),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  border: Border.all(color: theme.colors.border),
                  borderRadius: BorderRadius.circular(Sizes.radius),
                ),
                child: child,
              ),
              child: Row(
                children: [
                  Icon(FIcons.mapPin, size: Sizes.icon, color: theme.colors.mutedForeground),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          [
                            if ((a.label ?? '').isNotEmpty) a.label!,
                            _addressLine(l10n, a.address, a.building, a.floor, a.apartment),
                          ].join(' · '),
                          style: theme.type.detail.copyWith(fontWeight: FontWeight.w600),
                        ),
                        if ((a.directions ?? '').isNotEmpty)
                          Text('"${a.directions}"',
                              maxLines: 1, overflow: TextOverflow.ellipsis, style: muted.copyWith(fontStyle: FontStyle.italic)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Icon(FIcons.check, size: Sizes.iconSmall, color: theme.colors.primary),
                  const SizedBox(width: 4),
                  Text(l10n.deliverySameAddress,
                      style: theme.type.detail.copyWith(color: theme.colors.primary, fontWeight: FontWeight.w600)),
                ],
              ),
            ),
          ),
      ],
    );
  }

  /// Step one: the number first, as the call starts; a caller who had deliveries before is one tap away
  Widget _who(BuildContext context, DeliveryFormState form) {
    final l10n = AppLocalizations.of(context)!;
    final caller = _caller(context, form, _account(form));
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // The same box as every other in the form: its height and its text size
        _field(_phone, l10n.deliveryPhoneLabel,
            keyboard: TextInputType.phone,
            direction: TextDirection.ltr,
            autofocus: _phone.text.isEmpty,
            error: _triedWho && !_phoneOk ? l10n.deliveryPhoneInvalid : null,
            onSubmit: () => _toWhere(form)),
        if (caller != null) ...[const SizedBox(height: 8), caller],
        const SizedBox(height: 12),
        _field(_name, l10n.deliveryCustomerName,
            error: _triedWho && !_nameOk(form) ? l10n.deliveryNeedsName : null, onSubmit: () => _toWhere(form)),
        if (form.known.isNotEmpty) ...[
          const SizedBox(height: 16),
          _knownAddresses(context, form),
        ],
        const SizedBox(height: 16),
        form.known.isNotEmpty
            ? _bigButton(l10n.deliveryNewAddress, () => _toWhere(form), outline: true, prefix: const Icon(FIcons.plus))
            : _bigButton(l10n.deliveryNextTo(l10n.deliveryStepWhere), () => _toWhere(form), suffix: Icon(_forwardIcon(context))),
      ],
    );
  }
}
