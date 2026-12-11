import type { Message } from '../i18n.gen'

// The staff feature's strings, as the web alone has them (lib/i18n/index.ts)
export const staffMessages = {
  // Staff: cashiers and branch membership
  cashierRole: { en: 'Cashier', ar: 'كاشير' },
  staffRole: { en: 'Role', ar: 'الدور' },
  addStaff: { en: 'Add staff', ar: 'أضف موظفًا' },
  branchesUpdated: { en: 'Branches updated', ar: 'تم تحديث الفروع' },
  cashierCreatedSuccess: { en: 'Cashier account created', ar: 'تم إنشاء حساب الكاشير' },
  riderCreatedSuccess: { en: 'Rider account created', ar: 'تم إنشاء حساب المندوب' },
  initialBranches: { en: 'Branches', ar: 'الفروع' },
  staffAllBranches: { en: 'All branches', ar: 'كل الفروع' },
  editStaffAccount: { en: 'Edit account', ar: 'تعديل الحساب' },
  staffPasswordUnchanged: {
    en: 'Leave empty to keep the current password',
    ar: 'اتركه فارغًا للإبقاء على كلمة المرور الحالية',
  },
  staffEmailTaken: { en: "There's already an account with this email", ar: 'يوجد حساب بهذا البريد الإلكتروني بالفعل' },
  staffPasswordRejected: {
    en: "The password doesn't meet the sign-in rules: try a longer one with letters and numbers",
    ar: 'كلمة المرور لا تستوفي شروط تسجيل الدخول: جرّب كلمة أطول تضم حروفًا وأرقامًا',
  },
  staffAllBranchesHint: {
    en: 'For the call centre: takes phone orders for every branch, including ones opened later',
    ar: 'للكول سنتر: يستقبل الطلبات الهاتفية لكل الفروع، بما فيها التي تُفتح لاحقًا',
  },
  // Staff
  accountUpdated: { en: 'Account updated', ar: 'تم تحديث الحساب' },
  toggleAccountFor: { en: 'Toggle account for {name}', ar: 'تفعيل أو تعطيل حساب {name}' },
  ownerCreatedSuccess: { en: 'Owner created successfully', ar: 'تم إنشاء المالك بنجاح' },
  validEmailRequired: { en: 'A valid email is required', ar: 'يجب إدخال بريد إلكتروني صحيح' },
  addStaffAccount: { en: 'Add staff account', ar: 'إضافة حساب موظف' },
  switchOffAccountQuestion: { en: 'Switch off {name}?', ar: 'إيقاف حساب {name}؟' },
  switchOffAccountConsequence: {
    en: 'They are signed out everywhere at once and cannot sign in until the account is switched on again.',
    ar: 'يُسجَّل خروجه من كل الأجهزة فورًا ولا يستطيع الدخول حتى يُعاد تشغيل الحساب.',
  },
  switchOff: { en: 'Switch off', ar: 'إيقاف' },
} satisfies Record<string, Message>
