import type { Message } from '../i18n.gen'

// The routes feature's strings, as the web alone has them (lib/i18n/index.ts)
export const routesMessages = {
  // The You page's card for a visitor, the same card the Book page asks with
  youSignInTitle: { en: 'Sign in or create an account', ar: 'سجّل دخول أو اعمل حساب' },
  // The profile of someone who ordered as a guest: who they gave, and that it is not an account
  orderingAsGuest: { en: "You're ordering as a guest", ar: 'انت بتطلب كزائر' },
  signInForBills: {
    en: 'Sign in to see your bills, or order as a guest',
    ar: 'سجل دخول عشان تشوف حسابك، أو اطلب كزائر',
  },
  // The house account says "balance" and "on your tab", never "account",
  // so it never reads like the bills tab (الحساب)
  yourBalance: { en: 'Your balance', ar: 'رصيدك' },
  // Installing the PWA — web only by definition
  installApp: { en: 'Install app', ar: 'نزّل الابلكيشن' },
  // Claiming the account the business added at the counter: the web-only
  // claim* strings; the rest come from the ARB files, shared with the app
  claimDoneHint: {
    en: 'Sign in with {email} to see your points and orders.',
    ar: 'سجل دخول بـ {email} عشان تشوف نقطك وطلباتك.',
  },
  claimDoneSocialHint: {
    en: 'Taking you to your points and orders…',
    ar: 'هندخلك على نقطك وطلباتك…',
  },
  claimSignedInNote: {
    en: "You're signed in with another account. Creating this one signs you out of it.",
    ar: 'انت داخل بحساب تاني. لما تعمل الحساب ده هتخرج منه.',
  },
  showPassword: { en: 'Show password', ar: 'اظهر الباسورد' },
  hidePassword: { en: 'Hide password', ar: 'اخفي الباسورد' },
  confirmingPayment: { en: 'Confirming your payment…', ar: 'بنأكد الدفع…' },
  paymentPaid: { en: 'Payment received', ar: 'الدفع وصل' },
  paymentPaidThanks: { en: 'Thank you!', ar: 'شكرًا!' },
  paymentFailed: { en: "The payment didn't go through", ar: 'الدفع ماتمش' },
  paymentExpired: { en: 'The payment timed out', ar: 'وقت الدفع خلص' },
  paymentRefunded: { en: 'This payment was refunded', ar: 'الفلوس دي رجعتلك' },
  paymentStillConfirming: {
    en: "We're still confirming this payment. Check your bill in a minute.",
    ar: 'لسه بنأكد الدفع. بص على حسابك كمان دقيقة.',
  },
  paymentNotFound: { en: "We couldn't find this payment", ar: 'مش لاقيين الدفعة دي' },
  billClosedNote: { en: 'The bill is closed', ar: 'الحساب اتقفل' },
  backToBills: { en: 'Back to bills', ar: 'ارجع للحساب' },
  backToMenu: { en: 'Back to the menu', ar: 'ارجع للمنيو' },
  paymentReleased: { en: 'The hold on your card was released', ar: 'الحجز على الكارت اتفك' },
  payAheadGettingReady: { en: 'Getting your payment ready…', ar: 'بنجهز الدفع…' },
  payAheadToCheckout: { en: 'Taking you to pay…', ar: 'رايحين للدفع…' },
  payAheadTitle: { en: 'Pay for your order', ar: 'ادفع تمن طلبك' },
  payAheadWithin: { en: 'Pay within {time} to send it to {name}.', ar: 'ادفع خلال {time} عشان الطلب يوصل لـ{name}.' },
  payAheadOutOfTime: { en: "Time's up for this order.", ar: 'وقت الطلب ده خلص.' },
  payAheadPay: { en: 'Pay {amount}', ar: 'ادفع {amount}' },
  payAheadCancel: { en: 'Cancel order', ar: 'الغي الطلب' },
  payAheadCancelled: { en: 'Order cancelled. Nothing was charged.', ar: 'الطلب اتلغى. محدش خصم حاجة.' },
  payAheadCancelFailed: { en: "Couldn't cancel the order", ar: 'معرفناش نلغي الطلب' },
  payAheadStartFailed: { en: "Couldn't start the payment", ar: 'معرفناش نبدأ الدفع' },
  payAheadPaidNote: { en: '{name} has your order.', ar: 'طلبك وصل لـ{name}.' },
  payAheadHeldNote: {
    en: '{name} has your order. Your card is charged once they accept it.',
    ar: 'طلبك وصل لـ{name}. الكارت هيتخصم منه لما يقبل الطلب.',
  },
  payAheadFollow: { en: 'Follow your order', ar: 'تابع طلبك' },
  payAheadOrderCancelled: { en: 'This order was cancelled', ar: 'الطلب ده اتلغى' },
  payAheadNothingCharged: { en: 'Nothing was charged.', ar: 'محدش خصم حاجة.' },
  payAheadNotFound: { en: "We couldn't find this order to pay", ar: 'مش لاقيين الطلب ده عشان يتدفع' },
  // Book (places)
  bookFreeNow: {
    plural: 'count',
    en: { '=0': 'Nothing free right now', '=1': '1 free now', other: '{count} free now' },
    ar: {
      '=0': 'مفيش حاجة فاضية دلوقتي',
      '=1': 'واحدة فاضية دلوقتي',
      '=2': 'اتنين فاضيين دلوقتي',
      other: '{count} فاضيين دلوقتي',
    },
  },
  bookSignInLine: { en: 'Sign in to book', ar: 'سجّل دخول عشان تحجز' },
  ninjaYourBills: { en: 'Your bills', ar: 'حساباتك' },
  ninjaThisMonth: { en: 'this month', ar: 'الشهر ده' },
  ninjaOtherPlaces: { en: 'Other places', ar: 'أماكن تانية' },
  // Branches by where the customer is: the closest first, how far, and the way there
  ninjaBranch: { en: 'Branch', ar: 'الفرع' },
  itemNotFound: { en: "This item isn't on the menu", ar: 'الصنف ده مش في المنيو' },
} satisfies Record<string, Message>
