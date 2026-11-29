import type { Message } from '../i18n.gen'

// The accounts feature's strings, as the web alone has them (lib/i18n/index.ts)
export const accountsMessages = {
  oldBalances: { en: 'Old balances', ar: 'أرصدة قديمة' },
  oldBalance: { en: 'Old balance', ar: 'رصيد قديم' },
  oldBalancesHint: {
    en: 'What customers already owed before their tabs were kept here. Each goes on the customer’s tab; no money is taken and the till does not change.',
    ar: 'ما كان على العملاء قبل تسجيل حساباتهم هنا. يُضاف كل مبلغ إلى حساب العميل؛ لا تُحصَّل نقود ولا يتغير الدرج.',
  },
  oldBalancesEmpty: {
    en: 'Pick a customer, type what they owe, press Enter.',
    ar: 'اختر العميل، اكتب ما عليه، ثم اضغط Enter.',
  },
  oldBalancesSave: { en: 'Put on tabs ({count})', ar: 'أضف إلى الحسابات ({count})' },
  oldBalancesSaved: { en: '{count} old balances added', ar: 'أُضيف {count} من الأرصدة القديمة' },
  oldBalancesFailed: {
    en: '{count} could not be added and are still in the list',
    ar: 'تعذّرت إضافة {count} وما زالت في القائمة',
  },
  results: { en: 'Results', ar: 'النتائج' },
} satisfies Record<string, Message>
