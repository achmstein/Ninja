part of 'place_panel.dart';

/// The place panel as drawn: the place, its clock or hold, and what can be done with it
extension _ViewPart on _PlacePanelState {
  Widget _screen(BuildContext context) {
    // A place is reserved only where the business takes bookings
    final reservations = ref.watch(featuresProvider.select((f) => f.reservations));
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final placesState = ref.watch(placesProvider);
    final room = placesState.places.where((r) => r.id == widget.placeId).firstOrNull;
    final session = placesState.openStays.where((s) => s.placeId == widget.placeId && s.isRunning).firstOrNull;
    final reservation = ref.read(placesProvider.notifier).reservationHolding(widget.placeId);
    if (room == null) return const SizedBox(height: 120);
    // With the clock off, a place that kept its tariff from a bigger plan is a plain table here
    final timed = room.isTimed && ref.watch(featuresProvider).timeBilling;

    final now = DateTime.now();
    final active = session != null && session.isRunning;
    // A party seated on their reservation at a plain table: theirs until the till clears it
    final seated = active ? null : room.seatedReservation;
    final reserved = !active && seated == null && reservation != null;
    final maintenance = room.status == PlaceStatus.outOfService;
    final amber = AppColors.amber(theme.colors.brightness);
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    const tabular = [FontFeature.tabularFigures()];
    final playIcon = Transform.flip(flipX: rtl, child: const Icon(FIcons.play, size: Sizes.icon));
    final dot = switch (room.status) {
      PlaceStatus.available => AppColors.successColor,
      PlaceStatus.occupied => AppColors.red500,
      PlaceStatus.held => AppColors.amber500,
      PlaceStatus.outOfService => AppColors.gray400,
    };

    Widget circle(IconData icon, Color color, Color bg) => Container(
          width: 64,
          height: 64,
          decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
          child: Icon(icon, size: Sizes.iconNav, color: color),
        );

    Widget bigButton(String label, {required VoidCallback? onPress, FButtonVariant? variant, Widget? icon}) => SizedBox(
          height: Sizes.control,
          child: FButton(
            variant: variant,
            onPress: onPress,
            prefix: icon,
            child: Text(label, style: theme.type.button),
          ),
        );

    final Widget body;
    if (active) {
      final elapsed = session.elapsedSeconds(now);
      final used = session.usedOptions(now);
      final billed = session.billedHours;
      // The running session's bill, for the jump to it
      final ticket = (ref.watch(openTicketsProvider).value ?? const []).where((t) => t.sessionId == session.id).firstOrNull;
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(formatClock(elapsed),
              textAlign: TextAlign.center,
              style: theme.type.figure.copyWith(letterSpacing: 4)),
          if (used.isNotEmpty && session.hasOptions) ...[
            const SizedBox(height: 4),
            Text(
              used.map((o) => '${o.name.localized(context)} ${formatClock(session.optionSeconds(o.code, now))}').join('    '),
              textAlign: TextAlign.center,
              style: muted.copyWith(fontFeatures: tabular),
            ),
          ],
          if (session.hasOptions) ...[
            const SizedBox(height: 16),
            RateOptionToggle(
              options: session.options,
              value: session.currentOptionCode,
              disabled: _busy,
              onChange: (code) {
                if (code != session.currentOptionCode) _confirmOption(session, code);
              },
            ),
          ],
          const SizedBox(height: 16),
          // Who is in the room: the owner starred, members removable, and
          // a dashed chip to add the next one
          Wrap(
            alignment: WrapAlignment.center,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final member in session.members)
                Container(
                  // As tall as the Add customer button beside it
                  constraints: const BoxConstraints(minHeight: Sizes.controlSmall),
                  padding: EdgeInsetsDirectional.fromSTEB(12, 6, member.isOwner ? 12 : 4, 6),
                  decoration: BoxDecoration(border: Border.all(color: theme.colors.border), borderRadius: BorderRadius.circular(Sizes.radius)),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(member.isOwner ? FIcons.star : FIcons.user, size: Sizes.iconSmall, color: member.isOwner ? AppColors.amber500 : null),
                      const SizedBox(width: 6),
                      FTappable(
                        onPress: () => showCustomerCard(context, id: member.customerId, name: member.customerName ?? ''),
                        child: Text((member.customerName ?? '').isNotEmpty ? member.customerName! : l10n.walkIn, style: theme.type.detail),
                      ),
                      if (!member.isOwner) ...[
                        const SizedBox(width: 4),
                        SizedBox.square(
                          dimension: Sizes.controlSmall,
                          child: FButton.icon(
                            variant: FButtonVariant.ghost,
                            onPress: _busy ? null : () => _guarded((a) => a.removeMember(session.id, member.customerId)),
                            child: Icon(FIcons.x, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              if (session.members.isEmpty && (session.customerName ?? '').isNotEmpty)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(FIcons.user, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                    const SizedBox(width: 4),
                    Text(session.customerName!, style: muted),
                  ],
                ),
              ConstrainedBox(
                constraints: const BoxConstraints(minHeight: Sizes.controlSmall),
                child: FButton(
                  variant: FButtonVariant.outline,
                  mainAxisSize: MainAxisSize.min,
                  onPress: _busy ? null : () => _pickCustomer(session: session, assign: false),
                  prefix: Icon(FIcons.userPlus, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                  child: Text(l10n.addCustomer, style: theme.type.buttonSmall.copyWith(color: theme.colors.mutedForeground)),
                ),
              ),
            ],
          ),
          // Billed hours in quarter-hour steps; hidden until the first
          // quarter lands, like the admin panel
          if (billed > 0) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(border: Border.all(color: theme.colors.border), borderRadius: BorderRadius.circular(Sizes.radiusCard)),
              child: Column(
                children: [
                  for (final c in session.costs)
                    if (c.hours > 0)
                      Row(children: [
                        Text(session.hasOptions ? c.optionName.localized(context) : l10n.time, style: muted),
                        const Spacer(),
                        Text(l10n.billedHoursFormat(hoursText(c.hours)), style: theme.type.detail.copyWith(fontFeatures: tabular)),
                      ]),
                  const FDivider(),
                  Row(children: [
                    Text(l10n.billedHours, style: theme.type.detail.copyWith(fontWeight: FontWeight.w600)),
                    const Spacer(),
                    Text(l10n.billedHoursFormat(hoursText(billed)), style: theme.type.detail.copyWith(fontWeight: FontWeight.w600, fontFeatures: tabular)),
                  ]),
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),
          if (ticket != null) ...[
            bigButton(
              '${l10n.openTicketAction} · ${money(context, ticket.total)}',
              variant: FButtonVariant.outline,
              icon: const Icon(FIcons.receipt, size: Sizes.icon),
              onPress: () {
                _close();
                // The room's bill opens as the order screen, as it does from the bills
                context.go(billRoute(ticket.id, label: ticket.label));
              },
            ),
            const SizedBox(height: 8),
          ],
          bigButton(l10n.endSessionButton,
              variant: FButtonVariant.destructive, icon: const Icon(FIcons.square, size: Sizes.icon), onPress: _busy ? null : () => _confirmEnd(session)),
          const SizedBox(height: 4),
          SizedBox(
            height: Sizes.control,
            child: FButton(
              variant: FButtonVariant.ghost,
              onPress: _busy ? null : () => _confirmCancel(session: session),
              prefix: Icon(FIcons.x, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
              child: Text(l10n.cancelSessionButton, style: theme.type.button.copyWith(color: theme.colors.mutedForeground)),
            ),
          ),
        ],
      );
    } else if (seated != null) {
      final who = (seated.customerName ?? '').isNotEmpty ? seated.customerName! : l10n.table;
      final party = seated.partySize != null ? ' · ${l10n.partyOf(seated.partySize!)}' : '';
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(child: circle(FIcons.users, AppColors.sky500, AppColors.sky500.withValues(alpha: 0.1))),
          const SizedBox(height: 12),
          Text(l10n.partySeated, textAlign: TextAlign.center, style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(FIcons.user, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
              const SizedBox(width: 4),
              Text('$who$party', style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
            ],
          ),
          if (seated.seatedAt != null) ...[
            const SizedBox(height: 4),
            Text(l10n.seatedSince(formatTime(context, seated.seatedAt!)),
                textAlign: TextAlign.center, style: muted.copyWith(fontFeatures: tabular)),
          ],
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: bigButton(l10n.openTicketAction,
                    variant: FButtonVariant.outline,
                    icon: const Icon(FIcons.receipt, size: Sizes.icon),
                    onPress: _busy ? null : () => Navigator.of(context, rootNavigator: true).pop(PlacePanelOutcome.bill)),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: bigButton(l10n.partyLeft,
                    icon: Transform.flip(flipX: rtl, child: const Icon(FIcons.logOut, size: Sizes.icon)),
                    onPress: _busy ? null : () => _partyLeft(seated)),
              ),
            ],
          ),
        ],
      );
    } else if (reserved) {
      final expiresIn = reservation.secondsUntilExpiry(now);
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(child: circle(FIcons.clock, AppColors.amber500, AppColors.amber500.withValues(alpha: 0.1))),
          const SizedBox(height: 12),
          Text(timed ? l10n.readyToStart : l10n.statusReserved,
              textAlign: TextAlign.center, style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
          const SizedBox(height: 8),
          if ((reservation.customerName ?? '').isNotEmpty)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(FIcons.user, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                const SizedBox(width: 4),
                Text(reservation.customerName!, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
              ],
            )
          else
            Center(
              child: SizedBox(
                height: Sizes.control,
                child: FButton(
                  variant: FButtonVariant.outline,
                  mainAxisSize: MainAxisSize.min,
                  onPress: _busy ? null : () => _pickCustomer(reservation: reservation, assign: true),
                  prefix: const Icon(FIcons.userPlus, size: Sizes.iconSmall),
                  child: Text(l10n.assignCustomer, style: theme.type.button),
                ),
              ),
            ),
          if (expiresIn != null) ...[
            const SizedBox(height: 8),
            Text(l10n.expiresIn(formatCountdown(expiresIn)),
                textAlign: TextAlign.center, style: theme.type.detail.copyWith(color: amber, fontFeatures: tabular)),
          ],
          // The customer asked for the clock to start the moment the counter
          // confirms the reservation, at the rate they picked: one tap does both
          if (reservation.startOnConfirm) ...[
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(FIcons.timerReset, size: Sizes.iconSmall, color: theme.colors.mutedForeground),
                const SizedBox(width: 6),
                Text(l10n.startsOnConfirm, style: muted),
                if (reservation.requestedOptionName != null) ...[
                  const SizedBox(width: 6),
                  FBadge(
                    variant: FBadgeVariant.secondary,
                    child: Text(reservation.requestedOptionName!.localized(context)),
                  ),
                ],
              ],
            ),
          ],
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: bigButton(l10n.cancel,
                    variant: FButtonVariant.outline,
                    icon: const Icon(FIcons.x, size: Sizes.icon),
                    onPress: _busy ? null : () => _confirmCancel(reservation: reservation)),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: !timed
                    ? bigButton(l10n.seatParty,
                        icon: const Icon(FIcons.circleCheck, size: Sizes.icon), onPress: _busy ? null : () => _seatAtTable(reservation))
                    : reservation.startOnConfirm
                        ? bigButton(l10n.confirmHold, icon: playIcon, onPress: _busy ? null : () => _confirmHold(reservation))
                        : bigButton(l10n.startSession,
                            icon: playIcon, onPress: _busy ? null : () => _start(room, reservation: reservation)),
              ),
            ],
          ),
        ],
      );
    } else if (maintenance) {
      body = Column(
        children: [
          circle(FIcons.wrench, theme.colors.mutedForeground, theme.colors.muted),
          const SizedBox(height: 12),
          Text(l10n.underMaintenance, style: theme.type.body.copyWith(fontWeight: FontWeight.w500, color: theme.colors.mutedForeground)),
        ],
      );
    } else {
      final description = room.description?.localized(context) ?? '';
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(child: circle(FIcons.circleCheck, AppColors.successColor, AppColors.successColor.withValues(alpha: 0.1))),
          const SizedBox(height: 12),
          Text(l10n.statusAvailable, textAlign: TextAlign.center, style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
          if (description.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(description, textAlign: TextAlign.center, style: muted),
          ],
          const SizedBox(height: 16),
          Row(
            children: [
              // Reserve only where the place takes bookings (its switch in the admin)
              if (reservations && room.canReserve) ...[
                Expanded(
                  child: bigButton(l10n.reserve,
                      variant: FButtonVariant.outline,
                      icon: const Icon(FIcons.clock, size: Sizes.icon),
                      onPress: _busy ? null : () => _guarded((a) => a.reserve(room.id))),
                ),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: bigButton(l10n.startSession, icon: playIcon, onPress: _busy ? null : () => _start(room)),
              ),
            ],
          ),
        ],
      );
    }

    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.95),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Container(width: 12, height: 12, decoration: BoxDecoration(color: dot, shape: BoxShape.circle)),
                const SizedBox(width: 8),
                Expanded(child: Text(room.name.localized(context), style: theme.type.title)),
              ],
            ),
            const SizedBox(height: 4),
            Text('${tariffLine(context, room.options, (v) => money(context, v))} ${l10n.perHour}',
                style: theme.type.body.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular)),
            const SizedBox(height: 16),
            body,
          ],
        ),
      ),
    );
  }
}
