import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/layout/breakpoints.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import '../../../core/sending/sending.dart';
import '../../../core/services/branch_names.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../l10n/app_localizations.dart';
import '../../catalog/models/catalog_item.dart';
import '../../catalog/providers/catalog_provider.dart';
import '../../call_centre/call_centre_mode.dart';
import '../../deliveries/providers/deliveries_provider.dart';
import '../../orders/providers/pending_orders_provider.dart';
import '../../places/models/place.dart';
import '../../places/providers/places_provider.dart';
import '../../places/status.dart';
import '../../tickets/models/pricing.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../tickets/providers/pricing_provider.dart';
import '../../tickets/providers/tickets_provider.dart';
import '../../tickets/data/online_payments_repository.dart';
import '../bill_actions.dart';
import '../bill_people.dart';
import '../bill_line_picking.dart';
import '../bill_people_state.dart';
import '../open_bill_state.dart';
import '../sale_charge.dart';
import '../models/sale_delivery.dart';
import '../widgets/sale_delivery_widgets.dart';
import '../models/sale_line.dart';
import '../providers/sale_provider.dart';
import '../till_suggestions.dart';
import '../pending_ticket_customer.dart';
import '../widgets/customer_dialog.dart';
import '../widgets/customize_dialog.dart';
import '../widgets/item_pad.dart';
import '../widgets/view_order_bar.dart';
import '../widgets/bill_menu.dart';
import '../widgets/sale_order_panel.dart';
import '../../../core/theme/type_roles.dart';

part 'sale_pad_order.dart';
part 'sale_pad_view.dart';

/// The running sale as the pad and its order panel both read it: what is on
/// it, who and where it is for, and what that comes to
typedef _Order = ({
  SaleState sale,
  bool synced,
  List<SaleLine> lines,
  SaleCustomer? customer,

  /// On a bill: whose the next items are
  SaleCustomer? forWho,

  /// The open bill, when there is one: as the server has it, the lines
  /// charged here that it has not confirmed yet, and its room's stay
  TicketDetail? ticket,
  List<Sending> sends,
  Set<int> landed,
  Stay? stay,

  /// Everyone the bill already knows: who Send offers first
  List<SaleCustomer> people,
  DeliveryCharge charge,
  bool canDeliver,
  SaleDelivery? delivery,
  double deliveryFee,
  int? deliveryMinutes,
  double total,
  String title,

  /// The named area the delivery was priced by, once the owner has taken it off
  int? goneZoneId,
});

/// The order screen: the menu on one side, the order on the other, for every
/// kind of order.
///
/// With no `ticketId` it is a new sale: a counter sale (charged, then paid on
/// the spot) or a delivery. Given a `ticketId` it is that open bill (a table,
/// a room, a tab): what is on it already sits under what is being rung up,
/// its people are named over the order, a round is sent with one button, and
/// with nothing new the button takes the money. The web till's SalePad is
/// the same.
///
/// This file only puts the parts together: the menu ([ItemPad]), the order
/// ([SaleOrderPanel], in a sheet on a phone), the bill it is rung onto
/// ([OpenBillState]), its people ([BillPeopleState]), what is done to its
/// lines ([BillLinePicking]) and the ways an order is sent ([SaleCharge]).
class SalePadScreen extends ConsumerStatefulWidget {
  final int? ticketId;

  const SalePadScreen({super.key, this.ticketId});

  @override
  ConsumerState<SalePadScreen> createState() => _SalePadScreenState();
}

