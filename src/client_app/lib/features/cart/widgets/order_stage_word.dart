import '../../../l10n/app_localizations.dart';
import '../application/checkout_flow.dart';

/// Where an order has got to, in the customer's words; null for no order
String? orderStageWord(AppLocalizations l10n, OrderStage? stage) => switch (stage) {
      OrderStage.awaitingPayment => l10n.orderStageAwaitingPayment,
      OrderStage.sent => l10n.orderStageSent,
      OrderStage.confirmed => l10n.orderStageConfirmed,
      OrderStage.preparing => l10n.orderStagePreparing,
      OrderStage.onTheWay => l10n.orderStageOnTheWay,
      OrderStage.delivered => l10n.orderStageDelivered,
      OrderStage.notDelivered => l10n.orderStageNotDelivered,
      OrderStage.cancelled => l10n.orderStageCancelled,
      null => null,
    };
