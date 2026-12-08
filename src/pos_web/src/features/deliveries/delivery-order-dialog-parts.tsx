import { useState } from 'react'
import { Check, ExternalLink, Search, Truck } from 'lucide-react'
import type { DeliveryStaffView, RiderView } from '@ninja/api/ordering/types.gen'
import { Button } from '@ninja/ui/button'
import { Input } from '@ninja/ui/input'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'

export function Confirm({
  text,
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  text?: string
  destructive?: boolean
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const t = useT()
  return (
    <div className='flex flex-col gap-2' role='group'>
      {text && <p className='type-detail font-medium'>{text}</p>}
      <div className='grid grid-cols-2 gap-2'>
        <Button variant='outline' className='h-11' disabled={busy} onClick={onCancel}>
          {t('goBack')}
        </Button>
        <Button
          variant={destructive ? 'destructive' : 'default'}
          className='h-11'
          disabled={busy}
          onClick={onConfirm}
          autoFocus
        >
          {t('confirmAction')}
        </Button>
      </div>
    </div>
  )
}

/**
 * One of the branch's riders in the list to give an order to: the name, how
 * they stand in words, and what a tap does said on the row. One who is off
 * duty or has not opened the app is still there to pick, greyed, with why.
 */
function RiderRow({
  rider,
  current,
  disabled,
  onPick,
}: {
  rider: RiderView & { userId: string }
  current: boolean
  disabled: boolean
  onPick: () => void
}) {
  const t = useT()
  const out = toNumber(rider.out)
  const ready = rider.signedIn && rider.onDuty
  const status = !rider.signedIn
    ? t('riderNotSignedIn')
    : rider.onDuty
      ? out > 0
        ? t('riderOut', { count: out })
        : t('riderFree')
      : t('riderOffDuty')
  return (
    <button
      type='button'
      disabled={disabled || current}
      onClick={onPick}
      aria-pressed={current}
      className={cn(
        'flex min-h-14 w-full items-center gap-3 px-3 py-2 text-start transition-colors',
        current ? 'bg-primary/5' : 'hover:bg-accent'
      )}
    >
      <span className='min-w-0 flex-1'>
        <span className={cn('type-body block truncate font-medium', !ready && !current && 'text-muted-foreground')}>
          {rider.name}
        </span>
        {/* Off duty or not signed in is said in words, not only by a fade */}
        <span
          className={cn('type-caption block', ready ? 'text-muted-foreground' : 'text-amber-700 dark:text-amber-400')}
        >
          {status}
        </span>
      </span>
      {current ? (
        <Check className='text-primary size-5 shrink-0' aria-hidden />
      ) : (
        <span
          className={cn(
            'type-detail shrink-0 rounded-md px-3 py-1.5 font-semibold',
            ready ? 'bg-primary text-primary-foreground' : 'border'
          )}
        >
          {t('deliveryGive')}
        </span>
      )}
    </button>
  )
}

/** A connected courier company's job: its system has it, who it sent, and where to follow the courier */
export function CourierJob({ delivery: d, out }: { delivery: DeliveryStaffView; out: boolean }) {
  const t = useT()
  return (
    <div className='bg-background type-detail flex flex-col gap-1.5 rounded-lg border px-3 py-2'>
      <span className='flex items-start gap-1.5'>
        <Truck className='text-muted-foreground mt-0.5 size-4 shrink-0' aria-hidden />
        <span>
          {d.courierName ? (
            <>
              <bdi className='font-medium'>{d.courierName}</bdi>
              {d.courierPhone && (
                <span className='text-muted-foreground'>
                  {' · '}
                  <bdi dir='ltr'>{d.courierPhone}</bdi>
                </span>
              )}
            </>
          ) : !out ? (
            t('deliveryCourierWaiting')
          ) : null}
          <span className='text-muted-foreground type-caption block'>
            {t('deliveryCourierSystemHas', { name: d.courierProvider ?? '' })}
          </span>
        </span>
      </span>
      {d.courierTrackingUrl?.toLowerCase().startsWith('https://') && (
        <a
          href={d.courierTrackingUrl}
          target='_blank'
          rel='noopener noreferrer'
          className='text-primary inline-flex items-center gap-1.5 self-start font-medium underline-offset-4 hover:underline'
        >
          <ExternalLink className='size-4' aria-hidden />
          {t('deliveryCourierTrack')}
        </a>
      )}
    </div>
  )
}

type Rider = RiderView & { userId: string }

/** More riders than this and the list gets a box to find one by name */
const SEARCH_FROM = 8

/** The riders who can take it now first, in the order they came otherwise */
const readyFirst = (riders: readonly Rider[]): Rider[] => [
  ...riders.filter((r) => r.signedIn && r.onDuty),
  ...riders.filter((r) => !(r.signedIn && r.onDuty)),
]

/**
 * The branch's riders to give an order to, as one list. However many there
 * are, the list scrolls inside itself, so the order beside it and the name
 * over it stay where they are; past a handful it has a box to find one by name.
 */
export function RiderList({
  riders,
  currentId,
  disabled,
  onPick,
}: {
  riders: readonly Rider[]
  currentId: string | null | undefined
  disabled: boolean
  onPick: (rider: Rider) => void
}) {
  const t = useT()
  const [find, setFind] = useState('')
  const asked = find.trim().toLowerCase()
  const shown = readyFirst(riders).filter((r) => !asked || (r.name ?? '').toLowerCase().includes(asked))
  return (
    <div className='flex flex-col gap-2'>
      {riders.length > SEARCH_FROM && (
        <div className='relative'>
          <Search
            className='text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2'
            aria-hidden
          />
          <Input
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={t('deliveryFindRider')}
            aria-label={t('deliveryFindRider')}
            type='search'
            autoComplete='off'
            className='bg-background h-11 ps-9'
          />
        </div>
      )}
      {shown.length === 0 ? (
        <p className='text-muted-foreground type-detail px-1 py-2'>{t('deliveryNoRiderFound')}</p>
      ) : (
        <div className='bg-background max-h-[min(22rem,45svh)] divide-y overflow-y-auto overscroll-contain rounded-lg border'>
          {shown.map((r) => (
            <RiderRow
              key={r.userId}
              rider={r}
              current={currentId === r.userId}
              disabled={disabled}
              onPick={() => onPick(r)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
