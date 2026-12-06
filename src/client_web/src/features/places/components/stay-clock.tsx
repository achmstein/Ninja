import { type StayViewModel } from '@ninja/api/spaces'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Odometer } from '@/components/ninja/odometer'
import { Slab } from '@/components/ninja/page/parts'
import { hasOptions, PlaceIcon, tariffOptions } from '../places'

/** Seconds on the clock since it started */
function elapsedSeconds(start: string | null | undefined, now: number): number {
  if (!start) return 0
  return Math.max(0, Math.floor((now - new Date(start).getTime()) / 1000))
}

function formatElapsed(seconds: number): string {
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0')
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')
  const s = String(seconds % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

/**
 * The running clock as the hero of the room: the dock's dark slab, the time
 * in its middle as the biggest thing on the screen with its digits rolling
 * like the tray's total, what it runs at under it ("Multi · 60/h"), and who
 * is in the room.
 */
export function StayClock({
  stay,
  now,
  selfId,
}: {
  stay: StayViewModel
  now: number
  /** The signed-in customer, to mark their own chip */
  selfId?: string
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const current = hasOptions(stay.tariff)
    ? tariffOptions(stay.tariff).find((o) => o.code === stay.currentOptionCode)
    : undefined
  const seconds = elapsedSeconds(stay.startedAt, now)

  // The owner first, then in the order they joined
  const members = [...(stay.members ?? [])].sort((a, b) => (a.role === b.role ? 0 : a.role === 'Owner' ? -1 : 1))

  return (
    <Slab className='isolate flex flex-col gap-5 pb-6'>
      <PlaceIcon
        kind={Number(stay.placeKind)}
        className='pointer-events-none absolute -end-8 -top-6 -z-10 size-48 rotate-12 opacity-[0.07]'
      />

      <div className='flex flex-col items-center gap-1.5 py-1 text-center'>
        <span className='text-caption flex items-center gap-2 font-semibold'>
          <span className='relative grid size-2.5 place-items-center'>
            <span className='absolute inset-0 animate-ping rounded-full bg-emerald-400/60 motion-reduce:animate-none' />
            <span className='size-2 rounded-full bg-emerald-400' />
          </span>
          {t('bookClockRunning')}
        </span>
        {/* A clock reads hours first in either language */}
        <span dir='ltr' className='text-[3.25rem] leading-none font-extrabold tracking-tight sm:text-6xl'>
          <Odometer value={formatElapsed(seconds)} />
        </span>
        {/* What it runs at now: the option and its rate, said under the time */}
        {(current || stay.currentOptionName) && (
          <span className='text-caption opacity-70'>
            {localized(current?.name ?? stay.currentOptionName)}
            {current && ` · ${price(Number(current.hourlyRate ?? 0))}${t('perHourShort')}`}
          </span>
        )}
      </div>

      {/* Who is in the room: the owner first, you filled in */}
      {members.length > 0 && (
        <div className='flex flex-wrap items-center justify-center gap-2'>
          {members.map((member) => {
            const isSelf = member.customerId === selfId
            const name = member.customerName?.trim() || ''
            return (
              <span
                key={member.customerId ?? name}
                className={cn(
                  'text-caption rounded-full px-3 py-1 font-semibold',
                  isSelf ? 'bg-background text-foreground' : 'bg-muted'
                )}
                title={name}
              >
                {isSelf ? t('you') : name.split(' ')[0]}
              </span>
            )
          })}
        </div>
      )}
    </Slab>
  )
}
