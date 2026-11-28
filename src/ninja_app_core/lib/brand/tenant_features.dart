
/// The switches a tenant can turn off. Every one is on until the brand is
/// known, so nothing flashes off and back at startup.
class TenantFeatures {
  final bool reservations;
  final bool timeBilling;
  final bool loyalty;
  final bool tabs;
  final bool inventory;
  final bool finance;
  final bool payroll;
  final bool kds;

  /// Guests pay or split the bill online. An add-on the business buys and turns
  /// on, so off until the brand says otherwise (and when a stack older than
  /// it says nothing).
  final bool onlinePayments;

  /// The business's own delivery: the till's board, taking a delivery over the
  /// phone, the rider app, and ordering one in the customer app. An add-on it
  /// buys. The staff apps take it as on until the brand says otherwise (a stack
  /// older than the switch delivered before delivery was sold on its own); the
  /// customer app as off ([customerUnsaid]).
  final bool delivery;

  /// A call centre takes the business's phone orders: an account given every
  /// branch gets the till's call-centre mode, and a branch till stops offering
  /// to send an order to another branch. An add-on; off until the brand says.
  final bool callCentre;

  const TenantFeatures({
    this.reservations = true,
    this.timeBilling = true,
    this.loyalty = true,
    this.tabs = true,
    this.inventory = true,
    this.finance = true,
    this.payroll = true,
    this.kds = true,
    this.onlinePayments = false,
    this.delivery = true,
    this.callCentre = false,
  });

  /// What the staff apps take until the brand says otherwise
  static const all = TenantFeatures();

  /// What the customer app takes until the brand says otherwise: no delivery
  static const customerUnsaid = TenantFeatures(delivery: false);

  /// A switch the brand does not name takes its value from [unsaid]
  factory TenantFeatures.fromJson(Map<String, dynamic> json, {TenantFeatures unsaid = all}) => TenantFeatures(
        // A cache from before the split says "spaces" for both
        reservations: json['reservations'] as bool? ?? json['spaces'] as bool? ?? true,
        timeBilling: json['timeBilling'] as bool? ?? json['spaces'] as bool? ?? true,
        loyalty: json['loyalty'] as bool? ?? true,
        tabs: json['tabs'] as bool? ?? true,
        inventory: json['inventory'] as bool? ?? true,
        finance: json['finance'] as bool? ?? true,
        payroll: json['payroll'] as bool? ?? true,
        kds: json['kds'] as bool? ?? true,
        // A cache from before the rename says "payAtTable"
        onlinePayments: json['onlinePayments'] as bool? ?? json['payAtTable'] as bool? ?? false,
        delivery: json['delivery'] as bool? ?? unsaid.delivery,
        callCentre: json['callCentre'] as bool? ?? unsaid.callCentre,
      );

  Map<String, dynamic> toJson() => {
        'reservations': reservations,
        'timeBilling': timeBilling,
        'loyalty': loyalty,
        'tabs': tabs,
        'inventory': inventory,
        'finance': finance,
        'payroll': payroll,
        'kds': kds,
        'onlinePayments': onlinePayments,
        'delivery': delivery,
        'callCentre': callCentre,
      };

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantFeatures &&
          other.callCentre == callCentre &&
          other.reservations == reservations &&
          other.timeBilling == timeBilling &&
          other.loyalty == loyalty &&
          other.tabs == tabs &&
          other.inventory == inventory &&
          other.finance == finance &&
          other.payroll == payroll &&
          other.kds == kds &&
          other.onlinePayments == onlinePayments &&
          other.delivery == delivery;

  @override
  int get hashCode =>
      Object.hash(reservations, timeBilling, loyalty, tabs, inventory, finance, payroll, kds, onlinePayments, delivery, callCentre);
}
