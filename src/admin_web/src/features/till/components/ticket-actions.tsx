import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, Minus, Plus, Undo2, XCircle } from 'lucide-react'
import { type TicketDetail, type TicketLineView } from '@ninja/api/sales'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { allOf } from '@ninja/web-core/query-keys'
import { useFeatures } from '@/lib/brand'
import { useLocalized, useT, type TranslationKey } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Field } from '@/components/field'
import { cancelTicketLinesMutation, refundTicketMutation, voidTicketMutation } from '../api/mutations'
import {
  getCurrentShiftQueryKey,
  getOpenTicketsQueryKey,
  getPaymentsQueryKey,
  getRangeReportQueryKey,
  getRefundsQueryKey,
  getTicketHistoryQueryKey,
  getTicketQueryKey,
} from '../api/queries'
import { TENDERS, type TenderName } from './tender'

type Mode = 'refund' | 'cancel' | 'void'
type Entry = { line: TicketLineView; id: number; left: number }

/** What is left of each line a refund can still give back, after earlier credit notes */
function refundable(ticket: TicketDetail): Entry[] {
  const taken = new Map<number, number>()
  for (const refund of ticket.refunds ?? [])
    for (const line of refund.lines ?? [])
      taken.set(toNumber(line.ticketLineId), (taken.get(toNumber(line.ticketLineId)) ?? 0) + toNumber(line.qty))
  return (ticket.lines ?? [])
    .filter((line) => toNumber(line.total) > 0)
    .map((line) => {
      const id = toNumber(line.id)
      return { line, id, left: Math.max(0, toNumber(line.qty) - (taken.get(id) ?? 0)) }
    })
    .filter((entry) => entry.left > 0)
}

/** The items of an open bill that can be cancelled: sold, still there, not paid for already */
function cancellable(ticket: TicketDetail): Entry[] {
  return (ticket.lines ?? [])
    .filter(
      (line) =>
        (line.source === 'Order' || line.source === 'Manual') &&
        toNumber(line.unitPrice) > 0 &&
        toNumber(line.qty) > 0 &&
        !line.paid
    )
    .map((line) => ({ line, id: toNumber(line.id), left: toNumber(line.qty) }))
}

const TITLE: Record<Mode, TranslationKey> = {
  refund: 'billRefundTitle',
  cancel: 'billCancelItemsTitle',
  void: 'billVoidTitle',
}
const HINT: Record<Mode, TranslationKey> = {
  refund: 'billRefundHint',
  cancel: 'billCancelItemsHint',
  void: 'billVoidHint',
}

/**
 * What the business does to a bill from the admin when it was rung up or
 * paid wrong: a settled one is refunded by line (a numbered credit note),
 * an open one has items cancelled or is voided whole. Each asks for the
 * reason, which stays on the bill; the server does the arithmetic.
 */
export function TicketActions({ ticket }: { ticket: TicketDetail }) {
  const t = useT()
  const [mode, setMode] = useState<Mode | null>(null)
  const voided = ticket.voidedAt != null
  const settled = ticket.status === 'Settled'
  const open = ticket.status === 'Open'
  if (voided || (!settled && !open)) return null

  const canRefund = settled && refundable(ticket).length > 0
  const canCancel = open && cancellable(ticket).length > 0
  if (!canRefund && !open) return null
  return (
    <div className='flex flex-wrap gap-2'>
      {canRefund && (
        <Button variant='outline' size='sm' onClick={() => setMode('refund')}>
          <Undo2 />
          {t('billRefund')}
        </Button>
      )}
      {canCancel && (
        <Button variant='outline' size='sm' onClick={() => setMode('cancel')}>
          <XCircle />
          {t('billCancelItems')}
        </Button>
      )}
      {open && (
        <Button variant='outline' size='sm' className='text-destructive' onClick={() => setMode('void')}>
          <Ban />
          {t('billVoid')}
        </Button>
      )}
      {mode && <TicketActionDialog key={mode} mode={mode} ticket={ticket} onClose={() => setMode(null)} />}
    </div>
  )
}

