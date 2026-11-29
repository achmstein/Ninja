import type { Message } from '../i18n.gen'

// The common feature's strings, as the web alone has them (lib/i18n/index.ts)
export const commonMessages = {
  tryAgain: { en: 'Try again', ar: 'جرب تاني' },
} satisfies Record<string, Message>
