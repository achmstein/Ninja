import 'package:flutter/material.dart';
import '../../../core/motion/motion.dart';
import '../../../core/ui/ui.dart';
import 'hold_form.dart';
import '../../../core/brand/styles.dart';
import '../../../l10n/app_localizations.dart';
import '../models/place.dart';
import 'place_row.dart';

/// The places in the slim layouts: a row each, or two tiles a row. With more
/// than one kind among them, each kind under its own heading, in the order
/// the kinds first come. Quiet, they are there to read (the customer is in a room).
class PlacesLaidOut extends StatelessWidget {
  final List<Place> places;
  final PlacesLayout layout;
  final bool canReserve;

  /// The place whose booking is open beneath it
  final int? openId;
  final bool quiet;
  final ValueChanged<int>? onToggle;
  final ValueChanged<bool>? onDone;

  const PlacesLaidOut({
    super.key,
    required this.places,
    required this.layout,
    this.canReserve = true,
    this.openId,
    this.quiet = false,
    this.onToggle,
    this.onDone,
  });

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final kinds = <PlaceKind>[];
    for (final place in places) {
      if (!kinds.contains(place.kind)) kinds.add(place.kind);
    }
    if (kinds.length < 2) return _group(places);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (i, kind) in kinds.indexed) ...[
          if (i > 0) const SizedBox(height: 16),
          SectionLabel(switch (kind) {
            PlaceKind.room => l10n.ninjaPlacesRooms,
            PlaceKind.table => l10n.ninjaPlacesTables,
            PlaceKind.station => l10n.ninjaPlacesStations,
          }),
          _group(places.where((p) => p.kind == kind).toList()),
        ],
      ],
    );
  }

  bool _open(Place place) => openId == place.id && canReserve;

  Widget _quiet(Widget child) => quiet ? Opacity(opacity: 0.6, child: child) : child;

  Widget _row(Place place) => _quiet(PlaceRow(
        key: ValueKey(place.id),
        room: place,
        canReserve: canReserve,
        open: _open(place),
        onToggle: () => onToggle?.call(place.id),
        onDone: onDone,
      ));

  Widget _tile(Place place) => _quiet(PlaceTile(
        key: ValueKey(place.id),
        room: place,
        canReserve: canReserve,
        open: _open(place),
        onToggle: () => onToggle?.call(place.id),
        onDone: onDone,
      ));

  Widget _group(List<Place> group) {
    if (layout == PlacesLayout.list) {
      // Flat on the page like the app's other lists, a hairline between the places from under
      // their names: many to a screen, read down like a list
      return Builder(
        builder: (context) {
          final theme = context.theme;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final (i, place) in group.indexed) ...[
                if (i > 0) Divider(height: 1, thickness: 1, indent: 20, color: theme.colors.border.withValues(alpha: 0.6)),
                _row(place),
              ],
            ],
          );
        },
      );
    }
    // Two a row; the open one takes a row to itself, its booking beneath it, and the rest pair on after it
    final rows = <Widget>[];
    Place? waiting;
    for (final place in group) {
      if (_open(place)) {
        rows.add(_tile(place));
      } else if (waiting == null) {
        waiting = place;
      } else {
        rows.add(_pair(waiting, place));
        waiting = null;
      }
    }
    if (waiting != null) rows.add(_pair(waiting, null));
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: rows);
  }

  /// Two tiles side by side, as tall as the taller; one alone keeps half the row
  Widget _pair(Place first, Place? second) => IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 12,
          children: [
            Expanded(child: _tile(first)),
            Expanded(child: second == null ? const SizedBox.shrink() : _tile(second)),
          ],
        ),
      );
}

/// The booking beneath a place's face, on the page's own colour, the box
/// growing to take it as the card's does
class WithBooking extends StatelessWidget {
  final Place room;
  final Widget top;
  final bool open;
  final Decoration decoration;
  final double radius;
  final ValueChanged<bool>? onDone;

  const WithBooking({super.key, required this.room, required this.top, required this.open, required this.decoration, required this.radius, this.onDone});

  @override
  Widget build(BuildContext context) {
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: decoration,
      child: AnimatedSize(
        duration: Motion.slow,
        curve: Motion.enter,
        alignment: Alignment.topCenter,
        // Closed, the face alone, so a tile in a row of two can stand as tall as its neighbour
        child: !open
            ? top
            : Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  top,
                  Reveal(
                    child: Container(
                      margin: const EdgeInsets.fromLTRB(6, 0, 6, 6),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(color: context.theme.colors.background, borderRadius: BorderRadius.circular(radius - 6)),
                      child: HoldForm(place: room, onDone: (booked) => onDone?.call(booked)),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}

/// The plus that opens a place's booking; open, it turns to a cross that folds it away
class BookToggle extends StatelessWidget {
  final bool open;
  final double size;
  final Color fill;
  final Color ink;

  const BookToggle({super.key, required this.open, required this.size, required this.fill, required this.ink});

  @override
  Widget build(BuildContext context) => AnimatedRotation(
        turns: open ? 0.125 : 0,
        duration: Motion.base,
        curve: Motion.enter,
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(color: fill, shape: BoxShape.circle),
          child: Icon(LucideIcons.plus, size: size / 2, color: ink),
        ),
      );
}
