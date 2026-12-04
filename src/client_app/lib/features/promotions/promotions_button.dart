part of 'promotion.dart';

/// The way to the promotions in the top bar (client_web's .mock/promo.tsx): a
/// gift in the brand's colour with how many there are on its corner. While
/// any is new to this device the gift wobbles now and then; once the deck has
/// been opened it rests.
class PromotionsButton extends ConsumerStatefulWidget {
  const PromotionsButton({super.key});

  @override
  ConsumerState<PromotionsButton> createState() => _PromotionsButtonState();
}

class _PromotionsButtonState extends ConsumerState<PromotionsButton> with SingleTickerProviderStateMixin {
  /// A wobble (0.8 s) and a rest (1.6 s), round and round
  late final AnimationController _wobble = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400));

  static final _turns = TweenSequence<double>([
    for (final (a, b) in const [(0.0, -12.0), (-12.0, 10.0), (10.0, -6.0), (-6.0, 0.0)])
      TweenSequenceItem(
        tween: Tween(begin: a, end: b).chain(CurveTween(curve: Curves.easeInOut)),
        weight: 1,
      ),
    TweenSequenceItem(tween: ConstantTween(0.0), weight: 8),
  ]);

  @override
  void dispose() {
    _wobble.dispose();
    super.dispose();
  }

  /// The wobble started or stopped after the frame, not in its build
  void _wobbling(bool on) {
    if (on == _wobble.isAnimating) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || on == _wobble.isAnimating) return;
      if (on) {
        _wobble.repeat();
      } else {
        _wobble.reset();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final promotions = ref.watch(livePromotionsProvider).value ?? const <Promotion>[];
    final seen = ref.watch(seenPromotionsProvider);
    _wobbling(promotions.isNotEmpty && anyUnseen(promotions, seen) && !reduceMotion(context));
    if (promotions.isEmpty) return const SizedBox.shrink();
    final c = context.theme.colors;
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsetsDirectional.only(end: 8),
      child: Pressable(
        semanticLabel: '${AppLocalizations.of(context)!.promoOffers} (${promotions.length})',
        scale: 0.92,
        onTap: () {
          final first = promotions.indexWhere((p) => !seen.contains(p.seenKey));
          showPromotions(context, promotions, start: first < 0 ? 0 : first);
        },
        child: SizedBox.square(
          dimension: 40,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              AnimatedBuilder(
                animation: _wobble,
                builder: (context, child) =>
                    Transform.rotate(angle: _turns.transform(_wobble.value) * 3.141592653589793 / 180, child: child),
                child: Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(color: c.primary, shape: BoxShape.circle),
                  child: Icon(LucideIcons.gift, size: 20, color: c.primaryForeground),
                ),
              ),
              // How many, on the corner, set off the gift by a ring of the page
              PositionedDirectional(
                top: -4,
                end: -4,
                child: Container(
                  width: 24,
                  height: 24,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: c.foreground,
                    shape: BoxShape.circle,
                    border: Border.all(color: c.background, width: 2),
                  ),
                  child: Text(
                    '${promotions.length}',
                    textAlign: TextAlign.center,
                    style: theme.typography.micro.copyWith(color: c.background, fontWeight: FontWeight.w700, fontSize: 11, height: 1),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
