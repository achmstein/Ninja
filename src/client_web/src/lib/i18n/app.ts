import type { Message } from '../i18n.gen'

// The app feature's strings, as the web alone has them (lib/i18n/index.ts)
export const appMessages = {
  // Order status arriving over SignalR. Wording matches the push notifications
  // the mobile app receives for the same events (NotificationMessages.cs), so
  // a customer with both does not read two different sentences.
  orderConfirmedToast: {
    en: 'Your order #{orderId} has been confirmed',
    ar: 'الأوردر بتاعك #\u200F{orderId} اتأكد',
  },
  orderCancelledToast: {
    en: 'Your order #{orderId} has been cancelled',
    ar: 'الأوردر بتاعك #\u200F{orderId} اتلغى',
  },
  toastError: { en: 'Something went wrong', ar: 'في حاجة غلط' },
} satisfies Record<string, Message>
