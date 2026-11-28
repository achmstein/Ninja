import { memo, useRef, useState, type MutableRefObject } from 'react'
import { ArrowRight, Plus, Repeat2 } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { CatalogItemDto } from '@ninja/api/catalog'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { LONG_PRESS_MS, usePress } from '@/components/ninja/gestures/use-press'
import { itemPictureSrcSet, itemPictureUrl } from '@/features/menu/components/item-picture'
import { OfferBadge } from '../offer'
import { PEEK } from './deck'
import { CARD_RADIUS, TONE_CLASS, type DeckColumn } from './deck-model'

/**
 * The card after a category's last item: the next category's name on its
 * colour and a few of its items, rising as it comes into view. Resting on
 * it, or tapping it, carries on into that category. The last category has
 * none, so the deck ends there with a plain stop.
 */
export function UpNext({ column, onGo }: { column: DeckColumn; onGo: () => void }) {
  const t = useT()
  const reduced = useReducedMotion()
  const faces = column.items.filter((item) => item.pictureUri).slice(0, 3)
  return (
    <motion.button
      type='button'
      data-up-next
      onClick={onGo}
      initial={reduced ? false : { y: 40, opacity: 0.3, scale: 0.94 }}
      whileInView={{ y: 0, opacity: 1, scale: 1 }}
      viewport={{ amount: 0.25 }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      className={cn(
        'mb-3 flex w-full shrink-0 snap-start flex-col justify-between p-6 text-start',
        TONE_CLASS[column.tone]
      )}
      style={{ height: `calc((100% - var(--deck-top) - ${PEEK}px) * 0.5)`, borderRadius: CARD_RADIUS }}
    >
      <span className='text-note font-semibold opacity-70'>{t('ninjaUpNext')}</span>
      <span className='flex items-end justify-between gap-4'>
        <span className='heading min-w-0 text-[calc(2.25rem*var(--heading-scale))] leading-[1] break-words'>
          {column.label}
        </span>
        <span className='grid size-12 shrink-0 place-items-center rounded-full bg-black/15'>
          <ArrowRight className='size-6 rtl:rotate-180' />
        </span>
      </span>
      {faces.length > 0 && (
        <span className='flex -space-x-3 rtl:space-x-reverse'>
          {faces.map((item) => (
            <img
              key={String(item.id)}
              src={itemPictureUrl(item, 320)}
              alt=''
              loading='lazy'
              decoding='async'
              draggable={false}
              className='size-12 rounded-full object-cover ring-2 ring-current/20'
            />
          ))}
        </span>
      )}
    </motion.button>
  )
}

/**
 * One item's card. Memoised: it never renders as the deck scrolls or the menu
 * round it renders. A tap opens the item; its plus adds it (or opens it when
 * there is something to choose first), and a held press does the same. Its photo is what its sheet grows out of and what flies to its
 * tile when the deck zooms out (both find it by its `data-photo`).
 */
export const DeckCard = memo(function DeckCard({
  item,
  usual,
  onOpen,
  onQuickAdd,
}: {
  item: CatalogItemDto
  usual: boolean
  onOpen: (item: CatalogItemDto, photo: HTMLElement | null) => void
  onQuickAdd: (item: CatalogItemDto, photo: HTMLElement | null) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const photo = useRef<HTMLDivElement>(null)
  const soldOut = item.isAvailable === false
  const { pressing, handlers } = usePress({
    onTap: () => onOpen(item, photo.current),
    onLongPress: () => onQuickAdd(item, photo.current),
  })

  return (
    <div
      // A card off screen (the other categories, the ones further down) keeps its box but is not laid
      // out or painted inside: the bar going up resizes every card in the deck, and only the ones in
      // view should cost anything while it does
      className='mb-3 snap-start transition-transform duration-200 ease-out [content-visibility:auto] motion-reduce:transition-none'
      style={{ height: `calc(100% - var(--deck-top) - ${PEEK}px)`, transform: pressing ? 'scale(0.97)' : undefined }}
    >
      <article
        style={{ borderRadius: CARD_RADIUS }}
        className='relative isolate h-full w-full cursor-pointer overflow-hidden select-none [-webkit-touch-callout:none]'
        {...handlers}
      >
        <CardFace item={item} usual={usual} photoRef={photo} action={!soldOut} />
        {/* Held, a ring fills round a plus: at the full ring an item with nothing to choose (or a saved way) is in the tray, any other opens */}
        {!soldOut && (
          <span
            aria-hidden
            className={cn(
              'absolute end-4 top-4 z-20 transition-opacity duration-150',
              pressing ? 'opacity-100' : 'opacity-0'
            )}
          >
            <PressRing pressing={pressing} blur={pressing} />
          </span>
        )}
        {/* The way to add that needs no finding: by the price, under the thumb. Its presses are its own, not the card's */}
        {!soldOut && (
          <button
            type='button'
            aria-label={t('ninjaAddItem', { name: localized(item.name) })}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onQuickAdd(item, photo.current)
            }}
            className='absolute end-5 bottom-5 z-20 grid size-12 place-items-center rounded-full bg-white text-black shadow-[0_8px_20px_-8px_rgb(0_0_0/0.55)] transition-transform active:scale-90 motion-reduce:transform-none'
          >
            <Plus className='size-6' strokeWidth={2.5} />
          </button>
        )}
      </article>
    </div>
  )
})

