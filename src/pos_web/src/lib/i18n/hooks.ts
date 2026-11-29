// The hooks feature's strings, as the web alone has them (lib/i18n/index.ts)
export const hooksMessages = {
  newOrderToast: { en: 'New order #{orderId}', ar: 'طلب جديد #\u200F{orderId}' },
  tillOrderToast: { en: 'Order #{orderId} rung up at another till', ar: 'الطلب #\u200F{orderId} اتسجّل من كاشير تاني' },
  tillOrderToastBy: { en: 'Order #{orderId} rung up by {name}', ar: 'الطلب #\u200F{orderId} سجّله {name}' },
  newOrderToastFrom: { en: 'New order #{orderId} from {name}', ar: 'طلب جديد #\u200F{orderId} من {name}' },
  orderWaitingToast: {
    en: 'Order #{orderId} has been waiting {minutes} min',
    ar: 'الطلب #\u200F{orderId} ينتظر منذ {minutes} دقيقة',
  },
  newServiceRequestToast: { en: 'New room request', ar: 'طلب جديد من غرفة' },
  newSentDeliveryToast: {
    en: 'New phone delivery #{orderId} from {branch} ({name})',
    ar: 'توصيل هاتفي جديد #\u200F{orderId} من {branch} ({name})',
  },
  newSentDeliveryToastNoName: {
    en: 'New phone delivery #{orderId} from {branch}',
    ar: 'توصيل هاتفي جديد #\u200F{orderId} من {branch}',
  },
}
