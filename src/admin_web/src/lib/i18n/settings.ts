import type { Message } from '../i18n.gen'

// The settings feature's strings, as the web alone has them (lib/i18n/index.ts)
export const settingsMessages = {
  // Settings
  profileSubtitle: { en: 'Your account information and settings.', ar: 'بيانات حسابك وإعداداته.' },
  production: { en: 'Production', ar: 'إنتاج' },
  // Settings pages on the admin's one settings layout (profile, brand, announcements)
  profilePreferences: { en: 'Preferences', ar: 'التفضيلات' },
  profileSignOutHint: {
    en: 'Sign out of the admin on this device.',
    ar: 'سجّل الخروج من لوحة الإدارة على هذا الجهاز.',
  },
} satisfies Record<string, Message>
