import type { Message } from '../i18n.gen'

// The app feature's strings, as the web alone has them (lib/i18n/index.ts)
export const appMessages = {
  // This browser as an admin device (the profile menu)
  pushNotifications: { en: 'Push notifications', ar: 'الإشعارات' },
  pushBlocked: { en: 'Notifications blocked by the browser', ar: 'المتصفح يحظر الإشعارات' },
  orderWaitingToast: {
    plural: 'minutes',
    en: { other: 'Order #{orderId} has been waiting {minutes} min' },
    ar: {
      one: 'الطلب #\u200F{orderId} ينتظر منذ دقيقة',
      two: 'الطلب #\u200F{orderId} ينتظر منذ دقيقتين',
      few: 'الطلب #\u200F{orderId} ينتظر منذ {minutes} دقائق',
      other: 'الطلب #\u200F{orderId} ينتظر منذ {minutes} دقيقة',
    },
  },
  // Service requests
  newServiceRequest: { en: 'New service request from a room', ar: 'طلب خدمة جديد من غرفة' },
  newOrderToast: { en: 'New order #{orderId}', ar: 'طلب جديد #\u200F{orderId}' },
  newOrderToastFrom: { en: 'New order #{orderId} from {name}', ar: 'طلب جديد #\u200F{orderId} من {name}' },
  // Dashboard card + push
  stockLowToast: { en: '{name} is low: {onHand} {unit} left', ar: '{name} ناقص: المتبقي {onHand} {unit}' },
} satisfies Record<string, Message>
