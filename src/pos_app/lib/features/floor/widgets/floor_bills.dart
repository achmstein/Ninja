import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/layout/breakpoints.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/motion/motion.dart';
import '../../../core/widgets/skeleton.dart';
import '../../../l10n/app_localizations.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/ticket_summary.dart';
import '../../sale/bill_route.dart';
import '../widgets/bill_card.dart';
import 'floor_parts.dart';

enum FloorFilter { all, room, table, counter }

Widget billCardSkeleton(BuildContext context) {
  final theme = context.theme;
  return Container(
    height: 112,
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(border: Border.all(color: theme.colors.border), borderRadius: BorderRadius.circular(Sizes.radiusCard)),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        skeletonBar(context, widthFactor: 0.7, height: 14),
        skeletonBar(context, widthFactor: 0.4),
        skeletonBar(context, widthFactor: 0.5, height: 18),
      ],
    ),
  );
}

const billGap = 12.0;

/// How many bill cards stand in a row of [maxWidth], and how wide each is.
/// From `sm` up as many as fit at 180 dp or more, none wider than 220 so a
/// lone bill stays a normal card, not a full-width banner; a phone shows two
/// across whatever its width (pos_web's `grid-cols-2`).
(int, double) billColumns(BuildContext context, double maxWidth) {
  // Rounded down, so the two never add up to a hair more than the row
  if (context.isCompact) return (2, ((maxWidth - billGap) / 2).floorToDouble());
  final columns = math.max(1, ((maxWidth + billGap) / (180 + billGap)).floor());
  return (columns, math.min(220.0, (maxWidth - billGap * (columns - 1)) / columns));
}

class FloorBills extends StatefulWidget {
  final List<TicketSummary> bills;
  final List<Widget> above;
  final Set<int> waitingIds;
  final Map<int, String> clocks;
  final FloorFilter filter;
  final ValueChanged<FloorFilter> onFilter;

  /// Whether this tenant has rooms; without them there is no Room filter
  final bool rooms;

  /// Whether the bills scroll by themselves; not on a phone, where the page they are part of does
  final bool scrolls;

  const FloorBills({super.key, 
    required this.bills,
    required this.above,
    required this.waitingIds,
    required this.clocks,
    required this.filter,
    required this.onFilter,
    required this.rooms,
    this.scrolls = true,
  });

  @override
  State<FloorBills> createState() => _BillsState();
}

class _BillsState extends State<FloorBills> {
  bool _searchOpen = false;
  final _search = TextEditingController();

