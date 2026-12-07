import type { Message } from '../i18n.gen'

// The order feature's strings, as the web alone has them (lib/i18n/index.ts)
export const orderMessages = {
  itemCount: {
    plural: 'count',
    en: { '=1': '1 item', other: '{count} items' },
    ar: { '=1': 'صنف واحد', '=2': 'صنفين', other: '{count} أصناف' },
  },
  // Away from a table an order needs an account (delivery, or to collect)
  signInToOrder: { en: 'Sign in to order', ar: 'سجّل دخولك عشان تطلب' },
  // At a table nobody needs an account: the table's code is the way in
  scanTableToOrder: {
    en: 'Scan the QR code on your table to order, or sign in to order ahead',
    ar: 'امسح الكود اللي على الترابيزة عشان تطلب، أو سجل دخول وتطلب تستلم',
  },
  // A branch that takes orders at its tables only
  tablesOnlyHere: {
    en: 'Orders here are taken at the tables: scan the QR code on yours',
    ar: 'الطلبات هنا من على الترابيزات بس: امسح الكود اللي على ترابيزتك',
  },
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
  orderSendNote: { en: 'Press it and your order goes straight to the shop', ar: 'لما تدوس، طلبك هيتبعت للمحل على طول' },
  completeToSend: { en: 'One thing left to send your order', ar: 'حاجة واحدة وطلبك يتبعت' },
  orderSentTitle: { en: 'Your order is sent', ar: 'طلبك اتبعت' },
  orderSentNumber: { en: 'Order number {n}', ar: 'رقم طلبك {n}' },
  orderSentGot: { en: '{brand} has it. We will tell you as it moves.', ar: '{brand} استلم طلبك. هنقولك أول بأول.' },
  pointsInvite: { en: 'Sign in below to earn and use your points', ar: 'سجّل دخولك تحت عشان تكسب وتستخدم نقطك' },
  orAtTable: { en: 'Sitting at a table?', ar: 'قاعد على ترابيزة؟' },
  orderStepSend: { en: 'Send the order', ar: 'ابعت الطلب' },
} satisfies Record<string, Message>
