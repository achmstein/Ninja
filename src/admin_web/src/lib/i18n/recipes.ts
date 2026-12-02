import type { Message } from '../i18n.gen'

// The wizard that writes an ingredient the customer's choices decide (lib/i18n/index.ts)
export const recipesMessages = {
  recipeDone: { en: 'Done', ar: 'تم' },
  recipeAddForGroup: { en: 'Add what changes with', ar: 'أضف ما يتغيّر مع' },
  recipeNext: { en: 'Next', ar: 'التالي' },
  recipeBack: { en: 'Back', ar: 'السابق' },
  recipeStepOf: { en: 'Step {step} of {steps}', ar: 'الخطوة {step} من {steps}' },
  recipeEditSteps: { en: 'Edit step by step', ar: 'تعديل خطوة بخطوة' },
  recipeAskDependsOn: { en: 'Which choices decide the item used?', ar: 'أي الاختيارات تحدد الصنف المستخدم؟' },
  recipeAskDependsOnHint: {
    en: 'Tick every one that changes which stock item comes off the shelf.',
    ar: 'علّم كل اختيار يغيّر الصنف الذي يُخصم من المخزون.',
  },
  recipeAskWhichItem: { en: 'Which item goes with each choice?', ar: 'أي صنف مع كل اختيار؟' },
  recipeAskItem: { en: 'Which item?', ar: 'أي صنف؟' },
  recipeAskAmount: { en: 'How much of it?', ar: 'كم الكمية؟' },
  recipeAskAmountHint: {
    en: 'If the amount differs with a choice, tick it and type an amount for each.',
    ar: 'إن كانت الكمية تختلف مع اختيار، علّمه واكتب الكمية لكل واحد.',
  },
} satisfies Record<string, Message>