  @override
  void initState() {
    super.initState();
    _search.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  void _closeSearch() {
    _search.clear();
    setState(() => _searchOpen = false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final bills = widget.bills;
    final above = widget.above;
    final waitingIds = widget.waitingIds;
    final clocks = widget.clocks;
    final filter = widget.filter;
    final onFilter = widget.onFilter;
    // Already in place order: rooms, tables, then counter tabs
    final sorted = bills;
    Widget page(List<Widget> children) {
      final column = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children);
      return widget.scrolls ? SingleChildScrollView(child: column) : column;
    }

    if (sorted.isEmpty) return page([...above, EmptyFloor(l10n: l10n)]);

    final counts = {
      FloorFilter.all: sorted.length,
      FloorFilter.room: sorted.where((b) => b.type == TicketType.room).length,
      FloorFilter.table: sorted.where((b) => b.type == TicketType.table).length,
      FloorFilter.counter: sorted.where((b) => b.type == TicketType.counter).length,
    };
    final byType = switch (filter) {
      FloorFilter.all => sorted,
      FloorFilter.room => sorted.where((b) => b.type == TicketType.room).toList(),
      FloorFilter.table => sorted.where((b) => b.type == TicketType.table).toList(),
      FloorFilter.counter => sorted.where((b) => b.type == TicketType.counter).toList(),
    };
    final q = _search.text.trim().toLowerCase();
    // A phone's open search hides the filters, so it looks through every
    // open bill: a filter left on out of sight would hide a match with no
    // sign why. A tablet's filters stay in view beside it, and still apply
    final searchesAll = context.isCompact && _searchOpen;
    final shown = q.isEmpty
        ? byType
        : (searchesAll ? sorted : byType).where((b) {
            final name = (b.locationName?.localized(context) ?? b.label ?? '').toLowerCase();
            return name.contains(q) || '${b.id}'.contains(q);
          }).toList();

    final compact = context.isCompact;
    final searchField = FTextField(
      control: FTextFieldControl.managed(controller: _search),
      hint: l10n.searchBills,
      autofocus: true,
      maxLines: 1,
      prefixBuilder: (context, style, _) => Padding(
        padding: const EdgeInsetsDirectional.only(start: 12),
        child: Icon(FIcons.search, size: Sizes.icon, color: theme.colors.mutedForeground),
      ),
      suffixBuilder: (context, style, _) => FTappable(
        onPress: _closeSearch,
        child: Padding(
          padding: const EdgeInsetsDirectional.only(end: 12),
          child: Icon(FIcons.x, size: Sizes.icon, color: theme.colors.mutedForeground),
        ),
      ),
    );

    // The filters, and the search after them. A tablet wraps them; a phone
    // keeps them on one line that slides sideways, as pos_web's do: wrapped,
    // they took two rows of a screen that has few to give. A phone's open
    // search takes the whole line in place of the filters, as the sale pad's
    // takes the categories' place, and closing it brings them back
    final filters = <Widget>[
              for (final f in FloorFilter.values)
                if ((f == FloorFilter.all || counts[f]! > 0) && (f != FloorFilter.room || widget.rooms))
                  FloorFilterPill(
                    label: switch (f) {
                      FloorFilter.all => l10n.allBills,
                      FloorFilter.room => l10n.rooms,
                      FloorFilter.table => l10n.tables,
                      FloorFilter.counter => l10n.counter,
                    },
                    count: counts[f]!,
                    selected: filter == f,
                    onTap: () => onFilter(f),
                  ),
              // Many bills open? A search that expands from an icon and takes
              // the keyboard straight away, right after the filters.
              if (sorted.length > 6)
                _searchOpen
                    ? SizedBox(width: 220, child: searchField)
                    : SizedBox.square(
                        dimension: Sizes.controlSmall,
                        child: FButton.icon(
                          variant: FButtonVariant.outline,
                          onPress: () => setState(() => _searchOpen = true),
                          child: Icon(FIcons.search, size: Sizes.icon, color: theme.colors.mutedForeground),
                        ),
                      ),
    ];

    return page([
          ...above,
          if (compact && _searchOpen && sorted.length > 6)
            searchField
          else if (compact)
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final (index, child) in filters.indexed) ...[
                    if (index > 0) const SizedBox(width: 8),
                    child,
                  ],
                ],
              ),
            )
          else
            Wrap(spacing: 8, runSpacing: 8, children: filters),
          const SizedBox(height: 12),
          LayoutBuilder(
            builder: (context, constraints) {
              const gap = billGap;
              final (columns, width) = billColumns(context, constraints.maxWidth);
              // Each row as tall as its tallest card, as pos_web's grid rows are: one with a two-line name or a
              // room's clock grows its row, the rest keep the card's least height
              final needs = [
                for (final ticket in shown)
                  BillCard.heightFor(context, ticket, width: width, clock: clocks[ticket.id] != null, waiting: waitingIds.contains(ticket.id)),
              ];
              double rowHeight(int index) {
                final start = index ~/ columns * columns;
                return needs.sublist(start, math.min(start + columns, needs.length)).reduce(math.max);
              }
              // A bill that closes folds away and the others slide up into
              // its place; one that opens slides in. A filter or a search
              // just redraws.
              return ReflowScope(
                child: Presence(
                  epoch: (filter, q),
                  exitDuration: Motion.slow,
                  enter: (context, key, child) => SlideInItem(child: child),
                  exit: (context, key, child, exit) => FoldAway(animation: exit, child: child),
                  builder: (context, children) => Wrap(spacing: gap, runSpacing: gap, children: children),
                  children: [
                    for (final (index, ticket) in shown.indexed)
                      SizedBox(
                        key: ValueKey(ticket.id),
                        width: width,
                        child: ArrivedPop(
                          count: ticket.lineCount,
                          child: BillCard(
                            ticket: ticket,
                            clock: clocks[ticket.id],
                            waiting: waitingIds.contains(ticket.id),
                            height: rowHeight(index),
                            // An open bill opens as the order screen, its lines beside the menu; a
                            // delivery's bill, never added to, on its own page
                            onTap: () => context.go(billRoute(ticket.id, label: ticket.label)),
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
    ]);
  }
}
