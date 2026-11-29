import type { Message } from '../i18n.gen'

// The order feature's strings, as the web alone has them (lib/i18n/index.ts)
export const orderMessages = {
  itemCount: {
    plural: 'count',
    en: { '=1': '1 item', other: '{count} items' },
    ar: { '=1': 'صنف واحد', '=2': 'صنفين', other: '{count} أصناف' },
  },
  // Shown when a guest has no table: ordering without one means ordering
  // ahead, which needs an account
  tableOrdersNeedAccount: {
    en: 'Ordering to a table here needs an account. Sign in to order.',
    ar: 'الطلب على الترابيزة هنا محتاج حساب. سجل دخول عشان تطلب.',
  },
  scanTableToOrder: {
    en: 'Scan the QR code on your table to order',
    ar: 'امسح الكود اللي على الترابيزة عشان تطلب',
  },
  // A business that takes guests' orders from anywhere: one without a table is
  // collected at the counter
  guestOrderToCollect: {
    en: "You'll collect your order at the counter",
    ar: 'هتستلم طلبك من الكاشير',
  },
  // A cloud kitchen: no table to scan, so the order is collected, and a
  // guest the kitchen does not take signs in to order ahead
  orderToCollect: {
    en: "You'll collect your order at the counter",
    ar: 'هتستلم طلبك من الكاشير',
  },
  signInToOrderPickup: {
    en: 'Sign in to order ahead and collect it at the counter',
    ar: 'سجل دخول عشان تطلب وتستلم من الكاشير',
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
