import type { Message } from '../i18n.gen'

// The places feature's strings, as the web alone has them (lib/i18n/index.ts)
export const placesMessages = {
  scanTable: {
    en: 'Scan table',
    ar: 'سكان الكود',
  },
  cameraBlocked: {
    en: "The camera isn't available. Allow it for this app in your phone's settings, or scan the code with the phone's camera.",
    ar: 'الكاميرا مش متاحة. اسمح بيها للتطبيق من إعدادات الموبايل، أو امسح الكود بكاميرا الموبايل.',
  },
  leaveTable: { en: 'Leave table', ar: 'سيب الترابيزة' },
  // The table behind its chip (docs/visit-tab.html). Web first; these move
  // into the ARB files when the mobile app gets the same sheet.
  atTableQuestion: { en: 'At a table?', ar: 'قاعد على ترابيزة؟' },
  atTableScanHint: {
    en: 'Scan the code on it to order and call a waiter',
    ar: 'امسح الكود اللي عليها عشان تطلب وتنادي الويتر',
  },
  orderFromMenu: { en: 'Order from the menu', ar: 'اطلب من المنيو' },
  sinceTime: { en: 'since {time}', ar: 'من {time}' },
  tapToCancel: { en: 'Tap to cancel', ar: 'دوس للإلغاء' },
  requestCancelled: { en: 'Request cancelled', ar: 'الطلب اتلغى' },
  requestAlreadyPickedUp: {
    en: 'Someone is already on the way',
    ar: 'في حد جايلك خلاص',
  },
  // A table carried over from an earlier session is asked about, not assumed
  stillAtTable: { en: 'Still at {name}?', ar: 'لسه على {name}؟' },
  yesStillHere: { en: "Yes, I'm here", ar: 'أيوه، أنا هنا' },
  noLeftTable: { en: 'No, I left', ar: 'لأ، مشيت' },
  // A branch's chip on the booking dial: as short as the chip is narrow
  bookFreeShort: {
    plural: 'count',
    en: { '=0': 'Full', other: '{count} free' },
    ar: { '=0': 'مليان', '=1': 'واحدة فاضية', other: '{count} فاضيين' },
  },
  bookBranches: { en: 'Branches', ar: 'الفروع' },
  bookClockRunning: { en: 'Clock running', ar: 'العداد شغال' },
  bookStartAt: { en: 'Start at', ar: 'ابدأ بـ' },
  ninjaHeldFor: { en: 'Held for you', ar: 'محجوزة ليك' },
  ninjaHoldWalkOver: { en: 'Walk over and show this at the counter', ar: 'تعالى ووري ده للكاشير' },
  ninjaHoldFor: { en: 'For {time}', ar: 'الساعة {time}' },
  ninjaHoldRanOut: {
    en: 'Your hold ran out. {name} may still have it for you.',
    ar: 'وقت الحجز خلص. ممكن {name} لسه ماسكهالك.',
  },
  ninjaRateNow: { en: 'Your rate now', ar: 'سعرك دلوقتي' },
  ninjaPlayedWith: { en: 'With', ar: 'مع' },
  ninjaScanCode: { en: 'Scan the code', ar: 'امسح الكود' },
  ninjaScanCodeHint: { en: 'The code on your table or your room', ar: 'الكود اللي على ترابيزتك أو أوضتك' },
  ninjaRateOnceSwitched: { en: '{price} once the staff switch it', ar: '{price} من أول ما يحوّلوها' },
  ninjaSwitchingTo: { en: 'Switching to {option}', ar: 'بنحوّلها لـ {option}' },
  ninjaStaffSwitching: { en: 'The staff are switching it', ar: 'الموظفين بيحوّلوها' },
  branchOpen: { en: 'Open', ar: 'فاتح' },
  branchNotOrdering: { en: 'Not taking orders now', ar: 'مش بياخد طلبات دلوقتي' },
  branchFar: { en: 'Far from you', ar: 'بعيد عنك' },
  branchClosed: { en: 'Closed', ar: 'مقفول' },
  directions: { en: 'Directions', ar: 'الطريق' },
} satisfies Record<string, Message>
