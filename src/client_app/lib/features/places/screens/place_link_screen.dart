import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../widgets/hold_form.dart';
import '../../../core/ui/ui.dart';
import 'package:go_router/go_router.dart';
import '../../../core/auth/auth_service.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/brand/brand_mark.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/providers/current_place_provider.dart';
import '../../../app/router/app_router.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/utils/money.dart';
import '../models/place.dart';
import '../providers/place_providers.dart';
import 'places_screen.dart';
import '../application/place_commands.dart';

/// Landing for a place QR that opened the app as an App Link
/// (https://chillax.site/p/{id}; the older /room and /table stickers resolve
/// into it).
///
/// A place that only takes orders is a detour, not a destination: it is
/// remembered as where the customer sits and they go to the menu with a
/// toast. A timed place is a page: already in the party, join the clock
/// running there, or hold it. A timed table is both.
class PlaceLinkScreen extends ConsumerStatefulWidget {
  final int placeId;

  const PlaceLinkScreen({super.key, required this.placeId});

  @override
  ConsumerState<PlaceLinkScreen> createState() => _PlaceLinkScreenState();
}

class _PlaceLinkScreenState extends ConsumerState<PlaceLinkScreen> {
  PlaceScanResult? _scan;
  bool _loading = true;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _resolve());
  }

  Future<void> _resolve() async {
    final l10n = AppLocalizations.of(context)!;

    try {
      final place = await ref.read(placeCommandsProvider).place(widget.placeId);
      if (!mounted) return;

      if (!place.isActive) {
        _leave('/menu', l10n.tableUnavailable, isError: true);
        return;
      }

      // A table is where the order goes, clock or no clock
      if (place.kind == PlaceKind.table) {
        await ref.read(currentPlaceProvider.notifier).setPlace(
              CurrentPlace(
                id: place.id,
                kind: place.kind,
                name: place.name,
                branchId: ref.read(selectedBranchIdProvider) ?? 1,
                scannedAt: DateTime.now(),
              ),
            );
        if (!mounted) return;
      }

      if (place.options.isEmpty) {
        _leave('/menu', l10n.youAreAtTable(place.name.localized(context)), icon: LucideIcons.armchair);
        return;
      }

      // Joining or holding needs an account: sign in, then come back here
      if (!ref.read(authServiceProvider).isAuthenticated) {
        rememberLinkForAfterSignIn('/p/${widget.placeId}');
        context.go('/login');
        return;
      }

      final result = await ref.read(placeCommandsProvider).scan(widget.placeId);
      if (!mounted) return;

      // The QR belongs to a specific branch — switch to it
      final currentBranchId = ref.read(selectedBranchIdProvider);
      if (result.branchId != currentBranchId) {
        unawaited(ref.read(branchProvider.notifier).selectBranch(result.branchId));
      }

      // Already in the party here — nothing to decide
      if (result.isAlreadyMember) {
        _leave('/places', l10n.alreadyInSession, icon: LucideIcons.info);
        return;
      }

      // A clock is running: join it rather than asking
      if (result.hasActiveSession) {
        await _join();
        return;
      }

      setState(() {
        _scan = result;
        _loading = false;
      });
    } catch (_) {
      if (mounted) _leave('/menu', l10n.invalidQrCode, isError: true);
    }
  }

  Future<void> _join() async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _busy = true);

    try {
      await ref.read(placeCommandsProvider).join(widget.placeId);
      if (!mounted) return;

      _refreshRooms();
      _leave('/places', l10n.joinedSession, icon: LucideIcons.check, success: true);
    } catch (_) {
      if (mounted) {
        setState(() => _busy = false);
        _leave('/places', l10n.failedToJoinSession, isError: true);
      }
    }
  }

  /// The same hold sheet the rooms tab opens: rates, the start-on-arrival
  /// switch, one button. Held or not, the customer ends on the rooms tab.
  Future<void> _reserve() async {
    final scan = _scan;
    if (scan == null) return;
    await showHoldSheet(context, scan.toPlace());
    if (mounted) context.go('/places');
  }

  void _refreshRooms() {
    ref.read(myStaysProvider.notifier).refresh();
    final branchId = ref.read(selectedBranchIdProvider);
    if (branchId != null) ref.invalidate(placesProvider(branchId));
  }

  /// Every outcome ends elsewhere with a toast — the link is a way in, not a
  /// place to stay.
  void _leave(
    String to,
    String message, {
    IconData icon = LucideIcons.info,
    bool isError = false,
    bool success = false,
  }) {
    context.go(to);
    showIsland(
      context: context,
      title: Text(message),
      icon: Icon(
        isError ? LucideIcons.circleX : icon,
        color: isError
            ? context.theme.colors.destructive
            : success
                ? NinjaColors.success
                : context.theme.colors.primary,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final colors = context.theme.colors;
    final scan = _scan;

    // While the place loads, the business's own mark breathing, as on the web: not a spinner
    if (_loading || scan == null) {
      return Scaffold(
        body: Center(
          child: const _Breathing(child: BrandWordmark(height: 48, maxWidth: 240)),
        ),
      );
    }

    // The stack says whether this place may be reserved; the business's bookings switch says whether any may
    final available = scan.canReserve && ref.watch(featuresProvider).reservations && scan.displayStatus == PlaceStatus.available;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(LucideIcons.x),
          onPressed: () => context.go('/places'),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: colors.primary.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(scan.kind.icon, color: colors.primary),
            ),
            const SizedBox(height: 16),

            AppText(
              scan.placeName.localized(context),
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: colors.foreground,
              ),
            ),
            const SizedBox(height: 6),
            AppText(
              tariffLine(context, ref.watch(moneyProvider), scan.options),
              style: TextStyle(fontSize: 14, color: colors.mutedForeground),
            ),
            const SizedBox(height: 24),

            if (available)
              SizedBox(
                width: double.infinity,
                child: NinjaButton(
                  onPress: _busy ? null : _reserve,
                  child: Text(l10n.reserveThisRoom),
                ),
              )
            else
              AppText(
                l10n.roomNotAvailable,
                style: TextStyle(fontSize: 14, color: colors.mutedForeground),
              ),

            // A table takes orders whatever the clock does
            if (scan.kind == PlaceKind.table) ...[
              const SizedBox(height: 12),
              NinjaButton(
                variant: NinjaButtonVariant.ghost,
                onPress: () => context.go('/menu'),
                child: Text(l10n.orderHere),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// A slow fade in and out while something loads; still under reduced motion.
class _Breathing extends StatefulWidget {
  final Widget child;
  const _Breathing({required this.child});

  @override
  State<_Breathing> createState() => _BreathingState();
}

class _BreathingState extends State<_Breathing> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _controller.value = 1;
      _controller.stop();
    } else if (!_controller.isAnimating) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
        opacity: Tween(begin: 0.55, end: 1.0).animate(CurvedAnimation(parent: _controller, curve: Curves.easeInOut)),
        child: widget.child,
      );
}
