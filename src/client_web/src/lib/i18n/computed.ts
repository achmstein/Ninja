import type { Message } from '../i18n.gen'

// The computed feature's strings, as the web alone has them (lib/i18n/index.ts)
export const computedMessages = {
  quantity: { en: 'Quantity', ar: 'الكمية' },
  pointsBalance: { en: 'Points balance', ar: 'رصيد النقط' },
  // Guest checkout: web only. The mobile app always signs in first, so these
  // have no ARB counterpart to share.
  orderAsGuest: { en: 'Order as guest', ar: 'اطلب كزائر' },
  signInInstead: { en: 'Sign in instead', ar: 'أو سجل دخول' },
  // The in-app scanner: an installed app cannot be reached by the phone's camera
  // A demo business's pretend checkout (online payments without a payment account)
  demoCheckoutTitle: {
    en: 'Demo payment',
    ar: 'دفع تجريبي',
  },
  demoCheckoutNote: {
    en: 'Online payments are only being tried out here. No card is charged and no money moves.',
    ar: 'الدفع من الترابيزة هنا لسه تجريبي. مفيش كارت هيتسحب منه ولا فلوس هتتحول.',
  },
  demoPay: {
    en: 'Pay (demo)',
    ar: 'ادفع (تجربة)',
  },
  demoDecline: {
    en: 'Decline',
    ar: 'ارفض',
  },
  demoCardError_number: { en: 'Enter the 16-digit card number.', ar: 'اكتب رقم الكارت الـ ١٦ رقم.' },
  demoCardError_expiry: { en: 'Enter a valid expiry date (MM/YY).', ar: 'اكتب تاريخ انتهاء صحيح (MM/YY).' },
  demoCardError_cvc: { en: 'Enter the 3-digit CVC.', ar: 'اكتب الـ CVC من ٣ أرقام.' },
  demoCardError_name: { en: 'Enter the name on the card.', ar: 'اكتب الاسم اللي على الكارت.' },
  scanTableHint: {
    en: 'Point the camera at the QR code on your table',
    ar: 'وجّه الكاميرا على الكود اللي على الترابيزة',
  },
  // Switching branch while seated is leaving the table, and says so
  switchBranchLeavesTable: {
    en: "You're at {name}. Switching branch leaves it.",
    ar: 'انت على {name}. لو غيرت الفرع هتسيبها.',
  },
  stayAtTable: { en: 'Stay', ar: 'خليك' },
  leaveAndSwitch: { en: 'Leave and switch', ar: 'سيبها وغيّر' },
  // Toast titles (the pill headline; the message expands below it)
  toastSuccess: { en: 'Success', ar: 'تم بنجاح' },
  toastInfo: { en: 'Heads up', ar: 'خد بالك' },
  toastWarning: { en: 'Warning', ar: 'تنبيه' },
  installed: { en: 'Installed', ar: 'اتنزّل' },
  gotIt: { en: 'Got it', ar: 'تمام' },
  howTo: { en: 'How?', ar: 'إزاي؟' },
  seatsAtTable: { en: 'Seats at the table', ar: 'الكراسي على الترابيزة' },
  perPerson: { en: 'per person', ar: 'للفرد' },
  charged: { en: 'Charged', ar: 'اتخصم' },
  ninjaNext: { en: 'Next', ar: 'التالي' },
  ninjaSkip: { en: 'Skip', ar: 'تخطّى' },
  ninjaPrevious: { en: 'Previous question', ar: 'السؤال اللي فات' },
  ninjaMoreAtCheckout: { en: 'Note, promo or points', ar: 'ملاحظة أو كود أو نقط' },
  ninjaHoldLeft: { en: '{time} left to arrive', ar: 'فاضل {time} توصل' },
  ninjaEarlierBills: { en: 'Earlier bills', ar: 'الحسابات اللي فاتت' },
  ninjaChangeBranch: { en: 'Change branch', ar: 'غيّر الفرع' },
  deliveryWhereTo: { en: 'Where to?', ar: 'نوصّل فين؟' },
  deliveryPinSet: { en: 'Location set on the map', ar: 'المكان متحدد على الخريطة' },
  deliveryDirections: { en: 'Directions for the rider', ar: 'وصف للمندوب' },
  deliveryDirectionsHint: {
    en: 'A landmark, the gate, anything that helps',
    ar: 'علامة مميزة، البوابة، أي حاجة تساعد',
  },
  deliveryRider: { en: 'Your rider: {name}', ar: 'المندوب: {name}' },
} satisfies Record<string, Message>