class _SalePadScreenState extends ConsumerState<SalePadScreen>
    with BillPeopleState<SalePadScreen>, OpenBillState<SalePadScreen>, BillLinePicking<SalePadScreen>, SaleCharge<SalePadScreen>, WidgetsBindingObserver {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  /// The keyboard opening or closing: whether the note is being typed changes
  @override
  void didChangeMetrics() {
    if (_noteFocus.hasFocus) setState(() {});
  }

  int? _activeCategory;
  @override
  final noteField = TextEditingController();

  /// While the note is typed into, the keyboard takes half the column: the
  /// customer row and the suggestions step aside so the note stays in view
  final _noteFocus = FocusNode();

  /// The compact pad's search, always in view over its category list; on a
  /// phone, the one its search button opens in place of the chips
  final _search = TextEditingController();
  bool _searchOpen = false;

  /// The phone's order sheet while it is up. It is a route over the whole
  /// till, so it does not rebuild with the pad: [_padChanged] tells it of
  /// every change the pad makes to itself
  ModalRoute<Object?>? _orderSheet;
  bool _orderSheetOpen = false;
  final _padChanged = ValueNotifier<int>(0);

  @override
  void setState(VoidCallback fn) {
    super.setState(fn);
    _padChanged.value++;
  }

  /// The item rung up last: what it goes well with is offered under the sale
  CatalogItem? _lastAdded;

  @override
  int? get billId => widget.ticketId;

  /// Their usuals open by default; nobody's starts the chips over
  @override
  void whoChanged() => _activeCategory = null;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // Before the first frame: the cashier never sees another destination's cart
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref.read(saleProvider.notifier).setTarget(widget.ticketId);
      noteField.text = ref.read(saleProvider).note;
    });
    noteField.addListener(() => ref.read(saleProvider.notifier).setNote(noteField.text));
    _search.addListener(() => setState(() {}));
    _noteFocus.addListener(() => setState(() {}));
    final ticketId = widget.ticketId;
    if (ticketId != null) {
      // A tab opened for an account: they are who its first round is offered to. Read once, then forgotten
      final opened = pendingTicketCustomer.remove(ticketId);
      if (opened != null) named.add(opened);
      watchBill();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    // Left by a way that did not close the sheet first: it goes with the
    // pad, once this frame is done with the tree
    final sheet = _orderSheet;
    if (sheet != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (sheet.isActive) sheet.navigator?.removeRoute(sheet);
      });
    }
    _padChanged.dispose();
    noteField.dispose();
    _noteFocus.dispose();
    _search.dispose();
    super.dispose();
  }

  /// The attached customer's most-ordered items that are on sale today, in
  /// rank order. Empty for a walk-in or a customer without enough history.
  /// They are a category of their own in the chip row — never a second copy
  /// of an item above the category it also lives in.
  List<CatalogItem> _usualItems(String? customerId, List<CatalogItem> items) {
    if (customerId == null || customerId.isEmpty) return const [];
    final topIds = ref.watch(customerTopItemsProvider(customerId)).value ?? const <int>[];
    if (topIds.isEmpty) return const [];
    final byId = {for (final i in items) i.id: i};
    return [
      for (final id in topIds)
        if (byId[id]?.isAvailable ?? false) byId[id]!,
    ].take(8).toList();
  }

  /// The sale's rows by line, so the one just rung up can be scrolled to
  final Map<String, GlobalKey> _rowKeys = {};

  /// How many times each line has been rung up here, so its row's tint
  /// starts again on every tap, as a line landing on the bill does
  final Map<String, int> _rungUp = {};

  /// Adds [line] and brings its row into view: a new line lands at the end
  /// of a long sale, an extra one of a line already there anywhere in it
  void _add(SaleLine rungUp) {
    // On a bill, for whoever is picked over the order
    final who = forWhoNow;
    final line = who == null ? rungUp : rungUp.forWho(who);
    ref.read(saleProvider.notifier).add(line);
    setState(() => _rungUp[line.key] = (_rungUp[line.key] ?? 0) + 1);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final row = _rowKeys[line.key]?.currentContext;
      if (row == null || !mounted) return;
      Scrollable.ensureVisible(row,
          alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOutCubic);
    });
  }

  Future<void> _tapItem(CatalogItem item, {bool suggested = false}) async {
    if (item.customizations.isNotEmpty) {
      // Pre-fill from their saved choices, if any: a new sale's customer,
      // or the name picked on a bill
      final customerId = onBill ? forWhoNow?.id : ref.read(saleProvider).customer?.id;
      final line = await showCustomizeDialog(context, item, customerId: customerId);
      if (line != null) {
        _add(suggested ? line.suggested() : line);
        if (!suggested) setState(() => _lastAdded = item);
      }
      return;
    }
    _add(SaleLine(
          productId: item.id,
          nameEn: item.name.en,
          nameAr: item.name.ar,
          price: item.unitPrice,
          pictureUrl: item.pictureUrl,
          suggestion: suggested ? 'Till' : null,
        ));
    // A suggestion taken leaves the offer as it was: it never brings on its own
    if (!suggested) setState(() => _lastAdded = item);
  }

  /// A new sale's customer, found by name
  Future<void> _chooseCustomer() async {
    final picked = await showCustomerDialog(context);
    if (picked == null || !mounted) return;
    ref.read(saleProvider.notifier).setCustomer(picked);
  }

  /// The phone's order: the running sale in a sheet nearly the screen's
  /// height, over the menu and the header, as the web till's is
  @override
  Future<void> openOrderSheet() async {
    if (_orderSheetOpen) return;
    _orderSheetOpen = true;
    ModalRoute<Object?>? opened;
    await showFSheet<void>(
      context: context,
      useRootNavigator: true,
      side: FLayout.btt,
      mainAxisMaxRatio: null,
      // The lines scroll inside it: a drag is theirs, not the sheet's
      draggable: false,
      // The sheet keeps its place and gives its foot to the keyboard itself
      resizeToAvoidBottomInset: false,
      builder: (sheetContext) {
        opened = _orderSheet = ModalRoute.of(sheetContext);
        // Another route: a change on the pad or in the sale reaches it
        // through these two, not through the pad's own rebuild
        return ListenableBuilder(
          listenable: _padChanged,
          builder: (context, _) => Consumer(builder: (context, ref, _) => _orderSheetBody(context, ref)),
        );
      },
    );
    // A sheet closed by the charge has been forgotten already, and one
    // opened since is not this one
    if (identical(_orderSheet, opened)) {
      _orderSheet = null;
      _orderSheetOpen = false;
    }
  }

  /// Takes the order sheet away at once, whatever is on it: the flow has
  /// moved on to the bill or the floor, which are under it
  @override
  void closeOrderSheet() {
    final route = _orderSheet;
    _orderSheet = null;
    _orderSheetOpen = false;
    if (route != null && route.isActive) route.navigator?.removeRoute(route);
  }

  /// The phone's search: in place of the chips while it is open, and closing
  /// it brings the category back
  void _toggleSearch() {
    if (_searchOpen) _search.clear();
    setState(() => _searchOpen = !_searchOpen);
  }

  /// A category picked leaves the search: the list is the way in now
  void _pickCategory(int id) {
    if (_search.text.isNotEmpty) _search.clear();
    setState(() => _activeCategory = id);
  }

  @override
  Widget build(BuildContext context) => _screen(context);

}
