import type { Message } from '../i18n.gen'

// Taking back what the storeroom posted by mistake: receipts, counts, transfers, ledger lines, a wrong cost
export const inventoryCorrectionMessages = {
  voidPurchase: { en: 'Void receipt', ar: 'إلغاء الاستلام' },
  voidPurchaseQuestion: { en: 'Void this receipt?', ar: 'إلغاء هذا الاستلام؟' },
  voidPurchaseConsequence: {
    en: 'Its stock comes off the shelf again, the average cost goes back to what it was, and the supplier is no longer owed for it. Receive it again with the right figures.',
    ar: 'تُسحب كميته من المخزون، ويعود متوسط التكلفة إلى ما كان عليه، ولا يبقى للمورد شيء عنه. استلمه من جديد بالأرقام الصحيحة.',
  },
  purchaseVoided: { en: 'Receipt voided', ar: 'تم إلغاء الاستلام' },
  failedToVoidPurchase: { en: 'Could not void the receipt', ar: 'تعذّر إلغاء الاستلام' },
  voidCount: { en: 'Void count', ar: 'إلغاء الجرد' },
  voidCountQuestion: { en: 'Void this count?', ar: 'إلغاء هذا الجرد؟' },
  voidCountConsequence: {
    en: 'Every difference it wrote goes back, so the shelf reads as it did before the count. Count again afterwards if needed.',
    ar: 'كل فرق سجّله الجرد يرجع، فيعود المخزون كما كان قبله. أعد الجرد بعدها إن لزم.',
  },
  countVoided: { en: 'Count voided', ar: 'تم إلغاء الجرد' },
  voidTransfer: { en: 'Void transfer', ar: 'إلغاء التحويل' },
  voidTransferQuestion: { en: 'Void this transfer?', ar: 'إلغاء هذا التحويل؟' },
  voidTransferConsequence: {
    en: 'The stock comes off the branch it went to and back onto the one it left, at the same cost.',
    ar: 'يُخصم المخزون من الفرع الذي وصل إليه ويعود إلى الفرع الذي خرج منه بنفس التكلفة.',
  },
  transferVoided: { en: 'Transfer voided', ar: 'تم إلغاء التحويل' },
  voidMovementQuestion: { en: 'Void this entry?', ar: 'إلغاء هذه الحركة؟' },
  voidMovementConsequence: {
    en: 'The stock goes back the other way, and the cost comes out of that day. Both lines stay on the ledger, marked.',
    ar: 'يرجع المخزون في الاتجاه المعاكس وتخرج تكلفته من ذلك اليوم. يبقى السطران في السجل بعلامة.',
  },
  movementVoided: { en: 'Entry voided', ar: 'تم إلغاء الحركة' },
  failedToVoid: { en: 'Could not void it', ar: 'تعذّر الإلغاء' },
  correctCost: { en: 'Correct the cost', ar: 'تصحيح التكلفة' },
  costPerUnit: { en: 'Cost per {unit}', ar: 'تكلفة {unit}' },
  costReason: { en: 'Why was it wrong?', ar: 'لماذا كانت خاطئة؟' },
  costCorrectionHint: {
    en: 'No stock moves. The ledger keeps the change and the reason.',
    ar: 'لا يتحرك أي مخزون. يحتفظ السجل بالتغيير والسبب.',
  },
  costCorrected: { en: 'Cost corrected', ar: 'تم تصحيح التكلفة' },
  failedToCorrectCost: { en: 'Could not correct the cost', ar: 'تعذّر تصحيح التكلفة' },
} satisfies Record<string, Message>
