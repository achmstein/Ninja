import type { Message } from '../i18n.gen'

// The shell feature's strings, as the web alone has them (lib/i18n/index.ts)
export const shellMessages = {
  ninjaBillOpen: { en: 'Your bill', ar: 'حسابك' },
  ninjaTableOpen: { en: 'Your table', ar: 'ترابيزتك' },
  dockAboutMinutes: { en: 'about {n} min', ar: 'حوالي {n} د' },
  dockWaiterComing: { en: 'The waiter is on the way', ar: 'الويتر جاي' },
  dockPay: { en: 'Pay', ar: 'ادفع' },
  dockCallRider: { en: 'Call', ar: 'اتصل' },
  dockCallWaiter: { en: 'Call waiter', ar: 'نادي الويتر' },
  dockTableUnconfirmed: { en: 'Waiting for the waiter to confirm the table', ar: 'مستنيين الويتر يأكد الترابيزة' },
  dockOrderHere: { en: 'Order and it comes to you here', ar: 'اطلب وهيوصلك هنا' },
  dockNow: { en: 'Just now', ar: 'دلوقتي' },
  dockNewsComing: { en: 'Someone is on the way to you', ar: 'حد جايلك' },
  dockNewsComingBy: { en: '{name} is on the way to you', ar: '{name} جايلك' },
  dockNewsConfirmed: { en: 'Your order is confirmed', ar: 'طلبك اتأكد' },
  dockNewsRiderNear: { en: '{name} is almost there', ar: '{name} قرّب منك' },
  dockNewsNear: { en: 'Your order is almost there', ar: 'طلبك قرّب يوصل' },
  dockNewsDelivered: { en: 'Your order has arrived', ar: 'طلبك وصل' },
  dockNewsReady: { en: 'Your order is ready, come and collect it 🛍️', ar: 'طلبك جاهز، تعالى خده 🛍️' },
} satisfies Record<string, Message>
