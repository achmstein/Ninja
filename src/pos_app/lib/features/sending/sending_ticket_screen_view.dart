part of 'sending_ticket_screen.dart';

/// A sale on its way, as drawn: its lines faded until the server has them, and the way on to its payment
extension _ViewPart on _SendingTicketScreenState {
  Widget _screen(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final send = ref.watch(sendingProvider).where((s) => s.requestId == widget.requestId).firstOrNull;
    if (send == null) return const SizedBox.shrink();
    final pricing = ref.watch(pricingProvider).value ?? const PricingView();
    final total = counterBill(send.total, pricing).total;
    final failed = send.status == SendStatus.failed;
    // The offline sale takes only what needs nobody's say: no account behind it
    final sellsOffline = failed && send.offline && (send.customer?.id ?? '').isEmpty;
    final title = (send.customer?.name ?? '').trim().isNotEmpty ? send.customer!.name : l10n.counter;

    // A phone cannot hold the total beside buttons this wide: there they go
    // under it and share the bar's width (pos_web's `max-sm:flex-1`)
    final compact = context.isCompact;
    final barHeight = compact ? _compactBarHeight(sellsOffline ? 2 : 1) : _actionBarHeight;

    Widget big(String label, {VoidCallback? onPress, FButtonVariant? variant, IconData? icon, Widget? prefix}) {
      final leading = prefix ?? (icon == null ? null : Icon(icon, size: Sizes.icon));
      if (compact) {
        return SizedBox(
          height: Sizes.control,
          child: FButton(
            variant: variant,
            onPress: onPress,
            prefix: leading,
            // Half a phone is a little short of the longer Arabic labels: the
            // words shrink to their button rather than run over or lose their end
            child: Flexible(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(label, maxLines: 1, style: theme.type.button),
              ),
            ),
          ),
        );
      }
      return SizedBox(
        height: Sizes.controlLarge,
        child: FButton(
          variant: variant,
          mainAxisSize: MainAxisSize.min,
          onPress: onPress,
          prefix: leading,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: Text(label, style: theme.type.mainAction),
          ),
        ),
      );
    }

    final amount = Text(
      money(context, total),
      maxLines: 1,
      style: theme.type.figure,
    );

    final actions = [
      if (failed) ...[
        big(l10n.backToSale, variant: FButtonVariant.outline, icon: FIcons.pencil, onPress: () => _backToSale(send)),
        if (sellsOffline)
          big(l10n.sellOffline, variant: FButtonVariant.outline, icon: FIcons.cloudOff, onPress: () => _sellOffline(send)),
        big(l10n.retrySync, icon: FIcons.refreshCw, onPress: () => ref.read(sendingProvider.notifier).send(send.requestId)),
      ] else
        // The money waits for the server's bill: never taken against one it has not got
        big(
          l10n.confirming,
          prefix: SizedBox.square(
            dimension: Sizes.icon,
            child: CircularProgressIndicator(strokeWidth: 2, color: theme.colors.mutedForeground),
          ),
        ),
    ];

    Widget across(List<Widget> children) => Row(
          children: [
            for (final (index, child) in children.indexed) ...[
              if (index > 0) const SizedBox(width: Sizes.gapSm),
              Expanded(child: child),
            ],
          ],
        );

    return Stack(
      children: [
        Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: _maxWidth),
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(16, 16, 16, barHeight + 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      SizedBox.square(
                        dimension: Sizes.control,
                        child: FButton.icon(
                          variant: FButtonVariant.ghost,
                          onPress: () => context.go('/'),
                          child: const Icon(FIcons.arrowLeft, size: Sizes.iconNav),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text.rich(
                          TextSpan(
                            text: title,
                            style: theme.type.title,
                            children: [
                              TextSpan(
                                text: '  ${l10n.newTicket}',
                                style: theme.type.body
                                    .copyWith(fontWeight: FontWeight.w500, color: theme.colors.mutedForeground),
                              ),
                            ],
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  const FDivider(),
                  SendingLines(sends: [send]),
                ],
              ),
            ),
          ),
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          child: Container(
            height: barHeight,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: theme.colors.background.withValues(alpha: 0.95),
              border: Border(top: BorderSide(color: theme.colors.border)),
            ),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: _maxWidth - 32),
                child: compact
                    ? Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          SizedBox(
                            height: _totalLineHeight,
                            child: Row(
                              children: [
                                Text(l10n.total, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
                                const SizedBox(width: Sizes.gap),
                                // One line whatever the amount: it shrinks rather than wraps
                                Expanded(
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    alignment: AlignmentDirectional.centerEnd,
                                    child: amount,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          // Three do not fit across: the way back takes a row of
                          // its own and the retry stays at the end, under the thumb
                          if (actions.length > 2) ...[
                            const SizedBox(height: Sizes.gapSm),
                            actions.first,
                            const SizedBox(height: Sizes.gapSm),
                            across(actions.sublist(1)),
                          ] else ...[
                            const SizedBox(height: Sizes.gapSm),
                            across(actions),
                          ],
                        ],
                      )
                    : Row(
                        children: [
                          Expanded(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(l10n.total, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
                                amount,
                              ],
                            ),
                          ),
                          const SizedBox(width: 16),
                          for (final (index, child) in actions.indexed) ...[
                            if (index > 0) const SizedBox(width: 8),
                            child,
                          ],
                        ],
                      ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
