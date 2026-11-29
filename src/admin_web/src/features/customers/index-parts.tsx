import { useEffect, useRef, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { useLocale, useT, type TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Spinner } from '@/components/ui/spinner'
import { EntityAvatar } from '@/components/entity-avatar'
import { tierColors, type LoyaltyTier } from '@/features/loyalty/public'
import { formatEgp, relativeTime } from '@/features/orders/public'
import { AddedAtCounterBadge } from './components/counter-customer'
import { type CustomerRow, type CustomerSort } from './sort'

export const route = getRouteApi('/_authenticated/customers/')

// Staff accounts live on the Staff page
export const STAFF_ROLES = 'Admin,Owner,Cashier'

// The whole directory in one read: it is sorted here, by what other services know
export const EVERYONE = 20000

// A search's answers, ranked by the server
export const MOST_FOUND = 200

export const GUESTS_PAGE = 40

// Rows drawn at first, and added each time the end scrolls into view
const DRAWN_AT_A_TIME = 60

export const sortLabels: Record<CustomerSort, TranslationKey> = {
  lastOrder: 'lastOrder',
  spent: 'customerSpent',
  owes: 'owes',
  points: 'customerPoints',
  name: 'name',
}

export type Column = 'lastOrder' | 'orders' | 'spent' | 'owes' | 'points'

export const columnWidths: Record<Column, string> = {
  lastOrder: '8rem',
  orders: '5rem',
  spent: '7rem',
  owes: '7rem',
  points: '6rem',
}

export const columnLabels: Record<Column, TranslationKey> = {
  lastOrder: 'lastOrder',
  orders: 'orders',
  spent: 'customerSpent',
  owes: 'owes',
  points: 'customerPoints',
}

/** A long list drawn a screenful at a time: the rows are all here, the page stays light */
export function DrawnRows({
  rows,
  columns,
  onOpen,
}: {
  rows: CustomerRow[]
  columns: Column[]
  onOpen: (id: string) => void
}) {
  const [drawn, setDrawn] = useState(DRAWN_AT_A_TIME)
  return (
    <ScrollArea className='min-h-0 flex-1'>
      {rows.slice(0, drawn).map((row) => (
        <ListRow key={row.id} row={row} columns={columns} onOpen={onOpen} />
      ))}
      <More more={drawn < rows.length} loading={false} onMore={() => setDrawn((n) => n + DRAWN_AT_A_TIME)} />
    </ScrollArea>
  )
}

/** The end of the list: asks for more when it scrolls into view */
export function More({ more, loading, onMore }: { more: boolean; loading: boolean; onMore: () => void }) {
  const sentinel = useRef<HTMLDivElement>(null)
  const ask = useRef(onMore)
  useEffect(() => {
    ask.current = onMore
  })
  useEffect(() => {
    const node = sentinel.current
    if (!node || !more || loading) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) ask.current()
      },
      { rootMargin: '300px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [more, loading])
  if (!more) return null
  return (
    <div ref={sentinel} className='flex h-10 items-center justify-center'>
      {loading && <Spinner />}
    </div>
  )
}

/**
 * One customer. Across a wide page, a line of columns under their names; on
 * a phone, the name over when they last ordered, with what they owe and
 * their points at the end.
 */
export function ListRow({
  row,
  columns,
  onOpen,
}: {
  row: CustomerRow
  columns: Column[]
  onOpen: (id: string) => void
}) {
  const t = useT()
  const locale = useLocale()
  const [nowMs] = useState(() => Date.now())
  const last = row.lastOrderAt ? relativeTime(row.lastOrderAt, nowMs, t, locale) : undefined
  const owes =
    row.balance > 0 ? <span className='text-destructive font-medium tabular-nums'>{formatEgp(row.balance)}</span> : null
  const points = row.member ? (
    <span className='font-medium tabular-nums' style={{ color: tierColors[row.tier as LoyaltyTier] }}>
      {row.points.toLocaleString(locale)}
    </span>
  ) : null
  const nothing = <span className='text-muted-foreground/60'>–</span>

  const cells: Record<Column, React.ReactNode> = {
    lastOrder: last ?? nothing,
    orders: row.orderCount > 0 ? row.orderCount.toLocaleString(locale) : nothing,
    spent: row.orderCount > 0 ? formatEgp(row.spent) : nothing,
    owes: owes ?? nothing,
    points: points ?? nothing,
  }

  return (
    <button
      type='button'
      className='hover:bg-accent/60 flex w-full items-center gap-3 border-b px-4 py-2.5 text-start text-sm last:border-b-0 md:grid md:grid-cols-[var(--cols)] md:gap-4'
      onClick={() => onOpen(row.id)}
    >
      <div className='flex min-w-0 flex-1 items-center gap-3'>
        <EntityAvatar name={row.name} className='size-8' />
        <div className='min-w-0 flex-1'>
          <div className='flex items-center gap-2'>
            <span className='truncate font-medium'>{row.name}</span>
            {row.guest && <Badge variant='outline'>{t('guestBadge')}</Badge>}
            {row.addedAtCounter && <AddedAtCounterBadge />}
          </div>
          <div className='text-muted-foreground truncate text-xs'>
            {/* On a phone the line under the name carries the last order too */}
            <span className='md:hidden'>
              {last ?? t('noOrdersYet')}
              {row.contact && ' · '}
            </span>
            {row.contact && <span dir='ltr'>{row.contact}</span>}
          </div>
        </div>
      </div>
      {/* Phone: what they owe over their points, at the end of the row */}
      {(owes || points || (row.guest && row.orderCount > 0)) && (
        <div className='flex shrink-0 flex-col items-end text-xs md:hidden'>
          {owes}
          {points && (
            <span>
              {points} <span className='text-muted-foreground'>{t('points')}</span>
            </span>
          )}
          {row.guest && row.orderCount > 0 && <span className='font-medium tabular-nums'>{formatEgp(row.spent)}</span>}
        </div>
      )}
      {columns.map((c) => (
        <span
          key={c}
          className={cn('hidden truncate text-end tabular-nums md:block', c === 'lastOrder' && 'text-muted-foreground')}
        >
          {cells[c]}
        </span>
      ))}
    </button>
  )
}