const RING_R = 18

const RING_C = 2 * Math.PI * RING_R

/**
 * A ring that fills round a plus while a press is held, full when the long press lands. `blur`
 * off leaves the frosted backdrop out while the ring is hidden: a backdrop blur on every card of
 * the deck, even at no opacity, is a layer the phone keeps re-reading as the cards scroll under it
 */
export function PressRing({
  pressing,
  small = false,
  blur = true,
}: {
  pressing: boolean
  small?: boolean
  blur?: boolean
}) {
  return (
    <span
      className={cn(
        'relative grid place-items-center rounded-full bg-black/45 text-white',
        blur && 'backdrop-blur-sm',
        small ? 'size-9' : 'size-11'
      )}
    >
      <svg viewBox='0 0 44 44' className='absolute inset-0 size-full -rotate-90'>
        <circle
          cx='22'
          cy='22'
          r={RING_R}
          fill='none'
          stroke='currentColor'
          strokeWidth='3'
          strokeLinecap='round'
          strokeDasharray={RING_C}
          style={{
            strokeDashoffset: pressing ? 0 : RING_C,
            transition: pressing ? `stroke-dashoffset ${LONG_PRESS_MS}ms linear` : 'none',
          }}
        />
      </svg>
      <Plus className={small ? 'size-4' : 'size-5'} strokeWidth={2.5} />
    </span>
  )
}

/** What a card shows: the photo under a scrim with the name, or, without a photo, the name set big on the business's colour. */
export function CardFace({
  item,
  usual,
  photoRef,
  action = false,
}: {
  item: CatalogItemDto
  usual?: boolean
  photoRef?: MutableRefObject<HTMLDivElement | null>
  /** The card carries an add button at its bottom corner: the words leave it room */
  action?: boolean
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const [failed, setFailed] = useState(false)
  const hasPhoto = !!item.pictureUri && !failed
  const onOffer = item.isOnOffer && Number(item.offerPrice ?? 0) < Number(item.price ?? 0)
  const soldOut = item.isAvailable === false
  const name = localized(item.name)
  const description = localized(item.description)

  const badges = (
    <div className='absolute inset-x-4 top-4 z-10 flex flex-wrap gap-2'>
      {usual && (
        <span className='text-caption flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 font-semibold text-black'>
          <Repeat2 className='size-3.5' />
          {t('yourUsuals')}
        </span>
      )}
      {soldOut && (
        <span className='text-caption rounded-full bg-black/70 px-3 py-1 font-semibold text-white'>
          {t('unavailable')}
        </span>
      )}
      {onOffer && !soldOut && <OfferBadge item={item} photo />}
    </div>
  )

  const priceLine = (
    <div className='flex items-baseline gap-2 tabular-nums'>
      <span className='text-lg font-bold'>{price(onOffer ? item.offerPrice : item.price)}</span>
      {onOffer && <span className='text-note line-through opacity-60'>{price(item.price)}</span>}
    </div>
  )

  if (!hasPhoto) {
    return (
      <div
        ref={photoRef}
        data-photo={String(item.id)}
        className={cn(
          'absolute inset-0 flex flex-col justify-end p-6',
          action && 'pe-20',
          TONE_CLASS.primary,
          soldOut && 'grayscale'
        )}
      >
        {badges}
        <h2 className='heading text-[calc(2.75rem*var(--heading-scale))] leading-[0.95] break-words hyphens-auto'>
          {name}
        </h2>
        {description && <p className='text-note mt-3 line-clamp-3 max-w-[28ch] opacity-80'>{description}</p>}
        <div className='mt-4'>{priceLine}</div>
      </div>
    )
  }

  return (
    <>
      <div
        ref={photoRef}
        data-photo={String(item.id)}
        className={cn('bg-muted absolute inset-0 -z-10 overflow-hidden', soldOut && 'grayscale')}
      >
        <img
          src={itemPictureUrl(item, 640)}
          srcSet={itemPictureSrcSet(item)}
          sizes='100vw'
          alt=''
          loading='lazy'
          decoding='async'
          draggable={false}
          onError={() => setFailed(true)}
          className='size-full object-cover'
        />
      </div>
      <div aria-hidden className='absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/15 to-transparent' />
      {badges}
      <div className={cn('absolute inset-x-0 bottom-0 p-6 text-white', action && 'pe-20')}>
        <h2 className='heading text-[calc(2rem*var(--heading-scale))] leading-[1.05] [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]'>
          {name}
        </h2>
        {description && <p className='text-note mt-2 line-clamp-2 max-w-[34ch] text-white/80'>{description}</p>}
        <div className='mt-3'>{priceLine}</div>
      </div>
    </>
  )
}
