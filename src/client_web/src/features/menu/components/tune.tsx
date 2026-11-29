import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus, UtensilsCrossed, X } from 'lucide-react'
import {
  animate,
  motion,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from 'motion/react'
import type { CatalogItemDto, ItemCustomizationDto } from '@ninja/api/catalog'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { ease, fade } from '@/lib/motion'
import { revealField } from '@/lib/reveal'
import { cn } from '@/lib/utils'
import type { CartCustomization } from '@/features/order/public'
import { TONE_CLASS } from './deck/deck-model'
import {
  effectiveBasePrice,
  preferenceSelections,
  selectionsToCustomizations,
  useSavedPreference,
  withoutOutOfStock,
  type Selections,
} from './item-form'
import { itemPictureUrl } from './item-picture'
import { FLIGHT_SPRING, flightAt, planFlight, type Flight } from './photo-flight'
import { AddButton, GoesWellWith, QuestionBlock } from './tune-parts'

export type TuneResult = {
  customizations: CartCustomization[]
  quantity: number
  instructions: string
  unitPrice: number
}

/**
 * An item opened in place: its photo leaves the item and becomes the
 * sheet's banner, the sheet coming up round it, and closing takes the photo
 * back to the item. Only a copy of the photo travels, clipped to a frame
 * that goes from the item's to the banner's, so it changes its crop rather
 * than stretching; the sheet under it only fades and slides. All of it
 * follows the one spring (`progress`), so it moves as one thing, and none
 * of it renders while it moves. The options come in under the photo, all on
 * the one scroll: the ones that must be answered first, the extras last,
 * every one the same pills, which show what is picked themselves. The
 * choices are the classic item sheet's: the customer's saved picks or the
 * business's defaults, nothing sold out, a required question must be answered;
 * until they are, the button names the one left and goes to it.
 */
export function Tune({
  item,
  from = null,
  canOrder,
  onClose,
  onAdd,
  leaving = false,
  suggestions = [],
  onSuggest,
}: {
  item: CatalogItemDto
  /** The item's photo it was opened from: the banner grows out of it and goes back into it; none, the sheet rises in on its own */
  from?: HTMLElement | null
  canOrder: boolean
  onClose: () => void
  onAdd: (result: TuneResult, photo: HTMLElement | null) => void
  /** Added: its photo has taken off to the tray, so it lets go of it and fades instead of going back into the item */
  leaving?: boolean
  /** What the business suggests with this item ("goes well with"), already narrowed to what can be had and is not in the order */
  suggestions?: CatalogItemDto[]
  /** A suggestion tapped, from its photo */
  onSuggest?: (item: CatalogItemDto, photo: HTMLElement | null) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const reduced = useReducedMotion()
  const sheet = useRef<HTMLDivElement>(null)
  const photo = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const hasPhoto = !!item.pictureUri && !failed

  // As the classic sheet: hold the options until a signed-in customer's saved picks are known
  const { data: preference, isLoading: loadingPreference } = useSavedPreference(Number(item.id))
  const [overrides, setOverrides] = useState<Selections | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [instructions, setInstructions] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)

  const selections = withoutOutOfStock(
    item.customizations,
    overrides ?? preferenceSelections(item.customizations, preference)
  )
  const chosen = selectionsToCustomizations(item, selections)
  const unitPrice = effectiveBasePrice(item) + chosen.reduce((sum, c) => sum + c.priceAdjustment, 0)
  const soldOut = item.isAvailable === false

  // The questions, all on the one scroll: in the business's order, the ones that must be answered first
  const byOrder = [...(item.customizations ?? [])].sort(
    (a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0)
  )
  const steps = [...byOrder.filter((c) => c.isRequired), ...byOrder.filter((c) => !c.isRequired)]
  const picked = (c: ItemCustomizationDto) => selections[String(c.id)] ?? []
  const missing = steps.findIndex((c) => c.isRequired && picked(c).length === 0)
  const ready = missing < 0

  // The button sends the eye to a question still to answer: it scrolls into view and glows a moment
  const sections = useRef<Array<HTMLElement | null>>([])
  const [flash, setFlash] = useState<{ index: number; n: number } | null>(null)
  const show = (index: number) => {
    sections.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setFlash((f) => ({ index, n: (f?.n ?? 0) + 1 }))
  }

  const pick = (customization: ItemCustomizationDto, optionId: number) => {
    const key = String(customization.id)
    const current = selections[key] ?? []
    if (customization.allowMultiple) {
      setOverrides({
        ...selections,
        [key]: current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId],
      })
      return
    }
    // One choice: tapping it again clears it only when the question is optional
    const next = current.includes(optionId) && !customization.isRequired ? [] : [optionId]
    setOverrides({ ...selections, [key]: next })
  }

  // The motion. `progress` is the whole of it, 0 at the item and 1 open; `planned` changes whenever the
  // flight is measured again (on opening, on closing), so what follows from it is worked out afresh.
  // Each value below reads both every time: motion follows the values read as it renders, and one
  // read only once there was a flight would never be followed
  const progress = useMotionValue(0)
  const planned = useMotionValue(0)
  const flight = useRef<Flight | null>(null)
  const flying = useMotionValue<'visible' | 'hidden'>('hidden')
  const at = () => {
    const p = progress.get()
    planned.get()
    return flight.current ? flightAt(flight.current, p) : null
  }
  const clip = useTransform(() => at()?.clip ?? 'none')
  const photoX = useTransform(() => at()?.x ?? 0)
  const photoY = useTransform(() => at()?.y ?? 0)
  const photoScale = useTransform(() => at()?.scale ?? 1)
  const photoW = useTransform(() => (planned.get(), flight.current?.nw ?? 0))
  const photoH = useTransform(() => (planned.get(), flight.current?.nh ?? 0))
  // The plate's icon rides the middle of the frame (it is 48 px)
  const iconX = useTransform(() => (at()?.cx ?? 0) - 24)
  const iconY = useTransform(() => (at()?.cy ?? 0) - 24)
  // The banner itself shows only once the copy has landed on it; with nothing to grow out of, it fades in with the sheet
  const bannerVisibility = useTransform(() => (flying.get() === 'visible' ? 'hidden' : 'visible'))
  const bannerOpacity = useTransform(() => {
    const p = progress.get()
    planned.get()
    return flight.current ? 1 : Math.min(1, p * 2)
  })
  // The page comes up early, so the photo travels over it; the words and the button after, from a little below
  const veil = useTransform(progress, [0, 0.3], [0, 1])
  const bodyOpacity = useTransform(progress, [0.4, 1], [0, 1])
  const bodyY = useTransform(progress, [0, 1], [reduced ? 0 : 28, 0])
  const footOpacity = useTransform(progress, [0.2, 0.7], [0, 1])
  const footY = useTransform(progress, [0, 1], [reduced ? 0 : 72, 0])
  const closeOpacity = useTransform(progress, [0.6, 1], [0, 1])

  // The item's own photo is hidden while its copy is out, so there are never two
  const hidden = useRef<HTMLElement | null>(null)
  const hideSource = (el: HTMLElement) => {
    el.style.visibility = 'hidden'
    hidden.current = el
  }
  const showSource = () => {
    if (hidden.current) hidden.current.style.visibility = ''
    hidden.current = null
  }

  const run = useRef<AnimationPlaybackControls | null>(null)
  const closing = useRef(false)
  const [isPresent, safeToRemove] = usePresence()

  // Opening: measured before the first paint, so the copy is over the item from the first frame
  useLayoutEffect(() => {
    const planned0 = reduced ? null : planFlight(from, photo.current, sheet.current)
    flight.current = planned0
    planned.set(planned.get() + 1)
    if (planned0 && from) {
      flying.set('visible')
      hideSource(from)
    }
    run.current = animate(progress, 1, reduced ? fade : FLIGHT_SPRING)
    run.current.finished.then(() => {
      if (!closing.current) flying.set('hidden')
    })
    return showSource
    // Once, as it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Closing: measured again (the sheet may have scrolled, the item may have moved), then the same spring back
  useEffect(() => {
    if (isPresent) return
    closing.current = true
    run.current?.stop()
    const el = sheet.current
    if (!el) {
      showSource()
      safeToRemove()
      return
    }
    el.style.pointerEvents = 'none'
    if (leaving) {
      // Its photo is on its way to the tray: the item is back at once, the sheet fades off it
      showSource()
      run.current = animate(el, { opacity: 0, scale: 0.97 }, { duration: 0.18, ease: ease.exit })
    } else {
      const back = reduced ? null : planFlight(from, photo.current, el)
      flight.current = back
      planned.set(planned.get() + 1)
      if (back) flying.set('visible')
      else showSource()
      run.current = animate(progress, 0, reduced ? fade : FLIGHT_SPRING)
    }
    run.current.finished.then(() => {
      showSource()
      safeToRemove()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresent])

  return (
    <div
      ref={sheet}
      role='dialog'
      aria-modal='true'
      aria-label={localized(item.name)}
      className='absolute inset-0 z-30 flex flex-col overflow-hidden'
    >
      <motion.div aria-hidden style={{ opacity: veil }} className='bg-background absolute inset-0' />
      <div className='no-scrollbar relative flex-1 overflow-y-auto overscroll-contain'>
        {/* The banner: a short strip across the top, every item alike, low enough that the options start on the first screen */}
        <motion.div
          ref={photo}
          style={{ visibility: leaving ? 'hidden' : bannerVisibility, opacity: bannerOpacity }}
          className={cn('relative aspect-[16/7] max-h-[180px] w-full overflow-hidden', !hasPhoto && TONE_CLASS.primary)}
        >
          {hasPhoto ? (
            <img
              src={itemPictureUrl(item, 640)}
              alt=''
              decoding='async'
              draggable={false}
              onError={() => setFailed(true)}
              className={cn('size-full object-cover', soldOut && 'grayscale')}
            />
          ) : (
            // No photo: the plate on the business's colour, as everywhere an item has none (its name is just below)
            <div className='grid size-full place-items-center'>
              <UtensilsCrossed className='size-12 opacity-50' />
            </div>
          )}
        </motion.div>

        <motion.div style={{ opacity: bodyOpacity, y: bodyY }} className='flex flex-col gap-5 px-5 pt-4 pb-6'>
          <div>
            <h2 className='heading text-headline'>{localized(item.name)}</h2>
            {item.description && (
              <p className='text-muted-foreground text-note mt-1 line-clamp-3'>{localized(item.description)}</p>
            )}
          </div>

          {loadingPreference
            ? steps.length > 0 && (
                <div className='bg-muted h-40 animate-pulse rounded-[1.5rem] motion-reduce:animate-none' />
              )
            : steps.map((customization, i) => (
                <QuestionBlock
                  key={String(customization.id)}
                  ref={(el) => {
                    sections.current[i] = el
                  }}
                  customization={customization}
                  flash={flash?.index === i ? flash.n : 0}
                  selected={picked(customization)}
                  onPick={(id) => pick(customization, id)}
                />
              ))}

          {canOrder && !soldOut && suggestions.length > 0 && onSuggest && (
            <GoesWellWith items={suggestions} onPick={onSuggest} />
          )}

          <div>
            {noteOpen ? (
              <input
                autoFocus
                onFocus={(e) => revealField(e.currentTarget)}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder={t('anySpecialRequestsOptional')}
                className='border-input bg-background focus-visible:ring-ring/50 h-11 w-full rounded-2xl border px-4 text-base outline-none focus-visible:ring-[3px]'
              />
            ) : (
              <button
                type='button'
                onClick={() => setNoteOpen(true)}
                className='text-muted-foreground text-note self-start font-medium underline-offset-4 hover:underline'
              >
                {t('ninjaAddNote')}
              </button>
            )}
          </div>
        </motion.div>
      </div>

      {/* The one action: how many, and add at a price that rolls as the choices change; until the answers are in, the one left */}
      <motion.div
        style={{ opacity: footOpacity, y: footY }}
        className='bg-background relative flex items-center gap-3 border-t px-4 py-3'
      >
        <div className='flex items-center gap-1'>
          <button
            type='button'
            aria-label={t('ninjaLess')}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className='bg-muted grid size-10 place-items-center rounded-full disabled:opacity-40'
            disabled={quantity <= 1}
          >
            <Minus className='size-4' />
          </button>
          <span className='text-headline w-7 text-center font-bold tabular-nums'>{quantity}</span>
          <button
            type='button'
            aria-label={t('ninjaMore')}
            onClick={() => setQuantity((q) => q + 1)}
            className='bg-muted grid size-10 place-items-center rounded-full'
          >
            <Plus className='size-4' />
          </button>
        </div>
        <AddButton
          disabled={!canOrder || soldOut || loadingPreference}
          label={
            soldOut
              ? t('unavailable')
              : ready
                ? t('addToCart')
                : t('ninjaChoose', { name: localized(steps[missing]?.name) })
          }
          total={!soldOut && ready ? price(unitPrice * quantity) : null}
          onClick={() =>
            ready
              ? onAdd({ customizations: chosen, quantity, instructions: instructions.trim(), unitPrice }, photo.current)
              : show(missing)
          }
        />
      </motion.div>

      {/* The photo on its way: a copy, clipped to the frame it is passing through, over everything until it lands */}
      <motion.div
        aria-hidden
        style={{ clipPath: clip, visibility: flying }}
        className={cn('pointer-events-none absolute inset-0 z-10', !hasPhoto && TONE_CLASS.primary)}
      >
        {hasPhoto ? (
          <motion.img
            src={itemPictureUrl(item, 640)}
            alt=''
            draggable={false}
            style={{ x: photoX, y: photoY, scale: photoScale, width: photoW, height: photoH, originX: 0, originY: 0 }}
            className={cn('absolute top-0 left-0 max-w-none', soldOut && 'grayscale')}
          />
        ) : (
          <motion.span style={{ x: iconX, y: iconY }} className='absolute top-0 left-0'>
            <UtensilsCrossed className='size-12 opacity-50' />
          </motion.span>
        )}
      </motion.div>

      <motion.button
        type='button'
        onClick={onClose}
        style={{ opacity: closeOpacity }}
        aria-label={t('close')}
        className='absolute end-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm'
      >
        <X className='size-5' />
      </motion.button>
    </div>
  )
}
