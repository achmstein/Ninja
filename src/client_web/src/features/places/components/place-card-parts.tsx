import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { type PlaceViewModel } from '@ninja/api/spaces'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { spring, springOpen } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { canHold, hasOptions, PlaceIcon, placeNameId, placeStatusMeta, tariffOptions } from '@/features/places/places'
import type { PlacesStyle } from './places-style'

/** The plus that opens the booking, turning to a cross while it is open */
function OpenToggle({ open, className }: { open: boolean; className: string }) {
  return (
    <motion.span
      aria-hidden
      animate={{ rotate: open ? 45 : 0 }}
      transition={spring}
      className={cn('grid shrink-0 place-items-center rounded-full', className)}
    >
      <Plus className='size-4' strokeWidth={2.5} />
    </motion.span>
  )
}

type FaceProps = {
  place: PlaceViewModel
  tappable: boolean
  open: boolean
  onToggle: (place: PlaceViewModel) => void
}

/**
 * The place as a line of the list's panel: where it stands as a dot, the name over its rate, then the plus
 * when it can be booked, or where it stands in words when it cannot
 */
export function PlaceRow({ place, tappable, open, onToggle }: FaceProps) {
  const t = useT()
  const localized = useLocalized()
  const free = canHold(place)
  const status = placeStatusMeta[Number(place.status ?? 0)] ?? placeStatusMeta[1]
  return (
    <motion.button
      layout='position'
      type='button'
      disabled={!tappable}
      aria-expanded={tappable ? open : undefined}
      onClick={() => onToggle(place)}
      whileTap={tappable && !open ? { scale: 0.99 } : undefined}
      transition={spring}
      className='flex min-h-15 w-full items-center gap-3 py-3 text-start disabled:cursor-default'
    >
      <span
        className={cn('size-2 shrink-0 rounded-full', free ? 'bg-emerald-400' : cn('bg-current', status.className))}
      />
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <motion.span
          layoutId={placeNameId(place.id)}
          transition={springOpen}
          className={cn('text-name w-fit max-w-full truncate font-bold', !free && 'text-muted-foreground')}
        >
          {localized(place.name)}
        </motion.span>
        <span className='text-muted-foreground text-caption truncate tabular-nums'>
          <TariffLine place={place} />
        </span>
      </span>
      {tappable ? (
        <OpenToggle open={open} className='slab size-8' />
      ) : (
        <span
          className={cn(
            'text-caption shrink-0 font-semibold',
            free ? 'text-emerald-600 dark:text-emerald-400' : status.className
          )}
        >
          {t(status.key)}
        </span>
      )}
    </motion.button>
  )
}

/**
 * The place as a small light tile, two a row: its kind in a circle and the plus on top, the name over where
 * it stands and its rate at the foot. Every tile on the same light surface, a free one told by its green
 * dot and its plus, so a handful of places read calm side by side
 */
export function PlaceTile({ place, tappable, open, onToggle }: FaceProps) {
  const t = useT()
  const localized = useLocalized()
  const free = canHold(place)
  const status = placeStatusMeta[Number(place.status ?? 0)] ?? placeStatusMeta[1]
  return (
    <motion.button
      layout='position'
      type='button'
      disabled={!tappable}
      aria-expanded={tappable ? open : undefined}
      onClick={() => onToggle(place)}
      whileTap={tappable && !open ? { scale: 0.97 } : undefined}
      transition={spring}
      className='flex min-h-37 w-full flex-col justify-between gap-4 p-4 text-start disabled:cursor-default'
    >
      <span className='flex w-full items-center justify-between gap-2'>
        <span
          className={cn(
            'bg-muted grid size-10 shrink-0 place-items-center rounded-full',
            !free && 'text-muted-foreground'
          )}
        >
          <PlaceIcon kind={Number(place.kind)} className='size-4.5' />
        </span>
        {tappable && <OpenToggle open={open} className='slab size-8' />}
      </span>
      <span className='flex min-w-0 flex-col gap-0.5'>
        <motion.span
          layoutId={placeNameId(place.id)}
          transition={springOpen}
          className={cn(
            'text-name w-fit max-w-full leading-tight font-bold break-words',
            !free && 'text-muted-foreground'
          )}
        >
          {localized(place.name)}
        </motion.span>
        <span className='text-muted-foreground text-caption flex min-w-0 items-center gap-1.5'>
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              free ? 'bg-emerald-400' : cn('bg-current', status.className)
            )}
          />
          <span
            className={cn('shrink-0 font-semibold', free ? 'text-emerald-600 dark:text-emerald-400' : status.className)}
          >
            {t(status.key)}
          </span>
          <span className='truncate tabular-nums'>
            {place.tariff && tariffOptions(place.tariff).length > 0 && (
              <>
                · <TariffLine place={place} />
              </>
            )}
          </span>
        </span>
      </span>
    </motion.button>
  )
}

