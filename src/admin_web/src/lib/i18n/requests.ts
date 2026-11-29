import type { Message } from '../i18n.gen'

// The requests feature's strings, as the web alone has them (lib/i18n/index.ts)
export const requestsMessages = {
  onIt: { en: 'On it', ar: 'قيد التنفيذ' },
  requestFilterAll: { en: 'All requests', ar: 'كل الطلبات' },
} satisfies Record<string, Message>
