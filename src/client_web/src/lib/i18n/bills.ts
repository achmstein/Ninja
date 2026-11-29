import type { Message } from '../i18n.gen'

// The bills feature's strings, as the web alone has them (lib/i18n/index.ts)
export const billsMessages = {
  // A confirmed order on its way onto the bill (Sales adds it a moment later)
  addingToBill: {
    en: 'Confirmed, adding to your bill',
    ar: 'اتأكد، بيتضاف على حسابك',
  },
  // Bills: each bill a stack of its rounds
  ninjaRoundCount: {
    plural: 'count',
    en: { '=1': '1 round', other: '{count} rounds' },
    ar: { '=1': 'طلب واحد', '=2': 'طلبين', other: '{count} طلبات' },
  },
  ninjaOpenBill: { en: 'Receipt', ar: 'الإيصال' },
  ninjaHideReceipt: { en: 'Hide the receipt', ar: 'اخفي الإيصال' },
  ninjaBillPrev: { en: 'Previous bill', ar: 'الحساب اللي قبله' },
  ninjaBillNext: { en: 'Next bill', ar: 'الحساب اللي بعده' },
  ninjaBillOf: { en: 'Bill {index} of {count}', ar: 'حساب {index} من {count}' },
} satisfies Record<string, Message>
