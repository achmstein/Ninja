import type { Message } from '../i18n.gen'

// The components feature's strings, as the web alone has them (lib/i18n/index.ts)
export const componentsMessages = {
  // The About dialog's line under the version
  poweredBy: {
    en: 'Powered by',
    ar: 'بيشتغل على',
  },
} satisfies Record<string, Message>
