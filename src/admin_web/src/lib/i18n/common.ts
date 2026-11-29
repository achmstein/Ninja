import type { Message } from '../i18n.gen'

// The common feature's strings, as the web alone has them (lib/i18n/index.ts)
export const commonMessages = {
  filter: { en: 'Filter...', ar: 'بحث...' },
} satisfies Record<string, Message>
