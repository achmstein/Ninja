import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/motion/motion.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../l10n/app_localizations.dart';
import '../../cart/models/cart_item.dart';
import '../../cart/application/cart_service.dart';
import '../../cart/widgets/tray_flights.dart';
import '../models/menu_item.dart';
import '../models/user_preference.dart';
import '../paired_items.dart';
import '../providers/menu_providers.dart';
import 'item_view_parts.dart';
import 'item_route.dart';
import '../application/menu_queries.dart';

export 'item_route.dart';

part 'item_view_flight.dart';

/// An item open: its banner, its name and what it is, its questions (the
/// ones that must be answered first, every one the same pills), what goes
/// well with it and a note, over the one action: how many, and add at a
/// price that rolls as the choices change; until the answers are in, the
/// button names the one left and goes to it.
class ItemView extends ConsumerStatefulWidget {
  final ItemRoute route;

  const ItemView({super.key, required this.route});

  @override
  ConsumerState<ItemView> createState() => _ItemViewState();
}

class _ItemViewState extends ConsumerState<ItemView> {
  MenuItem get item => widget.route.item;

  final _banner = GlobalKey();
  final _scroll = ScrollController();
  late final List<GlobalKey> _questionKeys = [for (final _ in _steps) GlobalKey()];

  /// customization → the options picked
  Map<int, List<int>> _picked = {};
  bool _loadingPreference = true;
  int _quantity = 1;
  bool _noteOpen = false;
  final _note = TextEditingController();
  ({int index, int n})? _flash;

  /// The copy of the photo in the air, and where from and to
  bool _flying = false;
  ({Rect rect, double radius})? _flightFrom;
  late final Animation<double> _progress;

  /// The questions in the business's order, the ones that must be answered first
  late final List<ItemCustomization> _steps = [...item.customizations.where((c) => c.isRequired), ...item.customizations.where((c) => !c.isRequired)];

  @override
  void initState() {
    super.initState();
    _picked = _defaults();
    _loadPreference();
    final animation = widget.route.animation!;
    _progress = CurvedAnimation(parent: animation, curve: itemOpenSpring, reverseCurve: itemOpenSpring.flipped);
    animation.addStatusListener(_onStatus);
    _flightFrom = widget.route.from;
    if (_flightFrom != null) {
      _flying = true;
      ItemPhotos.hidden.value = item.id;
    }
  }

  @override
  void dispose() {
    widget.route.animation?.removeStatusListener(_onStatus);
    if (ItemPhotos.hidden.value == item.id) ItemPhotos.hidden.value = null;
    _scroll.dispose();
    _note.dispose();
    super.dispose();
  }

  void _onStatus(AnimationStatus status) {
    // Back in its item (or gone): the item shows its own photo again
    if (status == AnimationStatus.dismissed) {
      if (ItemPhotos.hidden.value == item.id) ItemPhotos.hidden.value = null;
      return;
    }
    if (!mounted) return;
    if (status == AnimationStatus.completed && _flying) {
      // Landed: the banner is the photo now, and the item shows its own again
      setState(() => _flying = false);
      if (ItemPhotos.hidden.value == item.id) ItemPhotos.hidden.value = null;
    } else if (status == AnimationStatus.reverse) {
      if (widget.route.quiet) return;
      // Going back: measured again (the page may have scrolled, the item moved), then the same spring back
      final back = reduceMotion(context) ? null : ItemPhotos.find(item.id);
      setState(() {
        _flightFrom = back;
        _flying = back != null;
      });
      if (back != null) ItemPhotos.hidden.value = item.id;
    }
  }

  /// The business's defaults, nothing sold out
  Map<int, List<int>> _defaults() => {
    for (final c in item.customizations)
      c.id: [
        for (final o in c.options)
          if (o.isDefault && !o.isOutOfStock) o.id,
      ],
  };

  Future<void> _loadPreference() async {
    UserItemPreference? preference;
    try {
      preference = await ref.read(menuQueriesProvider).userPreference(item.id);
    } catch (_) {
      // No saved picks: the defaults stand
    }
    if (!mounted) return;
    setState(() {
      _loadingPreference = false;
      if (preference == null) return;
      final saved = <int, List<int>>{};
      for (final option in preference.selectedOptions) {
        saved.putIfAbsent(option.customizationId, () => []).add(option.optionId);
      }
      for (final c in item.customizations) {
        final valid = [
          for (final id in saved[c.id] ?? const <int>[])
            if (c.options.any((o) => o.id == id && !o.isOutOfStock)) id,
        ];
        if (valid.isNotEmpty) _picked[c.id] = valid;
      }
    });
  }