/** The rates as small chips: one for a one-rate place, one per option when there is a choice */
export function RateChips({ place, free }: { place: PlaceViewModel; free: boolean }) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const options = tariffOptions(place.tariff)
  if (options.length === 0) return null
  // A chip never breaks, and each carries its own "/hr": a unit left alone at the end wrapped onto a line of its own
  const chip = cn(
    'rounded-full px-2.5 py-1 text-caption font-semibold whitespace-nowrap tabular-nums',
    free ? 'bg-background/12' : 'bg-muted'
  )
  return (
    <span className='mt-1 flex flex-wrap items-center gap-1.5'>
      {hasOptions(place.tariff) ? (
        options.map((o) => (
          <span key={o.code} className={chip}>
            {t('optionRateFormat', { option: localized(o.name), rate: price.whole(o.hourlyRate) })}
            <span className={cn('font-medium', free ? 'opacity-70' : 'text-muted-foreground')}>
              {t('perHourShort')}
            </span>
          </span>
        ))
      ) : (
        <span className={chip}>{t('hourlyRateFormat', { rate: price.whole(options[0].hourlyRate) })}</span>
      )}
    </span>
  )
}

/** The rate: one figure for a one-rate place, one per option when there is
 *  a choice ("Single 50 EGP · Multi 80 EGP /hr"). */
export function TariffLine({ place }: { place: Pick<PlaceViewModel, 'tariff'> }) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const options = tariffOptions(place.tariff)
  if (options.length === 0) return null
  if (!hasOptions(place.tariff)) {
    return <>{t('hourlyRateFormat', { rate: price.whole(options[0].hourlyRate) })}</>
  }
  return (
    <>
      {options
        .map((o) => t('optionRateFormat', { option: localized(o.name), rate: price.whole(o.hourlyRate) }))
        .join(' · ')}{' '}
      {t('perHourShort')}
    </>
  )
}

/** Loading placeholder for PlaceCard, at its size so nothing jumps when the places arrive */
export function PlaceCardSkeleton({ look = 'cards' }: { look?: PlacesStyle }) {
  if (look === 'list') {
    return (
      <div className='flex min-h-15 items-center gap-3 py-3'>
        <Skeleton className='size-2 rounded-full' />
        <div className='flex flex-1 flex-col gap-1.5'>
          <Skeleton className='h-4 w-32' />
          <Skeleton className='h-3 w-20' />
        </div>
      </div>
    )
  }
  if (look === 'grid') {
    return (
      <div className='surface flex min-h-37 flex-col justify-between rounded-3xl p-4'>
        <Skeleton className='size-10 rounded-full' />
        <div className='flex flex-col gap-1.5'>
          <Skeleton className='h-5 w-24' />
          <Skeleton className='h-3.5 w-16' />
        </div>
      </div>
    )
  }
  return (
    <div className='surface flex min-h-44 flex-col justify-between rounded-[1.75rem] p-5'>
      <Skeleton className='h-6 w-24 rounded-full' />
      <div className='flex flex-col gap-2'>
        <Skeleton className='h-8 w-40' />
        <Skeleton className='h-4 w-3/4' />
        <Skeleton className='h-6 w-32 rounded-full' />
      </div>
    </div>
  )
}
