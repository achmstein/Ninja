import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { getRealmRoles } from '@/config/oidc-config'
import { Clock } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { useLocalized, useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import { useTakenByText } from '@/features/branch/use-branch-name'
import { billLabel } from '@/features/deliveries/delivery-format'
import { PendingOrders } from '@/features/orders/pending-orders'
import { pendingForTicket, usePendingOrders } from '@/features/orders/use-pending-orders'
import { isRunning } from '@/features/places/status'
import { useStay, useStayActions } from '@/features/places/use-places'
import { printSheets } from '@/features/printing/print-sheets'
import { type ReceiptPayment } from '@/features/receipts/receipt-sheet'
import { saleTotal } from '@/features/sale/cart'
import { totalWith } from '@/features/sending/bill'
import { SendingLines } from '@/features/sending/sending-lines'
import { BillBar } from './bill-bar'
import { BillDialogs } from './bill-dialogs'
import { BillHeader, BillMenu } from './bill-header'
import { BillLineGroups } from './bill-line-groups'
import { CreditNotes, PaidPayments, VoidedRecord } from './bill-record'
import { BillRoom } from './bill-room'
import { BillNotFound, BillSkeleton } from './bill-states'
import { useCanReprintKitchen } from './kitchen-reprint'
import { assignmentFor, billActions, groupByPerson, hasParts, ratePercent } from './model/bill'
import { onlineSummary } from './online-payments'
import { OnlinePaymentsPanel } from './online-payments-panel'
import { useBill } from './use-bill'
import { useBillDialogs } from './use-bill-dialogs'
import { useBillMoves } from './use-bill-moves'
import { useOnlinePayments } from './use-online-payments'

export function TicketScreen({
  ticketId,
  autoSettle = false,
  backTo = '/',
}: {
  ticketId: number
  autoSettle?: boolean
  /** Where Back goes: the floor, or the receipts list that opened this bill. */
  backTo?: '/' | '/receipts'
}) {
  const t = useT()
  const localized = useLocalized()
  const money = useMoney()
  const navigate = useNavigate()
  const auth = useAuth()
  const takenByText = useTakenByText()

  const d = useBillDialogs()
  const [selecting, setSelecting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  // Voiding is Owner-only (the server enforces the same rule)
  const isOwner = getRealmRoles(auth.user).includes('Owner')

  const { ticket, isLoading, ticketGone, mySends, onTheirWay, landed, sendingRef } = useBill(ticketId, backTo)
  const canReprint = useCanReprintKitchen(ticket?.lines ?? [])

  // What guests paid from their phones (online payments), while the bill is
  // open: the till takes only what is left
  const online = useOnlinePayments(ticketId, ticket != null && ticket.status !== 'Settled' && ticket.voidedAt == null)

  // App orders for this table or session that have not been accepted yet —
  // they are not on the bill until someone taps Confirm
  const { pending } = usePendingOrders()

  // A bill with a stay on it — a room's, or a timed table's — gets its time
  // only when the clock stops, so the screen shows the running clock and
  // guards the settle until then. The stay is read by id, not off the open
  // list: once it has ended the bill is still open, and the people there
  // are still its account holders
  const stay = useStay(
    ticket?.sessionId,
    ticket?.sessionId != null && ticket?.settledAt == null && ticket?.voidedAt == null
  )
  const stayActions = useStayActions()

  // Arriving from the sale pad (?settle): the walk-in is standing at the
  // till, so jump straight into taking payment. Once only, and only after
  // the ticket is known to still be open.
  const autoSettleConsumed = useRef(false)
  useEffect(() => {
    if (!autoSettle || autoSettleConsumed.current || !ticket) return
    autoSettleConsumed.current = true
    if (ticket.status !== 'Settled' && ticket.voidedAt == null) {
      d.setSettleOpen(true)
    }
  }, [autoSettle, ticket])

  const moves = useBillMoves({
    ticketId,
    stay,
    onMoved: () => {
      d.setMoving(false)
      setSelecting(false)
      setSelectedIds(new Set())
    },
    onAssigned: () => {
      setSelecting(false)
      setSelectedIds(new Set())
    },
  })

  // Redirecting to the floor — don't flash the stale bill on the way out
  if (ticketGone) {
    return null
  }

  if (isLoading) return <BillSkeleton />

  if (!ticket) return <BillNotFound backTo={backTo} />

  const isSettled = ticket.status === 'Settled'
  // Keyed on voidedAt rather than the status string so a voided ticket
  // renders its tombstone even if the status enum ever gains states
  const isVoided = ticket.voidedAt != null
  const lines = ticket.lines ?? []
  const waiting = isSettled || isVoided ? [] : pendingForTicket(pending, ticket)
  const liveStay = isSettled || isVoided ? undefined : stay
  const runningStay = liveStay && isRunning(liveStay) ? liveStay : undefined
  // Ended, bill still open: the time has landed and the roster stays
  // editable so every share can find its tab
  const endedStay = liveStay && !isRunning(liveStay) ? liveStay : undefined
  const onlinePaid = onlineSummary(ticket.total, online.payments)

  // Lines in arrival order, grouped by whoever they were rung up for (model/bill.ts)
  const groups = groupByPerson(lines)

  // The place is the headline: a cashier arrives here from a tile that said
  // "Table 1" and is standing in front of that table. The kind of place is
  // only spelled out when the name does not already say it — the fallback for
  // a counter ticket, which has no name of its own.
  const typeLabel = ticket.type === 'Room' ? t('room') : ticket.type === 'Table' ? t('table') : t('counter')
  // What identifies this bill: the place it belongs to, or — for a counter
  // tab, which has no place — the name the cashier gave it. Who ordered is a
  // different question, and the line groups below are the honest answer.
  const placeName = localized(ticket.locationName)
  // Who took the order that opened it, and where when another branch sent it here
  const takenBy = takenByText(ticket.takenBy, ticket.takenAtBranchId)
  const location = placeName || typeLabel
  const title = placeName || billLabel(ticket.label).text || typeLabel

  const toggleLine = (id: number) =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleSelecting = () => {
    setSelecting((prev) => !prev)
    setSelectedIds(new Set())
  }

  const movableCount = lines.filter((l) => l.source !== 'SessionTime').length

  // Order lines nobody was named for can still be told whose they are —
  // through Ordering, which owns the order. Manual and session-time lines
  // have no order behind them, so a group of only those offers nothing.
  // Selected lines → who gets them. A whole order goes through Ordering: the
  // customer owns the order and its points, so naming (or re-naming) it moves
  // the points with it. Anything less is a Sales-side snapshot on just those
  // lines — the bill grouping, the receipt, an Account tender — and the
  // points stay where they are.
  const assignSelected = () => {
    const { orderIds, lineIds } = assignmentFor(lines, selectedIds)
    d.openAssign(orderIds, lineIds)
  }

  // What the printed receipt shows right after settling, before the
  // refetched (settled) ticket lands
  const paymentsOverride: ReceiptPayment[] | undefined =
    d.settleOutcome && !ticket.settledAt ? d.settleOutcome.payments : undefined

  const isOpen = !isSettled && !isVoided
  const choosing = selecting && isOpen
  const discount = toNumber(ticket.discount)
  // Nothing on the ticket yet means nothing to audit, so any cashier can
  // discard it. A room ticket is discardable too, but only once its session
  // has ended with nothing on it — while it runs, there is time still to
  // come. Once a line lands, only an owner's void (with its reason) takes it
  // off the floor.
  const { canDiscard, canVoid, canPrintBill } = billActions({
    type: ticket.type,
    sessionEndedAt: ticket.sessionEndedAt,
    lineCount: lines.length,
    sendsCount: mySends.length,
    isOpen,
    isOwner,
  })
  const hasMenu = isOpen || canReprint
  // The bill's parts (menu money, discount, service, VAT, what went back)
  // are one tap away; the bar carries the total
  const showParts = hasParts(ticket)
  const total =
    onTheirWay.length > 0 && !isSettled
      ? totalWith(
          ticket,
          onTheirWay.reduce((sum, x) => sum + saleTotal(x.lines), 0)
        )
      : ticket.total
  const noneChosen = selectedIds.size === 0

  // The room, while there is one: running, its whole panel; ended with the
  // bill still open, the time it came to where the clock stood (its money is
  // a line on the bill now), and the people, still editable so every share
  // finds its tab. Until the stay arrives, its shape
  const stayLoading = isOpen && ticket.sessionId != null && stay === undefined
  const room =
    stayLoading || runningStay || endedStay ? (
      <BillRoom loading={stayLoading} running={runningStay} ended={endedStay} />
    ) : null

  // Every bill is laid out the same: the header across the top, the money
  // and what is done with it in the bar across the foot, so Settle, the
  // Select actions and Print are always in the same place. A room adds only
  // its panel (the clock, the rate, the people, the way to end it) beside
  // the lines; a narrow screen puts it over them.
  return (
    <div className='flex h-[calc(100svh-4rem)] flex-col'>
      <BillHeader
        backTo={backTo}
        title={title}
        ticketNumber={toNumber(ticket.id)}
        status={isSettled ? 'settled' : isVoided ? 'voided' : 'open'}
        receiptNumber={ticket.receiptNumber != null ? toNumber(ticket.receiptNumber) : null}
        selecting={selecting}
        canSelect={lines.length > 0}
        onAddItems={() => navigate({ to: '/order/$ticketId', params: { ticketId: String(ticketId) } })}
        onToggleSelecting={toggleSelecting}
        menu={
          hasMenu && (
            <BillMenu
              isOpen={isOpen}
              discountEnabled={
                !(lines.length === 0 || (toNumber(ticket.subtotal) <= 0 && toNumber(ticket.discount) <= 0))
              }
              discountApplied={discount > 0 ? money(ticket.discount) : null}
              canPrintBill={canPrintBill}
              canReprint={canReprint}
              canDiscard={canDiscard}
              canVoid={canVoid}
              onDiscount={() => d.setDiscountOpen(true)}
              onPrintBill={() => void printSheets()}
              onReprint={() => d.setReprintOpen(true)}
              onDiscard={() => d.setDiscardOpen(true)}
              onVoid={() => (runningStay ? d.setVoidGuardOpen(true) : d.setVoidOpen(true))}
            />
          )
        }
      />

      <div className='flex min-h-0 flex-1 flex-col overflow-y-auto min-[900px]:flex-row min-[900px]:overflow-hidden'>
        {room && (
          // A light tint: the room's own surface beside the bill, not more
          // of its list
          <aside className='min-[900px]:bg-muted/40 shrink-0 p-4 pb-2 min-[900px]:order-last min-[900px]:w-[340px] min-[900px]:overflow-y-auto min-[900px]:border-s min-[900px]:pb-4 xl:w-[380px]'>
            {room}
          </aside>
        )}

        <div className='flex flex-col p-4 min-[900px]:min-w-0 min-[900px]:flex-1 min-[900px]:overflow-y-auto'>
          {/* Who took it, only when another branch did (a phone order sent
              here): why a bill nobody here rang up is on the floor, and whom
              to ask. Taken here, everyone on shift knows */}
          {takenBy && ticket.takenAtBranchId != null && (
            <p className='text-muted-foreground type-detail mb-3'>{takenBy}</p>
          )}

          {/* Confirmed here, they land on this bill — which is why the guard
              stops a settle while any are still waiting */}
          {waiting.length > 0 && (
            <div className='mb-4 flex flex-col gap-2 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3'>
              <div className='flex items-center gap-2 font-semibold'>
                <Clock className='size-5 text-amber-600 dark:text-amber-500' />
                {t('ticketPendingOrders', { count: waiting.length })}
              </div>
              <PendingOrders orders={waiting} />
            </div>
          )}

          {lines.length === 0 ? (
            // Nothing to say while a session runs: the clock in the panel is
            // the bill so far; nor while lines are on their way
            !runningStay &&
            mySends.length === 0 && <p className='text-muted-foreground py-16 text-center'>{t('emptyTicket')}</p>
          ) : (
            <BillLineGroups
              groups={groups}
              choosing={choosing}
              selectedIds={selectedIds}
              onToggle={toggleLine}
              landed={landed}
              location={location}
              onOpenCard={d.setCardFor}
            />
          )}

          {isOpen && <SendingLines ref={sendingRef} sends={mySends} />}

          {isOpen && <OnlinePaymentsPanel payments={online.payments} summary={onlinePaid} billOpen />}

          {isVoided && <VoidedRecord ticket={ticket} />}

          {ticket.settledAt && (ticket.payments?.length ?? 0) > 0 && (
            <PaidPayments ticket={ticket} onFix={d.setTenderFix} />
          )}

          {(ticket.refunds?.length ?? 0) > 0 && <CreditNotes ticket={ticket} />}
        </div>
      </div>

      <BillBar
        choosing={choosing}
        selectedCount={selectedIds.size}
        onBreakdown={showParts ? () => d.setBreakdownOpen(true) : null}
        total={total}
        discount={discount > 0 ? (ticket.discount ?? null) : null}
        discountPercent={ticket.discountRate != null ? ratePercent(ticket.discountRate) : null}
        online={isOpen ? onlinePaid : null}
        runningStay={runningStay}
        mode={
          isVoided
            ? { kind: 'voided' }
            : isSettled
              ? {
                  kind: 'settled',
                  canRefund: isOwner && toNumber(ticket.refundedTotal) < toNumber(ticket.total),
                  onPrint: () => void printSheets(),
                  onRefund: () => d.setRefundOpen(true),
                }
              : choosing
                ? {
                    kind: 'choosing',
                    noneChosen,
                    assignPending: moves.assignPending,
                    movePending: moves.movePending,
                    onAssign: assignSelected,
                    onMove: () => d.setMoving(true),
                  }
                : {
                    kind: 'open',
                    // Not while a guest is at the provider's checkout, nor before every line
                    // charged here is in: the money is never taken against a bill the server
                    // has not got all of
                    settleDisabled: lines.length === 0 || mySends.length > 0 || onlinePaid.pending,
                    confirming: onTheirWay.length > 0,
                    onSettle: () =>
                      runningStay
                        ? d.setSessionGuardOpen(true)
                        : waiting.length > 0
                          ? d.setSettleGuardOpen(true)
                          : d.setSettleOpen(true),
                  }
        }
      />

      <BillDialogs
        d={d}
        ticket={ticket}
        title={title}
        lines={lines}
        selectedIds={selectedIds}
        movableCount={movableCount}
        moves={moves}
        stay={stay}
        liveStay={liveStay}
        onlinePayments={online.payments}
        isSettled={isSettled}
        canPrintBill={canPrintBill}
        paymentsOverride={paymentsOverride}
        onEndSession={() => {
          if (runningStay) stayActions.endStay(toNumber(runningStay.id))
        }}
        onPaidAndClosed={() => navigate({ to: '/' })}
      />
    </div>
  )
}
