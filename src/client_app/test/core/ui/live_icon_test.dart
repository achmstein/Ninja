import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_client/core/ui/ui.dart';

/// The live status icon (client_web's live-icon.tsx): it lives through every act, greets a new status,
/// and under reduce motion stops moving once the status has faded in
Widget _host(LiveStatus status, {bool reduced = false}) => MaterialApp(
  theme: materialThemeFor(NinjaTheme.neutral(Brightness.light)),
  home: MediaQuery(
    data: MediaQueryData(disableAnimations: reduced),
    child: Center(child: LiveIcon(status: status)),
  ),
);

const _stages = [
  LiveStatus(key: 'sent', icon: LucideIcons.send, tone: LiveTone.quiet, act: LiveAct.fly, waiting: true),
  LiveStatus(key: 'confirmed', icon: LucideIcons.check, tone: LiveTone.good, act: LiveAct.draw, progress: 0.25),
  LiveStatus(key: 'preparing', icon: LucideIcons.chefHat, tone: LiveTone.news, act: LiveAct.steam, progress: 0.5),
  LiveStatus(key: 'onTheWay', icon: LucideIcons.bike, tone: LiveTone.news, act: LiveAct.ride, progress: 0.78),
  LiveStatus(key: 'delivered', icon: LucideIcons.house, tone: LiveTone.good, act: LiveAct.pop, progress: 1),
  LiveStatus(key: 'asking', icon: LucideIcons.bellRing, tone: LiveTone.wait, act: LiveAct.ring),
  LiveStatus(key: 'awaitingPayment', icon: LucideIcons.creditCard, tone: LiveTone.wait, act: LiveAct.breathe),
  LiveStatus(key: 'cancelled', icon: LucideIcons.x, tone: LiveTone.bad, act: LiveAct.shake),
];

void main() {
  testWidgets('it goes through every stage, each greeted and acted, a ring of room round the disc', (tester) async {
    for (final status in _stages) {
      await tester.pumpWidget(_host(status));
      for (var i = 0; i < 12; i++) {
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(tester.takeException(), isNull, reason: status.key);
    }
    expect(tester.getSize(find.byType(LiveIcon)), const Size(44 + liveRing * 2, 44 + liveRing * 2));
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('under reduce motion nothing keeps ticking', (tester) async {
    await tester.pumpWidget(_host(_stages[0], reduced: true));
    await tester.pumpWidget(_host(_stages[3], reduced: true));
    await tester.pump(const Duration(seconds: 1));
    expect(tester.binding.hasScheduledFrame, isFalse);
  });
}
