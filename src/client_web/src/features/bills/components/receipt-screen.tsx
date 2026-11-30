import { NinjaPage } from '@/components/ninja/page/page'
import type { ReceiptPage } from '../use-receipt-page'
import { BillReceipt } from './receipt-view'

/** Ninja's receipt page: the paper, rising onto the page */
export function ReceiptScreen({ ticketId, bill, loadingBill, title }: ReceiptPage) {
  return (
    <NinjaPage title={title} back='/bills'>
      <BillReceipt ticketId={ticketId} bill={bill} loadingBill={loadingBill} />
    </NinjaPage>
  )
}
