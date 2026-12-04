import 'dart:ui' show ImageFilter;

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'data/promotions_repository.dart';
import '../../core/motion/motion.dart';
import '../../core/providers/branch_provider.dart';
import '../../core/providers/locale_provider.dart';
import '../../core/theme/theme_provider.dart';
import '../../core/ui/ui.dart';
import '../../core/utils/money.dart';
import '../../l10n/app_localizations.dart';
import '../menu/item_link.dart';
import '../menu/models/menu_item.dart';
import '../menu/providers/menu_providers.dart';

/// Where a promotion's button goes
enum PromotionLink { none, item, category, book }

/// What the business promotes in the app (client_web's components/promotions):
/// a designed picture with its headline drawn in, and a button to an item, a
/// category or booking
class Promotion {
  final int id;
  final LocalizedText headline;
  final String? pictureUri;
  final PromotionLink link;
  final int? linkId;

  const Promotion({required this.id, required this.headline, required this.pictureUri, required this.link, required this.linkId});

  factory Promotion.fromJson(Map<String, dynamic> json) => Promotion(
    id: (json['id'] as num).toInt(),
    headline: LocalizedText.fromJson((json['headline'] as Map?)?.cast<String, dynamic>() ?? const {}),
    pictureUri: json['pictureUri'] as String?,
    link: switch ((json['link'] as String? ?? '').toLowerCase()) {
      'item' => PromotionLink.item,
      'category' => PromotionLink.category,
      'book' => PromotionLink.book,
      _ => PromotionLink.none,
    },
    linkId: (json['linkId'] as num?)?.toInt(),
  );

  /// The device's word for having shown it: a new picture is a new promotion seen afresh
  String get seenKey => '$id:${pictureUri ?? ''}';

  /// The picture this many pixels wide (320, 640 or 1280)
  // The gateway passes only the items' pictures without an api-version
  String? pictureAt(int width) => pictureUri == null ? null : '$pictureUri&api-version=1.0&w=$width';
}

/// How long the app trusts what it was told about the promotions before asking again
const promotionFresh = Duration(minutes: 2);

/// Every promotion running now at the customer's branch, newest first. The
/// frame ([MainScaffold]) asks again every [promotionFresh] and whenever the
/// app comes back to the screen, so one the business switches off (or on, or
/// that ends) shows so without a restart; the last answer stays up while the
/// next is on its way.
final livePromotionsProvider = FutureProvider.autoDispose<List<Promotion>>((ref) async {
  final branchId = ref.watch(selectedBranchIdProvider);
  final promotions = ref.watch(promotionsRepositoryProvider);
  try {
    return await promotions.live(branchId);
  } catch (_) {
    // Nothing to promote is never an error the customer sees
    return const [];
  }
});

/// The promotion a tap on a category's button asked for, for the menu to turn to once it is the page
final pendingCategory = ValueNotifier<int?>(null);

/// The promotions this device has been shown, kept across launches
class SeenPromotions extends Notifier<Set<String>> {
  static const _key = 'promotions_seen';
  static const _keep = 30;

  /// Read from storage once, a moment after the first ask
  late final Future<void> loaded = SharedPreferences.getInstance().then((prefs) {
    final kept = prefs.getStringList(_key);
    if (kept != null) state = {...state, ...kept};
  });

  @override
  Set<String> build() {
    loaded;
    return {};
  }

  void see(Promotion promotion) => seeAll([promotion]);

  void seeAll(Iterable<Promotion> promotions) {
    final fresh = promotions.map((p) => p.seenKey).where((key) => !state.contains(key)).toList();
    if (fresh.isEmpty) return;
    final next = [...state, ...fresh];
    state = next.skip(next.length > _keep ? next.length - _keep : 0).toSet();
    SharedPreferences.getInstance().then((prefs) => prefs.setStringList(_key, state.toList()));
  }
}

final seenPromotionsProvider = NotifierProvider<SeenPromotions, Set<String>>(SeenPromotions.new);

/// Whether any of [promotions] has not been shown on this device
bool anyUnseen(List<Promotion> promotions, Set<String> seen) => promotions.any((p) => !seen.contains(p.seenKey));

/// How long each promotion stays in the deck before the next
const promotionStep = Duration(seconds: 5);

/// The promotions as a deck in a sheet out of the dock (client_web's
/// .mock/promo.tsx): each picture whole over its own blur, what it is and
/// what it costs in words under it, and the one button for the one on
/// screen. Opening it marks every one in it seen. [start] is the one it
/// opens on.
Future<void> showPromotions(BuildContext context, List<Promotion> promotions, {int start = 0}) {
  if (promotions.isEmpty) return Future.value();
  ProviderScope.containerOf(context, listen: false).read(seenPromotionsProvider.notifier).seeAll(promotions);
  final router = GoRouter.maybeOf(context);
  return showNinjaSheet<void>(
    context: context,
    padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
    builder: (context) => PromotionDeck(promotions: promotions, start: start, router: router),
  );
}

