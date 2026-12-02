import type { Message } from '../i18n.gen'

// What the recipe editor works out for the owner, in its own words (lib/i18n/index.ts)
export const recipesMessages = {
  recipeSiblingsOffer: {
    en: 'You have {count} kinds of {name}. Use the one that matches the customer’s choice ({groups})?',
    ar: 'لديك {count} أنواع من {name}. هل يُستخدم النوع المطابق لاختيار العميل ({groups})؟',
  },
  recipeUseMatching: { en: 'Yes, the matching one', ar: 'نعم، المطابق' },
  recipeAlwaysThis: { en: 'No, always this one', ar: 'لا، هذا دائمًا' },
  recipeKindBy: { en: 'Kind by {groups}', ar: 'النوع حسب {groups}' },
  recipeMatchesTitle: { en: 'Which kind goes with each choice', ar: 'أي نوع مع كل اختيار' },
  recipeNoMatch: { en: 'Pick one', ar: 'اختر النوع' },
  recipeCorrect: { en: 'Correct', ar: 'صحيح' },
  recipeAllAmounts: { en: 'All amounts', ar: 'كل الكميات' },
  recipeAsIs: { en: 'As they are', ar: 'كما هي' },
  recipeFollowsSize: { en: 'Multiplied with the size', ar: 'يتضاعف مع الحجم' },
} satisfies Record<string, Message>
