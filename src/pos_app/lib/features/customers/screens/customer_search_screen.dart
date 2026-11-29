import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/utils/bidi.dart';
import '../../../core/utils/highlight.dart';
import 'package:ninja_app_core/utils/phone.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../core/widgets/skeleton.dart';
import '../../../l10n/app_localizations.dart';
import '../../sale/models/sale_line.dart';
import '../customer_letters.dart';
import '../dialogs/new_customer_dialog.dart';
import '../recent_customers.dart';
import '../data/customer_search_repository.dart';
import '../../../core/theme/type_roles.dart';
import '../application/customer_directory.dart';

part 'customer_search_screen_view.dart';

const _searchDebounce = Duration(milliseconds: 250);

/// How many customers the list holds before a name has to be typed
const customerListMax = 200;

/// How many matches a typed name brings back
const _matchesMax = 20;

SaleCustomer _saleCustomer(IdentityUser user) =>
    SaleCustomer(id: user.id, name: user.displayName, phone: user.phoneNumber, addedAtCounter: user.addedAtCounter);

/// Finding a customer by name, on the whole screen: the box on its top row and
/// the results right under it, so a tablet's keyboard only ever covers the
/// empty foot. Nothing needs typing to begin with: the people offered first
/// ([quickPicks], a room's), the customers picked lately, then everyone by
/// name, with a strip of letters to jump by the first one. The keyboard waits
/// for a tap on the box. A name that is nobody's yet can go on the order as it
/// is, or be added as a customer, which is the only place a phone number is
/// asked.
///
/// Pops with the [SaleCustomer] picked, or with nothing.
class CustomerSearchScreen extends ConsumerStatefulWidget {
  /// Only people with an account can be picked: no "use this name". For a
  /// room's people and a reservation, where a bare name is nobody
  final bool accountsOnly;

  /// People offered before anything else: the room's, when the sale is a room's
  final List<({String id, String name})> quickPicks;

  /// What the search is for, read out in place of "Choose customer"
  final String? title;

  /// Accounts that cannot be picked, each with where their bill is: one
  /// person, one bill
  final Map<String, String> busy;

  const CustomerSearchScreen({
    super.key,
    this.accountsOnly = false,
    this.quickPicks = const [],
    this.title,
    this.busy = const {},
  });

  @override
  ConsumerState<CustomerSearchScreen> createState() => _CustomerSearchScreenState();
}

class _CustomerSearchScreenState extends ConsumerState<CustomerSearchScreen> {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  final _term = TextEditingController();
  // The text as last seen: a controller also notifies on a cursor move
  String _text = '';
  // The first letter picked from the strip, in place of a typed name
  String? _letter;
  // Adding someone takes the search's place, on the same screen
  bool _adding = false;

  // Everyone, for the list and the letters; nothing until the server answers
  List<IdentityUser>? _everyone;
  bool _everyoneFailed = false;
  List<String> _recent = const [];

  // The matches once a name is typed: what was asked, and what came back
  Timer? _debounce;
  String _search = '';
  List<IdentityUser> _matches = const [];
  bool _loading = false;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _term.addListener(_onTermChanged);
    _loadEveryone();
    _loadRecent();
  }

  /// Whoever the branch last rang something up for, from its bills: the same people on every
  /// till. Until the server answers (offline, or a business not on that release yet) the
  /// customers picked on this tablet stand in
  Future<void> _loadRecent() async {
    List<String> ids;
    try {
      ids = await ref.read(branchRecentCustomersProvider)();
    } catch (_) {
      ids = [for (final c in await readRecentCustomers()) c.id];
    }
    if (mounted) setState(() => _recent = ids);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _term.dispose();
    super.dispose();
  }

  Future<void> _loadEveryone() async {
    try {
      final users = await ref.read(customerDirectoryProvider).search('', max: customerListMax);
      if (mounted) setState(() => _everyone = users);
    } catch (_) {
      if (mounted) setState(() => _everyoneFailed = true);
    }
  }

  void _onTermChanged() {
    if (_term.text == _text) return;
    _text = _term.text;
    final typed = _text.trim();
    _debounce?.cancel();
    setState(() {
      // Typing is its own way to a name: the letter is let go
      _letter = null;
      if (typed.isEmpty) {
        _search = '';
        _matches = const [];
        _loading = false;
        _failed = false;
      }
    });
    if (typed.isNotEmpty) _debounce = Timer(_searchDebounce, _runSearch);
  }

  Future<void> _runSearch() async {
    final search = _term.text.trim();
    if (search.isEmpty || (search == _search && !_failed)) return;
    setState(() {
      _search = search;
      _failed = false;
      _loading = true;
    });
    try {
      final users = await ref.read(customerDirectoryProvider).search(search, max: _matchesMax);
      // A late answer to an older question is dropped
      if (!mounted || _search != search) return;
      setState(() {
        _matches = users;
        _loading = false;
      });
    } catch (_) {
      if (!mounted || _search != search) return;
      setState(() {
        _matches = const [];
        _failed = true;
        _loading = false;
      });
    }
  }

  void _clear() {
    _term.clear();
    setState(() => _letter = null);
  }

  void _pickLetter(String letter) {
    _term.clear();
    setState(() => _letter = _letter == letter ? null : letter);
  }

  void _pick(SaleCustomer customer) {
    // Remembered for next time; the pick does not wait for the tablet's storage
    unawaited(rememberRecentCustomer(customer));
    Navigator.of(context).pop(customer);
  }

  // The customer the form made or found: theirs is the bill, unless one of
  // theirs is already running
  void _added(SaleCustomer added) {
    final onBill = widget.busy[added.id];
    if (onBill != null) {
      showPosToast(context, PosToastType.error, AppLocalizations.of(context)!.alreadyOnBill(onBill));
      return;
    }
    _pick(added);
  }

  @override
  Widget build(BuildContext context) => _screen(context);

}
