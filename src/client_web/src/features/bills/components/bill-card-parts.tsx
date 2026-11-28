import { useQuery } from '@tanstack/react-query'
import { Timer } from 'lucide-react'
import { type OrderSummary } from '@ninja/api/ordering'
import { type BillLineView, type BillView } from '@ninja/api/sales'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { hoursLabel, isSettled, isTimeLine, isUnassigned } from '@/features/bills/bills'
import { getOrderOptions } from '../api/queries'
import { type Round } from './bill-card'

/** The customer's own lines (and the ones nobody's name is on) grouped by the order they came in, newest first. */
export function roundsOf(
  lines: BillLineView[],
  ordersById: Map<number, OrderSummary> | undefined,
  language: string
): Round[] {
  const byOrder = new Map<string, Round>()
  for (const line of lines) {
    const key = line.orderId != null ? `o${line.orderId}` : `l${line.id}`
    let round = byOrder.get(key)
    if (!round) {
      const date = line.orderId != null ? ordersById?.get(Number(line.orderId))?.date : null
      round = {
        key,
        at: timeOf(date, language),
        lines: [],
        unnamed: true,
      }
      byOrder.set(key, round)
    }
    round.lines.push(line)
    if (!isUnassigned(line)) round.unnamed = false
  }
  return [...byOrder.values()].reverse()
}

export function timeOf(date: string | null | undefined, language: string): string | null {
  return date
    ? new Date(date).toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', { hour: 'numeric', minute: '2-digit' })
    : null
}

/** A round's own fill: lighter than the dark slab, or the page's muted on a light card */
export const cardFill = (dark: boolean) =>
  dark ? 'bg-[color-mix(in_oklab,var(--background)_9%,var(--foreground))]' : 'bg-muted'

/** One round's card: an outline while it is on its way to the bill, solid once it is on it */
export function RoundShell({
  dark,
  pending = false,
  children,
}: {
  dark: boolean
  pending?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-[1.25rem] p-3 transition-[background-color,box-shadow] duration-300',
        pending
          ? 'bg-transparent shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,currentColor_30%,transparent)]'
          : cardFill(dark)
      )}
    >
      {children}
    </div>
  )
}

export function RoundCard({ round, dark }: { round: Round; dark: boolean }) {
  const t = useT()
  // A round still on its way has no bill lines yet: its order says what is in it
  const detail = useQuery({
    ...getOrderOptions({ path: { orderId: round.orderId ?? 0 } }),
    enabled: round.pending != null && round.orderId != null,
  })
  const lines: BillLineView[] = round.pending
    ? (detail.data?.orderItems ?? []).map((item, i) => ({
        id: `${round.key}-${i}`,
        description: item.productName,
        details: item.customizationsDescription,
        qty: item.units,
        total: Number(item.units ?? 0) * Number(item.unitPrice ?? 0),
      }))
    : round.lines
  return (
    <RoundShell dark={dark} pending={round.pending != null}>
      <span className='flex items-center justify-between gap-2 empty:hidden'>
        {round.at && <span className='text-muted-foreground text-caption font-semibold'>{round.at}</span>}
        {round.pending && (
          <span className='text-caption ms-auto flex items-center gap-1.5 font-bold text-amber-500'>
            <span className='size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none' />
            {t(round.pending === 'waiting' ? 'waitingToBeConfirmed' : 'addingToBill')}
          </span>
        )}
      </span>
      <div
        className={cn(
          'flex flex-col gap-1 transition-opacity duration-300',
          (round.unnamed || round.pending) && 'opacity-60'
        )}
      >
        {lines.map((line) => (
          <LineRow key={String(line.id)} line={line} />
        ))}
      </div>
    </RoundShell>
  )
}

/** One line of a round, or the place's time, whole */
export function LineRow({ line }: { line: BillLineView }) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const isTime = isTimeLine(line)
  const qty = Number(line.qty ?? 0)
  const details = localized(line.details)
  return (
    <div>
      <div className='text-note flex items-baseline gap-1.5'>
        {isTime ? (
          <Timer className='text-muted-foreground size-3.5 shrink-0 self-center' />
        ) : (
          <span className='text-muted-foreground font-semibold tabular-nums'>{qty}×</span>
        )}
        <span className={cn('min-w-0 flex-1 font-medium', line.paid && 'opacity-50')}>
          {localized(line.description)}
        </span>
        {/* Paid for at the till already, the bill still open: said on the item, which steps back */}
        {line.paid && (
          <span className='text-caption shrink-0 self-center rounded-full bg-emerald-500/12 px-2 font-semibold text-emerald-600 dark:text-emerald-400'>
            {t('paid')}
          </span>
        )}
        <span className={cn('shrink-0 tabular-nums', line.paid && 'opacity-50')}>{price(Number(line.total ?? 0))}</span>
      </div>
      {isTime ? (
        <p className='text-muted-foreground text-caption ms-5 tabular-nums'>
          {t('hoursShort', { count: hoursLabel(qty) })} × {price(Number(line.unitPrice ?? 0))}
          {t('perHourShort')}
        </p>
      ) : (
        details && <p className='text-muted-foreground text-caption ms-5'>{details}</p>
      )}
    </div>
  )
}

/** What the till did with the bill: paid (and on which receipt), on the customer's tab, voided, or still open. */
export function StatusChip({ bill }: { bill: BillView }) {
  const t = useT()
  const base = 'shrink-0 rounded-full px-2.5 py-1 text-caption font-bold tabular-nums'
  if (bill.status === 'Voided') return <span className={cn(base, 'bg-muted text-muted-foreground')}>{t('voided')}</span>
  if (!isSettled(bill)) {
    return (
      <span className={cn(base, 'flex items-center gap-1.5 bg-amber-400/15 text-amber-500')}>
        <span className='size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none' />
        {t('unpaid')}
      </span>
    )
  }
  return (
    <span className={cn(base, 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400')}>
      {bill.paidWith === 'Account' ? t('onYourTab') : t('paid')}
      {bill.receiptNumber != null && ` ${t('receiptShort', { number: Number(bill.receiptNumber) })}`}
    </span>
  )
}
