import { useLocalized, useT } from '@/lib/i18n'
import { useReceipt } from '@/features/pay/public'
import { useMyBills } from './bills'

/**
 * A bill on its own page, as any theme draws it (a link from elsewhere: a stay, the account): the
 * bill, if it is the visitor's, and its title, the receipt's number once it is printed. Sales says
 * who was on it; anyone else gets the not-found state.
 */
export function useReceiptPage(ticketId: number) {
  const t = useT()
  const localized = useLocalized()
  const bills = useMyBills()
  const bill = bills.data?.find((b) => Number(b.id) === ticketId)
  // Shares the paper's query, for the title
  const printed = useReceipt(ticketId, bill)
  const title = printed.data
    ? t('receiptNumber', { number: Number(printed.data.receiptNumber) })
    : bill?.receiptNumber != null
      ? t('receiptNumber', { number: Number(bill.receiptNumber) })
      : localized(bill?.locationName) || t('receipt')
  return { ticketId, bill, loadingBill: bills.isLoading, title }
}

export type ReceiptPage = ReturnType<typeof useReceiptPage>