/// The deck itself: one bar per promotion along the top, the one on screen
/// filling over [promotionStep] and then the next (round again); a swipe or
/// a tap on either half of the picture steps (the start of the line is the
/// way back), and a finger held on it holds it
class PromotionDeck extends ConsumerStatefulWidget {
  final List<Promotion> promotions;
  final int start;
  final GoRouter? router;

  const PromotionDeck({super.key, required this.promotions, this.start = 0, this.router});

  @override
  ConsumerState<PromotionDeck> createState() => _PromotionDeckState();
}

class _PromotionDeckState extends ConsumerState<PromotionDeck> with SingleTickerProviderStateMixin {
  late int _index = widget.start.clamp(0, widget.promotions.length - 1);
  late final AnimationController _step = AnimationController(vsync: this, duration: promotionStep)
    ..addStatusListener((status) {
      if (status == AnimationStatus.completed) _go(_index + 1);
    });

  bool get _many => widget.promotions.length > 1;

  // Where and when a finger came down on the picture
  Offset? _down;
  DateTime _downAt = DateTime.now();

  @override
  void initState() {
    super.initState();
    if (_many) _step.forward();
  }

  @override
  void dispose() {
    _step.dispose();
    super.dispose();
  }

  void _go(int next) {
    if (!_many || !mounted) return;
    final count = widget.promotions.length;
    setState(() => _index = (next % count + count) % count);
    _step.forward(from: 0);
  }

  void _onDown(PointerDownEvent e) {
    _down = e.localPosition;
    _downAt = DateTime.now();
    if (_many) _step.stop();
  }

  void _onUp(PointerUpEvent e, double width) {
    final down = _down;
    _down = null;
    if (!_many || down == null) return;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final dx = e.localPosition.dx - down.dx;
    // Along the line: a finger moving towards its start goes on, towards its end goes back
    final along = rtl ? -dx : dx;
    if (along.abs() > 40) return _go(_index + (along < 0 ? 1 : -1));
    // Up or down (the sheet pulled away): no step, it only goes on
    if ((e.localPosition.dy - down.dy).abs() > 40) {
      _step.forward();
      return;
    }
    // Held: it only waited, and goes on from where it was
    if (DateTime.now().difference(_downAt) > const Duration(milliseconds: 400)) {
      _step.forward();
      return;
    }
    final onStart = rtl ? e.localPosition.dx > width / 2 : e.localPosition.dx < width / 2;
    _go(_index + (onStart ? -1 : 1));
  }

