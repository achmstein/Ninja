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
} satisfies Record<string, Message>