  void _pick(ItemCustomization c, int optionId) {
    final current = _picked[c.id] ?? const <int>[];
    setState(() {
      if (c.allowMultiple) {
        _picked[c.id] = current.contains(optionId) ? [...current.where((id) => id != optionId)] : [...current, optionId];
      } else {
        // One choice: tapping it again clears it only when the question is optional
        _picked[c.id] = current.contains(optionId) && !c.isRequired ? [] : [optionId];
      }
    });
  }

  List<SelectedCustomization> get _chosen => [
    for (final c in item.customizations)
      for (final o in c.options)
        if ((_picked[c.id] ?? const <int>[]).contains(o.id))
          SelectedCustomization(customizationId: c.id, customizationName: c.name, optionId: o.id, optionName: o.name, priceAdjustment: o.priceAdjustment),
  ];

  double get _unitPrice => item.effectivePrice + _chosen.fold(0.0, (sum, c) => sum + c.priceAdjustment);

  int get _missing => _steps.indexWhere((c) => c.isRequired && (_picked[c.id] ?? const <int>[]).isEmpty);

  /// Sends the eye to a question still to answer: it scrolls into view and glows a moment
  void _show(int index) {
    final context = _questionKeys[index].currentContext;
    if (context != null) Scrollable.ensureVisible(context, alignment: 0.5, duration: Motion.slow, curve: Motion.move);
    setState(() => _flash = (index: index, n: (_flash?.n ?? 0) + 1));
  }

  void _add() {
    HapticFeedback.selectionClick();
    final note = _note.text.trim();
    final line = CartItem.fromMenuItem(
      item,
      customizations: _chosen,
      instructions: note.isEmpty ? null : note,
    ).copyWith(quantity: _quantity, suggestion: widget.route.suggestion);
    // The banner's photo itself goes to the tray: the view lets go of it and fades, rather than
    // folding back into the item, which is back at once
    final media = MediaQuery.of(context);
    final banner = _bannerRect(media);
    final cart = ref.read(cartProvider.notifier);
    trayFlights.fly(
      from: banner.bottom > media.padding.top ? banner : null,
      radius: 0,
      photo: item.pictureUri,
      reduced: reduceMotion(context),
      land: () => cart.addItem(line),
    );
    if (ItemPhotos.hidden.value == item.id) ItemPhotos.hidden.value = null;
    widget.route.quiet = true;
    Navigator.of(context).pop();
  }

  void _close() => Navigator.of(context).pop();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final locale = ref.watch(localeProvider);
    final money = ref.watch(moneyProvider);
    final canOrder = ref.watch(branchProvider).selectedBranch?.isOrderingEnabled ?? true;
    final soldOut = !item.isAvailable;
    final missing = _missing;
    final ready = missing < 0;
    final media = MediaQuery.of(context);
    final reduced = reduceMotion(context);
    final bannerHeight = (media.size.width * 7 / 16).clamp(0.0, 180.0);
    final description = item.description.getText(locale);
    // None on an item that was itself a suggestion: taking one never brings on the next
    final suggestions = widget.route.suggestion != null || !canOrder || soldOut
        ? const <MenuItem>[]
        : pairedFor(item, ref.watch(menuByIdProvider), ref.watch(cartProvider).items).take(maxOnSheet).toList();

    final banner = SizedBox(
      key: _banner,
      height: bannerHeight,
      width: double.infinity,
      child: ItemViewPhoto(item: item, iconSize: 48),
    );

