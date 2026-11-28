import { Armchair, Bike, DoorOpen, ShoppingBag, type LucideIcon } from 'lucide-react'
import type { TicketSummary } from '@ninja/api/sales/types.gen'
import type { StayViewModel } from '@ninja/api/spaces/types.gen'
import { useLocalized, useT } from '@/lib/i18n'
import { useMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { BillTitle } from '@/features/deliveries/bill-title'
import { billLabel } from '@/features/deliveries/delivery-format'
import { elapsedSeconds, formatClock, isRunning } from '@/features/places/status'

const typeIcon: Record<string, LucideIcon> = {
  Room: DoorOpen,
  Table: Armchair,
  Counter: ShoppingBag,
}

export function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className='text-muted-foreground type-label'>{children}</h2>
}

/** One card per open bill: the place, its total, the running clock for a
 *  room, and a dot when an order is still waiting to be confirmed onto it. */
export function BillCard({
  ticket,
  stay,
  waiting,
  delivery,
  nowMs,
  fresh,
  onClick,
}: {
  ticket: TicketSummary
  stay: StayViewModel | undefined
  waiting: boolean
  /** The bill of an order going out with a rider */
  delivery: boolean
  nowMs: number
  /** Just opened, or just had something added: the card pops once */
  fresh: boolean
  onClick: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const money = useMoney()

  const type = ticket.type ?? ''
  const Icon = delivery ? Bike : (typeIcon[type] ?? ShoppingBag)
  const typeLabel = type === 'Room' ? t('room') : type === 'Table' ? t('table') : t('counter')
  const title = localized(ticket.locationName) || billLabel(ticket.label).text || typeLabel

  const active = isRunning(stay)

  return (
    <button
      type='button'
      onClick={onClick}
      className={cn(
        'bg-card hover:bg-accent/50 flex min-h-28 flex-col gap-2 rounded-xl border p-3 text-start',
        fresh && 'animate-arrived'
      )}
    >
      <div className='flex items-start gap-2'>
        <Icon className='text-muted-foreground mt-0.5 size-4 shrink-0' />
        {/* Two lines for a name, laid out in the name's own script so a long
            English name in an Arabic till is cut at its end, not its start */}
        <BillTitle title={title} className='type-heading line-clamp-2 min-w-0 flex-1 ltr:text-left rtl:text-right' />
        {waiting && (
          <span className='mt-1.5 size-2.5 shrink-0 rounded-full bg-amber-500' aria-label={t('waitingToConfirm')} />
        )}
      </div>

      {active && (
        <span className='text-muted-foreground type-detail font-mono tabular-nums'>
          {formatClock(elapsedSeconds(stay, nowMs))}
        </span>
      )}

      <span className='type-heading mt-auto tabular-nums'>{money(ticket.total)}</span>
    </button>
  )
}