  void _onCancel() {
    _down = null;
    if (_many) _step.forward();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final c = context.theme.colors;
    final promotion = widget.promotions[_index];
    final reduced = reduceMotion(context);
    final action = switch (promotion.link) {
      PromotionLink.item => l10n.promoOrderNow,
      PromotionLink.category => l10n.promoSeeMenu,
      PromotionLink.book => l10n.promoBookNow,
      PromotionLink.none => null,
    };
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // One bar per promotion, the past ones full and this one filling; the close at the end
        Row(
          children: [
            if (_many)
              Expanded(
                child: Padding(
                  padding: const EdgeInsetsDirectional.only(start: 4),
                  child: Row(
                    children: [
                      for (var i = 0; i < widget.promotions.length; i++) ...[
                        if (i > 0) const SizedBox(width: 4),
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(2),
                            child: Container(
                              height: 4,
                              color: c.foreground.withValues(alpha: 0.15),
                              alignment: AlignmentDirectional.centerStart,
                              child: i < _index
                                  ? Container(color: c.foreground)
                                  : i == _index
                                  ? AnimatedBuilder(
                                      animation: _step,
                                      builder: (context, _) => FractionallySizedBox(
                                        widthFactor: _step.value,
                                        heightFactor: 1,
                                        child: ColoredBox(color: c.foreground),
                                      ),
                                    )
                                  : null,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              )
            else
              const Spacer(),
            const SizedBox(width: 12),
            NinjaIconButton(
              size: 32,
              semanticLabel: MaterialLocalizations.of(context).closeButtonLabel,
              onPress: () => Navigator.of(context).pop(),
              child: const Icon(LucideIcons.x, size: 16),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Center(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.64),
            child: AspectRatio(
              aspectRatio: 4 / 5,
              child: LayoutBuilder(
                builder: (context, box) => Listener(
                  onPointerDown: _onDown,
                  onPointerUp: (e) => _onUp(e, box.maxWidth),
                  onPointerCancel: (_) => _onCancel(),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(22),
                    child: ColoredBox(
                      color: Colors.black,
                      child: AnimatedSwitcher(
                        duration: Motion.slow,
                        switchInCurve: Motion.enter,
                        switchOutCurve: Motion.exit,
                        layoutBuilder: (current, previous) => Stack(fit: StackFit.expand, children: [...previous, ?current]),
                        transitionBuilder: (child, animation) => FadeTransition(
                          opacity: animation,
                          child: reduced
                              ? child
                              : ScaleTransition(scale: Tween<double>(begin: 1.04, end: 1).animate(animation), child: child),
                        ),
                        child: _PromotionFace(key: ValueKey(promotion.seenKey), promotion: promotion),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        if (action != null) ...[
          const SizedBox(height: 12),
          NinjaButton(
            onPress: () {
              Navigator.of(context).pop();
              final router = widget.router;
              switch (promotion.link) {
                case PromotionLink.item:
                  if (promotion.linkId != null) pendingItem.value = promotion.linkId;
                  router?.go('/menu');
                case PromotionLink.category:
                  pendingCategory.value = promotion.linkId;
                  router?.go('/menu');
                case PromotionLink.book:
                  router?.go('/places');
                case PromotionLink.none:
                  break;
              }
            },
            child: Text(action),
          ),
        ],
      ],
    );
  }
}

/// One promotion in the deck's frame: its picture whole, sitting a little
/// down from the top, over the same picture blown up and blurred to fill the
/// frame; on the dark foot, its headline and, for an item the app has, what
/// it is and what it costs
class _PromotionFace extends ConsumerWidget {
  final Promotion promotion;

  const _PromotionFace({super.key, required this.promotion});

  /// The item it promotes, when the menu the app has loaded has it
  MenuItem? _item(WidgetRef ref) {
    final id = promotion.linkId;
    final branchId = ref.watch(selectedBranchIdProvider);
    if (promotion.link != PromotionLink.item || id == null || branchId == null) return null;
    final menu = ref.watch(groupedMenuItemsProvider((ref.watch(localeProvider), branchId))).value;
    return menu?.values.expand((items) => items).where((item) => item.id == id).firstOrNull;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final c = theme.colors;
    final url = promotion.pictureAt(1280) ?? '';
    final item = _item(ref);
    final money = ref.watch(moneyProvider);
    final description = item?.description.localized(context).trim() ?? '';
    final onOffer = item != null && item.isOnOffer && item.offerPrice != null;
    final headline = promotion.headline.localized(context);
    return Semantics(
      label: headline,
      image: true,
      child: LayoutBuilder(
        builder: (context, box) => Stack(
          fit: StackFit.expand,
          children: [
            // The picture's own colours, blurred, fill the frame
            Transform.scale(
              scale: 1.25,
              child: Opacity(
                opacity: 0.8,
                child: ImageFiltered(
                  imageFilter: ImageFilter.blur(sigmaX: 28, sigmaY: 28, tileMode: TileMode.decal),
                  child: CachedNetworkImage(
                    imageUrl: url,
                    fit: BoxFit.cover,
                    placeholder: (context, _) => ColoredBox(color: c.muted),
                    errorWidget: (context, _, _) => ColoredBox(color: c.muted),
                  ),
                ),
              ),
            ),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x1A000000), Color(0x00000000), Color(0xB3000000)],
                  stops: [0, 0.45, 1],
                ),
              ),
            ),
            // The picture whole, as the business designed it
            Positioned(
              top: box.maxHeight * 0.14,
              left: 0,
              right: 0,
              child: CachedNetworkImage(
                imageUrl: url,
                fit: BoxFit.contain,
                width: box.maxWidth,
                errorWidget: (context, _, _) => const SizedBox.shrink(),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (headline.isNotEmpty)
                      Text(
                        headline,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.title.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
                      ),
                    if (description.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.localeText(theme.typography.note.copyWith(color: Colors.white.withValues(alpha: 0.85))),
                      ),
                    ],
                    if (item != null) ...[
                      const SizedBox(height: 8),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          if (onOffer) ...[
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                              decoration: ShapeDecoration(color: c.primary, shape: const StadiumBorder()),
                              child: Text(
                                money(item.offerPrice!),
                                style: context.localeText(
                                  theme.typography.name.copyWith(color: c.primaryForeground, fontWeight: FontWeight.w800, fontSize: 17),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              money(item.price),
                              style: context.localeText(
                                theme.typography.note.copyWith(
                                  color: Colors.white.withValues(alpha: 0.7),
                                  decoration: TextDecoration.lineThrough,
                                  decorationColor: Colors.white.withValues(alpha: 0.7),
                                ),
                              ),
                            ),
                          ] else
                            Text(
                              money(item.price),
                              style: context.localeText(theme.typography.name.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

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
