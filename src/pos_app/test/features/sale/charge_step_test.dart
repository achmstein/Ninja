import 'package:flutter_test/flutter_test.dart';
import 'package:pos_app/features/sale/application/charge_step.dart';
import 'package:pos_app/features/sale/models/sale_delivery.dart';

ChargeStep _step({
  bool onBill = false,
  DeliveryCharge delivery = DeliveryCharge.none,
  bool named = true,
  bool online = true,
  bool callCentre = false,
}) =>
    chargeStep(onBill: onBill, delivery: delivery, customerNamed: named, online: online, callCentre: callCentre);

void main() {
  test('a counter sale goes when online, and is taken on the till when not', () {
    expect(_step(), ChargeStep.send);
    expect(_step(online: false), ChargeStep.offlineCounter);
    expect(_step(named: false), ChargeStep.send);
  });

  test('a round on an open bill is never charged, whatever else holds', () {
    expect(_step(onBill: true, delivery: DeliveryCharge.checking, online: false), ChargeStep.ignore);
  });

  test('a delivery waits for the branch terms, a name, and the server, in that order', () {
    for (final unsure in [DeliveryCharge.checking, DeliveryCharge.failed, DeliveryCharge.notOffered]) {
      expect(_step(delivery: unsure, named: false, online: false), ChargeStep.deliveryTermsUnknown);
    }
    expect(_step(delivery: DeliveryCharge.ready, named: false, online: false), ChargeStep.askName);
    expect(_step(delivery: DeliveryCharge.ready, online: false), ChargeStep.needsServer);
    expect(_step(delivery: DeliveryCharge.ready), ChargeStep.send);
  });

  test('the call centre takes nothing offline: the order is for a branch elsewhere', () {
    expect(_step(callCentre: true, online: false), ChargeStep.needsServer);
    expect(_step(callCentre: true), ChargeStep.send);
  });
}
