import { useRef } from 'react'
import { Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { type PlaceViewModel } from '@ninja/api/spaces'
import { useLocalized, useT } from '@/lib/i18n'
import { spring, springOpen, springSoft } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { canHold, PlaceIcon, placeCardId, placeNameId, placeStatusMeta } from '@/features/places/places'
import { HoldForm } from './hold-form'
import { PlaceRow, PlaceTile, RateChips } from './place-card-parts'
import type { PlacesStyle } from './places-style'

/** Room kept at the bottom for the dock (its tabs and a bill's row) and the phone's home bar, px */
const DOCK_ROOM = 150

/** Room kept above a card being brought into view, px */
const TOP_ROOM = 16

/**
 * One bookable place as a big card, the way the menu's deck shows an item: a
 * free one on the business's colour with its name set large and its kind drawn
 * big behind it, a busy one quiet on a light card. A tap on a free one
 * grows the card and slides the booking in beneath its face, the way a
 * item opens into its options; a second tap folds it away. Where the
 * business lists many places it is a slim row (`list`) or a small tile
 * (`grid`) instead, opening the same way.
 */
export function PlaceCard({
  place,
  canReserve,
  open,
  onToggle,
  onDone,
  handedOver = false,
  look = 'cards',
}: {
  place: PlaceViewModel
  /** Signed in, no hold already, reservations on */
  canReserve: boolean
  open: boolean
  onToggle: (place: PlaceViewModel) => void
  /** The booking under the card went through or was turned down */
  onDone: (outcome: 'booked' | 'failed') => void
  /** The reservation has opened out of this card: what the card held (the form and its tick) goes at once, so none of it shows through the crossfade */
  handedOver?: boolean
  /** The face: a big card, a slim row or a small tile */
  look?: PlacesStyle
}) {
  const t = useT()
  const localized = useLocalized()
  const reduced = useReducedMotion()
  const card = useRef<HTMLElement>(null)

  const free = canHold(place)
  const tappable = free && canReserve
  const status = placeStatusMeta[Number(place.status ?? 0)] ?? placeStatusMeta[1]

  // Once the booking has slid open, the page scrolls it into view above the dock: the customer
  // should not have to find it under their thumb, or below the screen's edge
  const reveal = () => {
    const el = card.current
    if (!el || !open) return
    const box = el.getBoundingClientRect()
    const below = box.bottom - (window.innerHeight - DOCK_ROOM)
    // As far as needed to show the form's end, never so far that the card's own top leaves the screen
    const by = Math.min(below, box.top - TOP_ROOM)
    if (by > 0) window.scrollBy({ top: by, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <motion.article
      ref={card}
      // The reservation opens out of this card and closes back into it (components/places/reservation)
      layoutId={placeCardId(place.id)}
      layoutCrossfade={false}
      layout
      transition={springOpen}
      style={{ borderRadius: look === 'list' ? 0 : look === 'grid' ? 24 : 28 }}
      className={cn(
        'relative isolate overflow-hidden',
        // A line of the list has no box of its own: it lies flat on the page. A tile is light whether
        // free or not (its green dot and its plus say it can be booked); a big card that is free is on the slab
        look === 'list'
          ? 'text-foreground'
          : free && look === 'cards'
            ? 'slab shadow-(--slab-shadow)'
            : 'surface text-foreground'
      )}
    >
      {look === 'list' ? (
        <PlaceRow place={place} tappable={tappable} open={open} onToggle={onToggle} />
      ) : look === 'grid' ? (
        <PlaceTile place={place} tappable={tappable} open={open} onToggle={onToggle} />
      ) : (
        <motion.button
          layout='position'
          type='button'
          disabled={!tappable}
          aria-expanded={tappable ? open : undefined}
          onClick={() => onToggle(place)}
          whileTap={tappable && !open ? { scale: 0.98 } : undefined}
          transition={spring}
          className='relative flex min-h-44 w-full flex-col justify-between gap-4 p-5 text-start disabled:cursor-default'
        >
          {/* The place's kind, drawn big and faint behind its name */}
          <PlaceIcon
            kind={Number(place.kind)}
            className={cn(
              'pointer-events-none absolute -end-6 -bottom-8 -z-10 size-44 -rotate-12',
              free ? 'opacity-[0.12]' : 'opacity-[0.06]'
            )}
          />

          <span className='flex w-full items-center justify-between gap-3'>
            <span
              className={cn(
                'text-caption flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold',
                free ? 'bg-emerald-400/20 text-emerald-400' : cn('bg-muted', status.className)
              )}
            >
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  free ? 'animate-pulse bg-emerald-400 motion-reduce:animate-none' : 'bg-current'
                )}
              />
              {t(status.key)}
            </span>
            {tappable && (
              <motion.span
                aria-hidden
                animate={{ rotate: open ? 45 : 0 }}
                transition={spring}
                className='bg-background text-foreground grid size-10 shrink-0 place-items-center rounded-full'
              >
                <Plus className='size-5' strokeWidth={2.5} />
              </motion.span>
            )}
          </span>

          <span className='flex flex-col gap-1.5'>
            {/* The name travels into the reservation, the way an item's photo stays on screen as it opens */}
            <motion.span
              layoutId={placeNameId(place.id)}
              transition={springOpen}
              className='heading text-title w-fit break-words'
            >
              {localized(place.name)}
            </motion.span>
            {place.description && (
              <span className={cn('text-note max-w-[34ch]', free ? 'opacity-80' : 'text-muted-foreground')}>
                {localized(place.description)}
              </span>
            )}
            <RateChips place={place} free={free} />
          </span>
        </motion.button>
      )}

      {/* The booking, beneath the card's face */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key='hold'
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0, transition: { duration: 0.18 } }}
            transition={springSoft}
            onAnimationComplete={reveal}
            className='overflow-hidden'
          >
            {/* A line of the flat list boxes its booking under it, on the page's colour, with an edge to read apart by */}
            <div
              className={cn(
                'bg-background text-foreground p-4',
                look === 'list' ? 'mb-3 rounded-3xl border' : 'm-1.5 mt-0 rounded-[1.4rem]',
                handedOver && 'invisible'
              )}
            >
              <HoldForm place={place} onDone={onDone} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}
