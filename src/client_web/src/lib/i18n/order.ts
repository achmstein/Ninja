import type { Message } from '../i18n.gen'

// The order feature's strings, as the web alone has them (lib/i18n/index.ts)
export const orderMessages = {
  itemCount: {
    plural: 'count',
    en: { '=1': '1 item', other: '{count} items' },
    ar: { '=1': 'صنف واحد', '=2': 'صنفين', other: '{count} أصناف' },
  },
  // Nobody orders as a guest: the tray asks for a sign-in first
  signInToOrder: { en: 'Sign in to order', ar: 'سجّل دخولك عشان تطلب' },
  signInToPay: { en: 'Sign in to pay the bill', ar: 'سجّل دخولك عشان تدفع الحساب' },
  signInToAskTheStaff: { en: 'Sign in to call the staff', ar: 'سجّل دخولك عشان تنادي الويتر' },
  // A cloud kitchen: no table to scan, so the order is collected, and a
  // guest the kitchen does not take signs in to order ahead
  orderToCollect: {
    en: "You'll collect your order at the counter",
    ar: 'هتستلم طلبك من الكاشير',
  },
  confirmTableFirst: {
    en: 'Tell us if you are still at the table first',
    ar: 'قولنا الأول إنت لسه على الترابيزة ولا لأ',
  },
  payAheadPlace: { en: 'Continue to pay', ar: 'كمّل للدفع' },
  payAheadFinishFromDock: {
    en: 'Your order is waiting for its payment: pay it from the bar below.',
    ar: 'طلبك مستني الدفع: ادفعه من الشريط اللي تحت.',
  },
  ninjaRemove: { en: 'Remove', ar: 'شيله' },
  // The dock's way to the order: a tap opens it to look over, and Place order sends it
  ninjaOrder: { en: 'Order', ar: 'اطلب' },
  ninjaSending: { en: 'Sending', ar: 'بيتبعت' },
  ninjaEmptyTray: { en: 'Your order is empty. Tap an item to add it.', ar: 'طلبك فاضي. دوس على صنف تضيفه.' },
  ninjaYourOrder: { en: 'Your order', ar: 'طلبك' },
  ninjaHintTray: { en: 'Your order is here. Tap to see it', ar: 'طلبك هنا. دوس تشوفه' },
  ninjaRemoved: { en: '{name} removed', ar: 'اتشال {name}' },
  ninjaUndo: { en: 'Undo', ar: 'رجّعه' },
  ninjaUseAllPoints: { en: 'Use all', ar: 'استخدمهم كلهم' },
  ninjaPointsOf: { en: 'of {balance}', ar: 'من {balance}' },
} satisfies Record<string, Message>