    final body = Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          BrandHeading(item.name.getText(locale), style: theme.typography.headline.copyWith(color: c.foreground)),
          if (description.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              description,
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: context.localeText(theme.typography.note.copyWith(color: c.mutedForeground)),
            ),
          ],
          if (_loadingPreference && _steps.isNotEmpty) ...[
            const SizedBox(height: 20),
            Container(
              height: 160,
              decoration: BoxDecoration(color: c.muted, borderRadius: BorderRadius.circular(Ninja.panelRadius)),
            ),
          ] else
            for (final (i, step) in _steps.indexed) ...[
              const SizedBox(height: 20),
              ItemQuestion(
                key: _questionKeys[i],
                customization: step,
                picked: _picked[step.id] ?? const [],
                flash: _flash?.index == i ? _flash!.n : 0,
                onPick: (id) => _pick(step, id),
              ),
            ],
          if (suggestions.isNotEmpty) ...[const SizedBox(height: 20), GoesWellWith(items: suggestions, onPick: _suggest)],
          const SizedBox(height: 20),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: _noteOpen
                ? NinjaField(controller: _note, autofocus: true, hint: l10n.anySpecialRequestsOptional)
                : GestureDetector(
                    onTap: () => setState(() => _noteOpen = true),
                    child: Text(
                      l10n.ninjaAddNote,
                      style: context.localeText(theme.typography.note.copyWith(color: c.mutedForeground, fontWeight: FontWeight.w500)),
                    ),
                  ),
          ),
        ],
      ),
    );

    final label = soldOut
        ? l10n.unavailable
        : ready
        ? l10n.addToCart
        : l10n.ninjaChoose(_steps[missing].name.getText(locale));
    final footer = Container(
      decoration: BoxDecoration(
        color: c.background,
        border: Border(top: BorderSide(color: c.border)),
      ),
      // Clear of what is under it: the dock in the app's frame, else the phone's own inset
      padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + media.padding.bottom),
      child: Row(
        children: [
          NinjaIconButton(
            onPress: _quantity > 1 ? () => setState(() => _quantity--) : null,
            semanticLabel: l10n.ninjaLess,
            child: const Icon(LucideIcons.minus),
          ),
          SizedBox(
            width: 28,
            child: Text(
              '$_quantity',
              textAlign: TextAlign.center,
              style: theme.typography.headline.copyWith(fontWeight: FontWeight.w700, color: c.foreground, fontFeatures: NinjaTypography.tabular),
            ),
          ),
          NinjaIconButton(onPress: () => setState(() => _quantity++), semanticLabel: l10n.ninjaMore, child: const Icon(LucideIcons.plus)),
          const SizedBox(width: 12),
          Expanded(
            child: ItemAddButton(
              label: label,
              total: !soldOut && ready ? money(_unitPrice * _quantity) : null,
              value: _unitPrice * _quantity,
              onPress: !canOrder || soldOut || _loadingPreference ? null : () => ready ? _add() : _show(missing),
            ),
          ),
        ],
      ),
    );

    return AnimatedBuilder(
      animation: _progress,
      builder: (context, _) {
        final animation = widget.route.animation!;
        final quietly = widget.route.quiet && animation.status == AnimationStatus.reverse;
        final p = reduced ? animation.value : _progress.value;
        double between(double from, double to) => ((p - from) / (to - from)).clamp(0.0, 1.0);

        final page = Material(
          type: MaterialType.transparency,
          child: Stack(
            children: [
              // The page comes up early, so the photo travels over it
              Positioned.fill(
                child: ColoredBox(color: c.background.withValues(alpha: quietly ? 1 : between(0, 0.3))),
              ),
              Positioned.fill(
                top: media.padding.top,
                child: Column(
                  children: [
                    Expanded(
                      child: SingleChildScrollView(
                        controller: _scroll,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // Shown once the copy has landed on it; with nothing to grow out of, it fades in with the page
                            Opacity(opacity: _flying ? 0 : (_flightFrom == null && !quietly ? between(0, 0.5) : 1), child: banner),
                            Opacity(
                              opacity: quietly ? 1 : between(0.4, 1),
                              child: Transform.translate(offset: Offset(0, reduced || quietly ? 0 : 28 * (1 - p)), child: body),
                            ),
                          ],
                        ),
                      ),
                    ),
                    Opacity(
                      opacity: quietly ? 1 : between(0.2, 0.7),
                      child: Transform.translate(offset: Offset(0, reduced || quietly ? 0 : 72 * (1 - p)), child: footer),
                    ),
                  ],
                ),
              ),
              // The photo on its way: a copy, clipped to the frame it is passing through
              if (_flying && _flightFrom != null) _flight(context, p, media),
              PositionedDirectional(
                top: media.padding.top + 12,
                end: 12,
                child: Opacity(
                  opacity: quietly ? 1 : between(0.6, 1),
                  child: ItemCloseButton(label: l10n.close, onTap: _close),
                ),
              ),
            ],
          ),
        );
        // Added (or handing over to another item): it fades off the item, a touch smaller
        if (quietly) {
          final v = animation.value;
          return Opacity(
            opacity: v,
            child: Transform.scale(scale: 0.97 + 0.03 * v, child: page),
          );
        }
        return page;
      },
    );
  }

}
