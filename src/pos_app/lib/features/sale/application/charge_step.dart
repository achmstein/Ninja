import '../models/sale_delivery.dart';

/// What Charge does next with a sale, before anything is sent: the till's rules for when a sale may
/// go, in the order it asks them (the web till's `usePlaceOrder` asks the same)
enum ChargeStep {
  /// A round on an open bill is sent for whoever Send is told, never charged
  ignore,

  /// A delivery the branch's terms do not confirm yet is not charged at all (never as a counter sale)
  deliveryTermsUnknown,

  /// A delivery with nobody named: a rider needs a name at the door, so the form opens again
  askName,

  /// Offline, and what it is needs the server: a delivery, or a call-centre order for a branch elsewhere
  needsServer,

  /// Offline counter sale: taken on the till and paid right here, sent once the server is back
  offlineCounter,

  /// Online and in order: it goes
  send,
}

ChargeStep chargeStep({
  required bool onBill,
  required DeliveryCharge delivery,
  required bool customerNamed,
  required bool online,
  required bool callCentre,
}) {
  if (onBill) return ChargeStep.ignore;
  if (deliveryBlocksCharge(delivery)) return ChargeStep.deliveryTermsUnknown;
  final delivering = delivery == DeliveryCharge.ready;
  if (delivering && !customerNamed) return ChargeStep.askName;
  if ((delivering || callCentre) && !online) return ChargeStep.needsServer;
  if (!online) return ChargeStep.offlineCounter;
  return ChargeStep.send;
}
