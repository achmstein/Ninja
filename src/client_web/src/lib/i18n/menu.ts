import type { Message } from '../i18n.gen'

// The menu feature's strings, as the web alone has them (lib/i18n/index.ts)
export const menuMessages = {
  soldOut: { en: 'Sold out', ar: 'خلص' },
  // The Ninja style (components/ninja)
  ninjaWholeMenu: { en: 'Whole menu', ar: 'المنيو كله' },
  // The options, one question at a time
  ninjaOptional: { en: 'Optional', ar: 'اختياري' },
  ninjaChoose: { en: 'Choose {name}', ar: 'اختار {name}' },
  ninjaAdded: { en: '{name} added', ar: 'اتضاف {name}' },
  ninjaAddItem: { en: 'Add {name}', ar: 'ضيف {name}' },
  ninjaUpNext: { en: 'Up next', ar: 'اللي بعده' },
  ninjaSoldOut: { en: '{name} is sold out right now', ar: '{name} خلص دلوقتي' },
  ninjaBackToCards: { en: 'Back to the cards', ar: 'ارجع للكروت' },
} satisfies Record<string, Message>