function TicketActionDialog({ mode, ticket, onClose }: { mode: Mode; ticket: TicketDetail; onClose: () => void }) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const features = useFeatures()
  const id = toNumber(ticket.id)
  const entries = mode === 'refund' ? refundable(ticket) : mode === 'cancel' ? cancellable(ticket) : []
  const [qty, setQty] = useState<Record<number, number>>({})
  const [reason, setReason] = useState('')
  const [tender, setTender] = useState<TenderName>('Cash')
  const [stock, setStock] = useState<'Waste' | 'Restock' | ''>('')

  // Where a refund can go: cash, a tab that paid, or the way the bill was paid
  const paidBy = new Set((ticket.payments ?? []).map((p) => p.tender as TenderName))
  const holder = (ticket.payments ?? []).find((p) => p.tender === 'Account' && p.customerId)
  const methods: TenderName[] = [
    'Cash',
    ...(['Card', 'InstaPay'] as const).filter((name) => paidBy.has(name)),
    ...(holder ? (['Account'] as const) : []),
  ]

  // Only an order took stock; the business says what became of the food
  const hasFood = (mode === 'void' ? (ticket.lines ?? []) : entries.map((e) => e.line)).some((l) => l.orderId != null)
  const askStock = mode !== 'refund' && hasFood && features.inventory

  const done = (message: string) => {
    // The bill, the lists it sits in, and every figure a refund or a void moves
    queryClient.invalidateQueries({ queryKey: allOf(getTicketQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getTicketHistoryQueryKey) })
    queryClient.invalidateQueries({ queryKey: getOpenTicketsQueryKey() })
    queryClient.invalidateQueries({ queryKey: allOf(getRefundsQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getPaymentsQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getRangeReportQueryKey) })
    queryClient.invalidateQueries({ queryKey: getCurrentShiftQueryKey() })
    toast.success(message)
    onClose()
  }
  const onError = (error: unknown) => toast.error(refusalOf(error) ?? t('somethingWentWrong'))
  // A retry on a poor line must not become a second command
  const headers = { 'x-requestid': crypto.randomUUID() }

  const refund = useMutation({ ...refundTicketMutation(), onSuccess: () => done(t('billRefunded')), onError })
  const cancel = useMutation({
    ...cancelTicketLinesMutation(),
    onSuccess: () => done(t('billItemsCancelled')),
    onError,
  })
  const voidBill = useMutation({ ...voidTicketMutation(), onSuccess: () => done(t('billVoided')), onError })
  const pending = refund.isPending || cancel.isPending || voidBill.isPending

  const picked = entries.filter((e) => (qty[e.id] ?? 0) > 0)
  const lines = picked.map((e) => ({ lineId: e.id, qty: qty[e.id] }))
  const ready =
    reason.trim() !== '' && (mode === 'void' || picked.length > 0) && (!askStock || stock !== '') && !pending

  const step = (entry: Entry, by: 1 | -1) =>
    setQty((prev) => {
      const unit = Number.isInteger(entry.left) ? 1 : 0.25
      const next = Math.round(((prev[entry.id] ?? 0) + unit * by) * 100) / 100
      return { ...prev, [entry.id]: Math.max(0, Math.min(entry.left, next)) }
    })

  const submit = () => {
    const path = { id }
    const stockDisposition = askStock ? stock : null
    if (mode === 'refund')
      refund.mutate({
        headers,
        path,
        body: {
          lines,
          reason: reason.trim(),
          tender: TENDERS.find((x) => x.name === tender)!.value,
          customerId: tender === 'Account' ? (holder?.customerId ?? null) : null,
          customerName: tender === 'Account' ? (holder?.customerName ?? null) : null,
        },
      })
    else if (mode === 'cancel')
      cancel.mutate({ headers, path, body: { lines, reason: reason.trim(), stockDisposition } })
    else voidBill.mutate({ headers, path, body: { reason: reason.trim(), stockDisposition } })
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className='max-h-[90svh] overflow-y-auto sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t(TITLE[mode])}</DialogTitle>
          <DialogDescription>{t(HINT[mode])}</DialogDescription>
        </DialogHeader>

        {mode !== 'void' && (
          <div className='space-y-2'>
            {entries.map((entry) => (
              <div key={entry.id} className='flex items-center gap-3 rounded-lg border p-2.5 text-sm'>
                <div className='min-w-0 flex-1'>
                  <div className='truncate font-medium'>{localized(entry.line.description)}</div>
                  <div className='text-muted-foreground text-xs tabular-nums'>
                    {entry.left} × {formatEgp(toNumber(entry.line.unitPrice))}
                  </div>
                </div>
                <Button
                  variant='outline'
                  size='icon'
                  className='size-8'
                  aria-label='-'
                  disabled={(qty[entry.id] ?? 0) <= 0}
                  onClick={() => step(entry, -1)}
                >
                  <Minus />
                </Button>
                <span className='w-8 text-center font-medium tabular-nums'>{qty[entry.id] ?? 0}</span>
                <Button
                  variant='outline'
                  size='icon'
                  className='size-8'
                  aria-label='+'
                  disabled={(qty[entry.id] ?? 0) >= entry.left}
                  onClick={() => step(entry, 1)}
                >
                  <Plus />
                </Button>
              </div>
            ))}
            <Button
              variant='link'
              size='sm'
              className='h-auto p-0'
              onClick={() => setQty(Object.fromEntries(entries.map((e) => [e.id, e.left])))}
            >
              {t('billPickEverything')}
            </Button>
          </div>
        )}

        {mode === 'refund' && methods.length > 1 && (
          <Field label={t('billRefundGoesBack')}>
            <ToggleGroup
              type='single'
              variant='outline'
              value={tender}
              onValueChange={(value: string) => value && setTender(value as TenderName)}
              className='w-full'
            >
              {methods.map((name) => (
                <ToggleGroupItem key={name} value={name} className='flex-1 px-3'>
                  {t(TENDERS.find((x) => x.name === name)!.labelKey)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
        )}

        {askStock && (
          <Field label={t('billStockQuestion')}>
            <ToggleGroup
              type='single'
              variant='outline'
              value={stock}
              onValueChange={(value: string) => setStock(value as 'Waste' | 'Restock' | '')}
              className='w-full'
            >
              <ToggleGroupItem value='Restock' className='flex-1 px-3'>
                {t('billStockBack')}
              </ToggleGroupItem>
              <ToggleGroupItem value='Waste' className='flex-1 px-3'>
                {t('billStockWasted')}
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
        )}

        <Field label={t('reason')} htmlFor='bill-action-reason'>
          <Input id='bill-action-reason' value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
        </Field>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant='destructive' disabled={!ready} onClick={submit}>
            {pending && <Spinner />}
            {t(TITLE[mode])}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
