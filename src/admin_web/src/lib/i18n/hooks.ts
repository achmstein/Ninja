import type { Message } from '../i18n.gen'

// The hooks feature's strings, as the web alone has them (lib/i18n/index.ts)
export const hooksMessages = {
  orderHistory: { en: 'Order History', ar: 'سجل الطلبات' },
} satisfies Record<string, Message>
