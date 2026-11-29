import type { Message } from '../i18n.gen'

// The customers feature's strings, as the web alone has them (lib/i18n/index.ts)
export const customersMessages = {
  // Customers → Old balances: what customers owed before their tabs were kept here
  // Customers → a customer → Merge: one person with two accounts
  mergeCustomer: { en: 'Merge into another customer', ar: 'دمج مع عميل آخر' },
  editCustomerDetails: { en: 'Edit name and phone', ar: 'تعديل الاسم والهاتف' },
  customerDetailsSaved: { en: 'Customer details saved', ar: 'تم حفظ بيانات العميل' },
  mergeCustomerTitle: { en: 'Merge two accounts', ar: 'دمج حسابين' },
  mergeCustomerHint: {
    en: 'For one person who has two accounts. Choose the account to keep.',
    ar: 'لشخص واحد له حسابان. اختر الحساب الذي يبقى.',
  },
  mergeSearchPlaceholder: { en: 'Name or phone of the account to keep…', ar: 'اسم أو هاتف الحساب الذي يبقى…' },
  mergeGoesAway: { en: 'This account goes away', ar: 'هذا الحساب يُلغى' },
  mergeIsKept: { en: 'This account is kept', ar: 'هذا الحساب يبقى' },
  mergeMovesEverything: {
    en: 'The tab, points, orders, bills and reservations all move to the kept account.',
    ar: 'الحساب والنقاط والطلبات والفواتير والحجوزات تنتقل كلها إلى الحساب الباقي.',
  },
  mergeSwitchesOff: {
    en: '{name} is switched off and can no longer sign in.',
    ar: 'يُوقَف حساب {name} ولا يمكنه تسجيل الدخول بعد ذلك.',
  },
  mergeCannotBeUndone: { en: 'This cannot be undone.', ar: 'لا يمكن التراجع عن هذا.' },
  mergeChooseAnother: { en: 'Choose another', ar: 'اختر حسابًا آخر' },
  mergeConfirm: { en: 'Merge', ar: 'دمج' },
  mergeDone: { en: 'Merged into {name}', ar: 'تم الدمج مع {name}' },
  mergeFailed: { en: 'The accounts could not be merged', ar: 'تعذّر دمج الحسابين' },
  enrolInLoyalty: { en: 'Enrol in loyalty', ar: 'الاشتراك في الولاء' },
  usualOrder: { en: 'Usual order', ar: 'الطلب المعتاد' },
  disableAccount: { en: 'Disable account', ar: 'تعطيل الحساب' },
  enableAccount: { en: 'Enable account', ar: 'تفعيل الحساب' },
  accountDisabled: { en: 'Account disabled', ar: 'تم تعطيل الحساب' },
  accountEnabled: { en: 'Account enabled', ar: 'تم تفعيل الحساب' },
  viewAllOrders: { en: 'All orders', ar: 'كل الطلبات' },
  pointsIssuedNet: { en: 'Points issued (less clawbacks)', ar: 'النقاط الممنوحة (بعد الاسترداد)' },
  pointsRedeemed: { en: 'Points redeemed', ar: 'النقاط المستبدلة' },
  pointsOutstanding: { en: 'Points still held', ar: 'النقاط غير المستبدلة' },
  pointsToTier: {
    plural: 'count',
    en: { '=1': '1 point to {tier}', other: '{points} points to {tier}' },
    ar: {
      one: 'متبقٍّ نقطة واحدة للوصول إلى {tier}',
      two: 'متبقٍّ نقطتان للوصول إلى {tier}',
      few: 'متبقٍّ {points} نقاط للوصول إلى {tier}',
      other: 'متبقٍّ {points} نقطة للوصول إلى {tier}',
    },
  },
  eligibleForTier: { en: 'Eligible for {tier}!', ar: 'مؤهل لـ {tier}!' },

  // Accounts
  customersOwing: { en: 'Customers Owing', ar: 'عملاء عليهم مستحقات' },
  unknownCustomer: { en: 'Unknown customer', ar: 'عميل غير معروف' },
  customerSpent: { en: 'Spent', ar: 'أنفق' },
  customerPoints: { en: 'Points', ar: 'النقاط' },
  customerOrdersSpent: {
    plural: 'count',
    en: { '=1': '1 order · {spent}', other: '{count} orders · {spent}' },
    ar: {
      one: 'طلب واحد · {spent}',
      two: 'طلبان · {spent}',
      few: '{count} طلبات · {spent}',
      other: '{count} طلبًا · {spent}',
    },
  },
  customerLastOrdered: { en: 'Last order {when}', ar: 'آخر طلب {when}' },
  owedByCustomer: { en: 'owed by customer', ar: 'مستحق على العميل' },
  customerCredit: { en: 'customer credit', ar: 'رصيد للعميل' },
  recentOrders: { en: 'Recent Orders', ar: 'أحدث الطلبات' },
  notInLoyaltyProgram: { en: 'Not in the loyalty program', ar: 'غير مشترك في برنامج الولاء' },
  pointsUnit: { plural: 'count', en: { '=1': 'point', other: 'points' }, ar: { few: 'نقاط', other: 'نقطة' } },
  // The generated single-form ARB plurals, with every Arabic form
  guestOrderCount: {
    plural: 'count',
    en: { '=1': '1 order', other: '{count} orders' },
    ar: {
      zero: 'لا طلبات',
      one: 'طلب واحد',
      two: 'طلبان',
      few: '{count} طلبات',
      many: '{count} طلبًا',
      other: '{count} طلب',
    },
  },
} satisfies Record<string, Message>
