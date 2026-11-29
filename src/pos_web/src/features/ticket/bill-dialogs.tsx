import type { OnlinePaymentView, TicketDetail, TicketLineView } from '@ninja/api/sales'
import type { StayViewModel } from '@ninja/api/spaces'
import { toNumber } from '@/lib/money'
import { orderIdsOn } from '@/lib/stock-disposition'
import { CustomerCard } from '@/features/customer/customer-card'
import { CustomerSearch } from '@/features/customer/customer-search'
import { stayRoster } from '@/features/places/status'
import { ReceiptSheet, type ReceiptPayment } from '@/features/receipts/receipt-sheet'
import { BillGuards } from './bill-states'
import { BreakdownDialog } from './breakdown-dialog'
import { ChangeTenderDialog } from './change-tender-dialog'
import { DiscardTicketDialog } from './discard-dialog'
import { DiscountDialog } from './discount-dialog'
import { KitchenReprintDialog } from './kitchen-reprint'
import { oneCustomer, ratePercent } from './model/bill'
import { MoveTargetDialog } from './move-target-dialog'
import { RefundDialog } from './refund-dialog'
import { SettleDialog } from './settle-dialog'
import type { BillDialogs as Dialogs } from './use-bill-dialogs'
import type { useBillMoves } from './use-bill-moves'
import { VoidTicketDialog } from './void-dialog'

/**
 * Everything the bill opens on top of itself, and the receipt it keeps ready for paper:
 * the paid one (with what a settle just came to, before the refetched bill lands), or the
 * bill before it is paid.
 */
export function BillDialogs({
  d,
  ticket,
  title,
  lines,
  selectedIds,
  movableCount,
  moves,
  stay,
  liveStay,
  onlinePayments,
  isSettled,
  canPrintBill,
  paymentsOverride,
  onEndSession,
  onPaidAndClosed,
}: {
  d: Dialogs
  ticket: TicketDetail
  title: string
  lines: TicketLineView[]
  selectedIds: ReadonlySet<number>
  movableCount: number
  moves: ReturnType<typeof useBillMoves>
  stay: StayViewModel | undefined
  liveStay: StayViewModel | undefined
  onlinePayments: OnlinePaymentView[] | undefined
  isSettled: boolean
  canPrintBill: boolean
  paymentsOverride: ReceiptPayment[] | undefined
  onEndSession: () => void
  /** The settle sheet closed on a paid bill */
  onPaidAndClosed: () => void
}) {
  const ticketId = toNumber(ticket.id)
  return (
    <>
      <DiscardTicketDialog ticketId={ticketId} open={d.discardOpen} onOpenChange={d.setDiscardOpen} />
      <MoveTargetDialog
        open={d.moving}
        onOpenChange={d.setMoving}
        ticket={ticket}
        count={selectedIds.size}
        allSelected={selectedIds.size >= movableCount}
        suggestedName={oneCustomer(lines.filter((line) => selectedIds.has(toNumber(line.id))))}
        isPending={moves.movePending}
        onPick={(target) => moves.move(Array.from(selectedIds), target)}
      />
      <RefundDialog ticket={ticket} open={d.refundOpen} onOpenChange={d.setRefundOpen} />
      <ChangeTenderDialog
        ticketId={ticketId}
        payment={d.tenderFix}
        onOpenChange={(open) => !open && d.setTenderFix(null)}
      />
      <BillGuards
        pendingOpen={d.settleGuardOpen}
        onPendingOpenChange={d.setSettleGuardOpen}
        onSettleAnyway={() => d.setSettleOpen(true)}
        settleSessionOpen={d.sessionGuardOpen}
        onSettleSessionOpenChange={d.setSessionGuardOpen}
        voidSessionOpen={d.voidGuardOpen}
        onVoidSessionOpenChange={d.setVoidGuardOpen}
        onEndSession={onEndSession}
      />
      <BreakdownDialog ticket={ticket} open={d.breakdownOpen} onOpenChange={d.setBreakdownOpen} percent={ratePercent} />
      <SettleDialog
        ticket={ticket}
        title={title}
        onlinePayments={onlinePayments}
        members={liveStay?.members}
        open={d.settleOpen}
        onOpenChange={(open) => {
          d.setSettleOpen(open)
          // Paid, the bill is done: Done (or the way back) from the settled page goes on
          // to the open bills, not back to a closed bill with nothing left to do on it.
          // Left unpaid, the cashier is back on it
          if (!open && d.settleOutcome) onPaidAndClosed()
        }}
        onSettled={d.setSettleOutcome}
      />
      <VoidTicketDialog
        ticketId={ticketId}
        orderIds={orderIdsOn(lines)}
        open={d.voidOpen}
        onOpenChange={d.setVoidOpen}
      />
      <DiscountDialog ticket={ticket} open={d.discountOpen} onOpenChange={d.setDiscountOpen} />
      <KitchenReprintDialog lines={lines} open={d.reprintOpen} onOpenChange={d.setReprintOpen} />
      {/* The sale pad's own picker, reused: an account, or just a name, with the room's
          people first when this is a room's bill */}
      <CustomerSearch
        open={d.assignOrderIds !== null || d.assignLineIds !== null}
        onOpenChange={(open) => {
          if (!open) d.closeAssign()
        }}
        onPick={(customer) => moves.assign(customer, d.assignOrderIds ?? [], d.assignLineIds ?? [])}
        offered={stayRoster(stay)}
      />
      <CustomerCard customer={d.cardFor} onOpenChange={(open) => !open && d.setCardFor(null)} />
      {isSettled || d.settleOutcome ? (
        <ReceiptSheet
          ticket={ticket}
          paymentsOverride={paymentsOverride}
          receiptNumberOverride={d.settleOutcome?.receiptNumber}
        />
      ) : (
        canPrintBill && <ReceiptSheet ticket={ticket} unpaid />
      )}
    </>
  )
}
