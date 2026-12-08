/// Whether a bill is a delivery's, read from its label ("#42 · Mona", as
/// Sales names it): Sales says nothing else about it
bool isDeliveryBill(String? label) => RegExp(r'^#\d+(\s·|$)').hasMatch(label?.trim() ?? '');

/// Where an open bill opens: the order screen, its lines beside the menu, a
/// delivery's as a table's, a room's or a tab's. The label is still taken, so
/// the callers say which bill they mean.
String billRoute(int ticketId, {String? label}) => '/order/$ticketId';
