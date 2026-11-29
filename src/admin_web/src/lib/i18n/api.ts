import type { Message } from '../i18n.gen'

// The api feature's strings, as the web alone has them (lib/i18n/index.ts)
export const apiMessages = {
  staff: { en: 'Staff', ar: 'الموظفون' },
} satisfies Record<string, Message>
