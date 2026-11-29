import { useEffect, useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { OnlinePaymentView, TicketDetail } from '@ninja/api/sales/types.gen'
import { allOf } from '@ninja/web-core/query-keys'
import { useFeatures } from '@/lib/brand'
import { toNumber } from '@/lib/money'
import type { OfflinePayment } from '@/features/offline/offline-replay'
import { assignTicketLinesCustomerMutation } from './api/mutations'
import { getTicketQueryKey } from './api/queries'
import { holderShare, settleHolders, unnamedLines, type AccountHolder } from './model/settle'
import { canSettleWith, onlineSummary } from './online-payments'
import { cashNotes, settleAction } from './settle-action'
import { HowPaid, SettledPanel, SettleFoot, SettleHeader, type PendingPayment } from './settle-parts'
import { WhatPaid } from './settle-what-paid'
import { ACCOUNT_TENDER, BASE_TENDERS } from './tenders'
import { useSettleTicket, type SettleOutcome } from './use-settle-ticket'

export type { SettleOutcome }

type SettleDialogProps = {
  ticket: TicketDetail
  /** Names the bill in the header: the place, or the bill's label */
  title?: string
  /**
   * What guests paid from their phones. The server adds every paid one to
   * the settle itself, so the till takes only the rest; while one is still
   * at the checkout the bill cannot settle.
   */
  onlinePayments?: OnlinePaymentView[]
  /**
   * The people in the room, for a room ticket: each is a tab the bill can go
   * on, whether or not they ordered anything themselves.
   */
  members?: { customerId?: string | null; customerName?: string | null }[] | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSettled?: (outcome: SettleOutcome) => void
  /**
   * A counter sale the server cannot be reached for: the money is taken
   * here all the same (cash, card or InstaPay, never a tab), and `settle`
   * queues it and answers with the provisional receipt number it printed
   */
  offline?: {
    settle: (payments: OfflinePayment[], change: number) => Promise<string>
  }
}

/**
 * Take one or more payments against the ticket total, then settle: a page of
 * its own over the bill, framed as the bill is (the header across the top,
 * the money and the Settle across the foot), with what is being paid beside
 * how it is paid on a wide screen. The keypad is the only way to type
 * amounts (no OS keyboard on the till).
 * One button at the foot does what it says: it takes all that is left in the
 * way picked and closes the bill, or, with less than that typed, adds one
 * payment of several.
 * When cash exceeds the remainder, the change due is shown live; the
 * server recomputes it authoritatively on settle.
 */
export function SettleDialog({
  ticket,
  title,
  onlinePayments,
  members,
  open,
  onOpenChange,
  onSettled,
  offline,
}: SettleDialogProps) {
  const features = useFeatures()
  const queryClient = useQueryClient()

  const total = toNumber(ticket.total)
  // What the till takes: the total less what guests paid online
  // ...and less what the till itself took earlier, in parts, while the bill stayed open
  const partPaid = toNumber(ticket.partPaid)
  const onlineOnly = onlineSummary(ticket.total, onlinePayments)
  const online = { ...onlineOnly, remaining: Math.max(0, +(onlineOnly.remaining - partPaid).toFixed(2)) }
  const due = online.remaining

  // Everyone this bill can go on, with their share (model/settle)
  const accountHolders = settleHolders(ticket.lines ?? [], members)

  // A round the till named nobody for, on a bill with more than one tab:
  // whose is it? Listed once, a tap names it (the same call as naming lines
  // on the ticket screen), and ignoring it is fine - the bill settles either
  // way. The room's time is nobody's and never asked about.
  const unnamed = unnamedLines(ticket.lines ?? [])
  const nudge = accountHolders.length > 1 && unnamed.length > 0
  const nameLine = useMutation({
    ...assignTicketLinesCustomerMutation(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: allOf(getTicketQueryKey) }),
  })
  const nameLineFor = (lineId: number, holder: AccountHolder) =>
    nameLine.mutate({
      headers: { 'x-requestid': crypto.randomUUID() },
      path: { id: toNumber(ticket.id) },
      body: { lineIds: [lineId], customerId: holder.id, customerName: holder.name },
    })

  // Settling on account needs tabs switched on and a tab to charge (the
  // server enforces both)
  const tenders =
    !offline && features.tabs && accountHolders.length > 0 ? [...BASE_TENDERS, ACCOUNT_TENDER] : BASE_TENDERS

  const [payments, setPayments] = useState<PendingPayment[]>([])
  const [accountHolder, setAccountHolder] = useState<AccountHolder | null>(null)
  const [tender, setTender] = useState(BASE_TENDERS[0])
  const [amountStr, setAmountStr] = useState('')
  const {
    result,
    busy,
    settle: doSettleWith,
  } = useSettleTicket({ ticket, onlinePayments, offline, due, open, onSettled })

  const paid = payments.reduce((sum, p) => sum + p.amount, 0)
  const remaining = Math.max(0, +(due - paid).toFixed(2))
  const enteredAmount = Number(amountStr || '0')
  // Nothing typed is all that is left: the one-payment happy path is open, tap.
  // Never for a tab: what goes on account is typed, share by share.
  const action = settleAction(tender.name, amountStr === '' ? null : enteredAmount, remaining)
  // Live preview: committed payments plus whatever the tap would take
  const projectedPaid = paid + (action.kind === 'settle' || action.kind === 'none' ? 0 : action.amount)
  const changeDue = Math.max(0, +(projectedPaid - due).toFixed(2))

  // The amount starts afresh whenever the dialog opens or a payment lands
  useEffect(() => {
    if (open && !result) setAmountStr('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, paid, due])

  // Paid online in full while the dialog was open: the bill settled itself
  // on the server, and the ticket screen now shows it closed
  useEffect(() => {
    if (open && !result && ticket.status === 'Settled') onOpenChange(false)
  }, [open, result, ticket.status, onOpenChange])

  useEffect(() => {
    if (!open) {
      setPayments([])
      setAccountHolder(null)
      setTender(BASE_TENDERS[0])
      setAmountStr('')
    }
  }, [open])

  // One account holder needs no choosing
  const chosenHolder = accountHolder ?? (accountHolders.length === 1 ? accountHolders[0] : null)

  // A person's own items, capped at what is still owed (model/settle)
  const shareOf = (holder: AccountHolder | null) => holderShare(holder, remaining)

  const chooseHolder = (holder: AccountHolder) => {
    setAccountHolder(holder)
    setAmountStr(shareOf(holder))
  }

  // Cash, card and InstaPay start from what is still owed; a tab starts
  // from the chosen person's items
  const pickTender = (option: (typeof tenders)[number]) => {
    setTender(option)
    if (option.name !== 'Account') {
      setAmountStr('')
      return
    }
    setAmountStr(shareOf(accountHolder ?? (accountHolders.length === 1 ? accountHolders[0] : null)))
  }

  // An account payment has to name the tab it charges
  const needsHolder = tender.name === 'Account' && !chosenHolder
  /** The payment the button would take now, in the way picked */
  const paymentOf = (amount: number): PendingPayment => ({
    tenderValue: tender.value,
    tenderName: tender.name,
    amount,
    customerId: tender.name === 'Account' ? chosenHolder?.id : undefined,
    customerName: tender.name === 'Account' ? chosenHolder?.name : undefined,
  })

  const removePayment = (index: number) => setPayments((prev) => prev.filter((_, i) => i !== index))

  // What the button can do now. Taking the rest closes the bill in the same
  // tap, so it answers to the same rule as closing it: nobody mid-checkout
  const canAct =
    !busy &&
    (action.kind === 'settle'
      ? canSettleWith(online, paid, payments.length)
      : action.kind === 'add'
        ? !needsHolder
        : action.kind === 'take'
          ? !needsHolder && canSettleWith(online, paid + action.amount, payments.length + 1)
          : false)

  const doSettle = (list = payments) => doSettleWith(list)

  // The one button: it adds the payment typed, or takes the rest and closes
  // the bill with it, or closes a bill that has nothing left to take
  const act = () => {
    if (!canAct) return
    if (action.kind === 'settle') return doSettle()
    if (action.kind === 'add') {
      setPayments((prev) => [...prev, paymentOf(action.amount)])
      setAmountStr('')
      setAccountHolder(null)
      return
    }
    if (action.kind === 'take') {
      const list = [...payments, paymentOf(action.amount)]
      setPayments(list)
      doSettle(list)
    }
  }
  // Cash handed over, one tap: the note it was paid with. Exactly what is left needs no button: it is what is taken with nothing typed
  const notes = tender.name === 'Cash' ? cashNotes(remaining) : []

  const howPaid = (
    <HowPaid
      tenders={tenders}
      tender={tender}
      onPickTender={pickTender}
      holders={accountHolders}
      chosenHolder={chosenHolder}
      onChooseHolder={chooseHolder}
      amountStr={amountStr}
      placeholder={tender.name !== 'Account' && remaining > 0 ? String(remaining) : '0'}
      onAmountChange={setAmountStr}
      notes={notes}
      enteredAmount={enteredAmount}
      busy={busy}
    />
  )
  const whatPaid = (withLines: boolean) => (
    <WhatPaid
      lines={withLines ? (ticket.lines ?? []) : null}
      online={online}
      due={due}
      unnamed={nudge ? unnamed : []}
      holders={accountHolders}
      onName={nameLineFor}
      naming={nameLine.isPending}
      payments={payments}
      onRemove={removePayment}
      busy={busy}
    />
  )

  return (
    <DialogPrimitive.Root
      open={open}
      // Escape and the way back close it, never while the money is on its way
      onOpenChange={(next) => {
        if (!next && busy) return
        onOpenChange(next)
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className='bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 fixed inset-0 z-50 flex flex-col duration-200 outline-none'
        >
          <SettleHeader
            title={title}
            total={total}
            settled={result != null}
            busy={busy}
            onClose={() => onOpenChange(false)}
          />
          {result ? (
            <SettledPanel result={result} onDone={() => onOpenChange(false)} />
          ) : (
            <>
              {/* Wide: what is paid beside how, as the bill's lines sit
                  beside the room's panel. Narrow: how first (the keypad is
                  what the hand is after), then the payments taken */}
              <div className='flex min-h-0 flex-1 max-lg:flex-col max-lg:overflow-y-auto'>
                <div className='p-4 lg:hidden'>
                  {howPaid}
                  <div className='mt-6'>{whatPaid(false)}</div>
                </div>
                <div className='min-w-0 flex-1 overflow-y-auto p-4 max-lg:hidden'>{whatPaid(true)}</div>
                <div className='bg-muted/40 w-[400px] shrink-0 overflow-y-auto border-s p-4 max-lg:hidden xl:w-[440px]'>
                  {howPaid}
                </div>
              </div>
              <SettleFoot
                remaining={remaining}
                changeDue={changeDue}
                action={{ kind: action.kind, amount: 'amount' in action ? action.amount : 0 }}
                tenderName={tender.name}
                canAct={canAct}
                busy={busy}
                onAct={act}
              />
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
