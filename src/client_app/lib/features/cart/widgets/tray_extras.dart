import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../profile/providers/loyalty_provider.dart';
import '../application/cart_service.dart';
import '../application/checkout_flow.dart';
import '../application/promo_service.dart';
import 'tray_extras_fields.dart';

/// Points go on and off the order in steps of this many
const pointsStep = 50;

const extrasEmerald = NinjaColors.successOnSlab;
final extrasEmeraldFill = NinjaColors.successSolid.withValues(alpha: 0.2);
const extrasRedInk = NinjaColors.errorOnSlab;

enum _Open { note, promo, points }

/// The extras of an order, quiet until wanted (client_web's tray-extras.tsx):
/// a row of small pills in the tray's own colours (a note, a code, points),
/// each saying what it holds once set. A tap opens only that one's field
/// under the row, and a tap again (or on another) closes it.
class TrayExtras extends ConsumerStatefulWidget {
  const TrayExtras({super.key});

  @override
  ConsumerState<TrayExtras> createState() => _TrayExtrasState();
}

class _TrayExtrasState extends ConsumerState<TrayExtras> {
  _Open? _open;
  final _note = TextEditingController();
  final _promo = TextEditingController();

  @override
  void initState() {
    super.initState();
    _note.text = ref.read(orderNoteProvider);
  }

  @override
  void dispose() {
    _note.dispose();
    _promo.dispose();
    super.dispose();
  }

  void _toggle(_Open which) => setState(() => _open = _open == which ? null : which);

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final note = ref.watch(orderNoteProvider).trim();
    final promo = ref.watch(promoProvider);
    final subtotal = ref.watch(cartTotalProvider);
    final redemption = ref.watch(loyaltyRedemptionProvider);
    final loyalty = ref.watch(featuresProvider).loyalty ? ref.watch(loyaltyProvider).loyaltyInfo : null;
    final maxPoints = loyalty == null ? 0 : ref.read(loyaltyProvider.notifier).getMaxRedeemablePoints(subtotal);
    final pointsOffered = !redemption.loyaltyError && maxPoints > 0;
    final pointsOn = (redemption.serverDiscount ?? 0) > 0;

    // Opened: the note's field follows what is typed into the order's note
    ref.listen(orderNoteProvider, (_, next) {
      if (next != _note.text) _note.text = next;
    });

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // One line: the pills share it, a long label ellipsed rather than pushed onto a line of its own
        Row(
          children: [
            _Pill(
              icon: LucideIcons.notebookPen,
              on: _open == _Open.note,
              set: note.isNotEmpty,
              onTap: () => _toggle(_Open.note),
              child: note.isNotEmpty
                  ? ConstrainedBox(constraints: const BoxConstraints(maxWidth: 112), child: Text(note, overflow: TextOverflow.ellipsis))
                  : Text(l10n.ninjaAddNote),
            ),
            const SizedBox(width: 8),
            _Pill(
              icon: LucideIcons.tag,
              on: _open == _Open.promo,
              set: promo.applied,
              onTap: () => _toggle(_Open.promo),
              child: promo.code != null
                  ? Text(promo.code!, style: TextStyle(letterSpacing: 0.6, color: promo.reason != null ? extrasRedInk : null))
                  : Text(l10n.promoCode),
            ),
            if (pointsOffered) ...[
              const SizedBox(width: 8),
              _Pill(
                icon: LucideIcons.award,
                on: _open == _Open.points,
                set: pointsOn,
                onTap: () => _toggle(_Open.points),
                child: Text(pointsOn ? '${redemption.pointsToRedeem} ${l10n.pts}' : l10n.useLoyaltyPoints),
              ),
            ],
          ],
        ),
        // One panel: moving to another pill swaps what is in it rather than closing and opening again
        AnimatedSize(
          duration: Motion.slow,
          curve: Motion.enter,
          alignment: Alignment.topCenter,
          child: _open == null
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: BlurSwap(
                    duration: const Duration(milliseconds: 140),
                    child: KeyedSubtree(
                      key: ValueKey(_open),
                      child: switch (_open!) {
                        _Open.note => _NoteField(controller: _note),
                        _Open.promo => TrayPromoField(controller: _promo, onDone: () => setState(() => _open = null)),
                        _Open.points => TrayPointsField(max: maxPoints, balance: loyalty?.pointsBalance ?? 0),
                      },
                    ),
                  ),
                ),
        ),
        // Why a code does not apply, whether its field is open or not
        if (promo.code != null && promo.reason != null)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 4, top: 8),
            child: AppText(promoReasonText(l10n, promo.reason!), style: context.theme.typography.caption.copyWith(color: extrasRedInk)),
          ),
      ],
    );
  }
}

String promoReasonText(AppLocalizations l10n, String reason) => switch (reason) {
      'NotFound' => l10n.promoNotFound,
      'UsedUp' => l10n.promoUsedUp,
      'AlreadyUsed' => l10n.promoAlreadyUsed,
      'BelowMinimum' => l10n.promoBelowMinimum,
      _ => l10n.promoNotValidNow,
    };

class _Pill extends StatelessWidget {
  final IconData icon;

  /// Its field is open
  final bool on;

  /// It holds something that goes with the order
  final bool set;
  final VoidCallback onTap;
  final Widget child;

  const _Pill({required this.icon, required this.on, required this.set, required this.onTap, required this.child});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final ink = theme.colors.foreground;
    final fill = set ? extrasEmeraldFill : ink.withValues(alpha: on ? 0.20 : 0.10);
    final text = set ? extrasEmerald : ink.withValues(alpha: on ? 1 : 0.8);
    // Takes what its label needs, and gives some back when the row runs short
    return Flexible(
      child: Pressable(
        onTap: onTap,
        scale: 0.96,
        child: AnimatedContainer(
          duration: Motion.base,
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: ShapeDecoration(color: fill, shape: const StadiumBorder()),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: text),
              const SizedBox(width: 6),
              Flexible(
                child: DefaultTextStyle.merge(
                  style: context.localeText(theme.typography.caption.copyWith(color: text, fontWeight: FontWeight.w600)),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  softWrap: false,
                  child: child,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

BoxDecoration extrasWell(BuildContext context) =>
    BoxDecoration(color: context.theme.colors.foreground.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(16));

class _NoteField extends ConsumerWidget {
  final TextEditingController controller;

  const _NoteField({required this.controller});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.theme.colors;
    return Container(
      decoration: extrasWell(context),
      child: TextField(
        controller: controller,
        autofocus: true,
        minLines: 2,
        maxLines: 4,
        onChanged: (value) => ref.read(orderNoteProvider.notifier).set(value),
        style: context.localeText(TextStyle(fontSize: 16, color: c.foreground)),
        cursorColor: c.foreground,
        decoration: InputDecoration(
          hintText: AppLocalizations.of(context)!.orderNoteOptional,
          hintStyle: context.localeText(TextStyle(fontSize: 16, color: c.foreground.withValues(alpha: 0.5))),
          border: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        ),
      ),
    );
  }
}
