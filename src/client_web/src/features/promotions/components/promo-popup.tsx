import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgePercent, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { type CatalogItemDto, type PromotionDto } from '@ninja/api/catalog'
import { useBranchStore } from '@/stores/branch-store'
import { useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { pillAction } from '@/components/ui/ninja-sheet'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { isOnOffer, promotionPictureUrl } from '@/features/menu/public'
import { getLivePromotionOptions, getLivePromotionsOptions } from '../api/queries'

/** How many promotions the device remembers having shown: older ones are long over */
const KEEP_SEEN = 30
/** How long each promotion stays in the deck before the next, ms */
const STEP_MS = 5000

/** The promotions this device has been shown, by their id and picture: a new picture is a new promotion seen afresh */
const useSeen = create<{ seen: string[]; see: (keys: string[]) => void }>()(
  persist(
    (set) => ({
      seen: [],
      see: (keys) =>
        set((s) => {
          const fresh = keys.filter((k) => !s.seen.includes(k))
          return fresh.length ? { seen: [...s.seen, ...fresh].slice(-KEEP_SEEN) } : s
        }),
    }),
    // Where storage is blocked (a private window) the access throws and the store keeps to memory
    { name: 'ninja-promotions-seen', storage: createJSONStorage(() => window.localStorage) }
  )
)

const keyOf = (p: PromotionDto) => `${p.id}:${p.pictureUri ?? ''}`
const isPromotion = (p: unknown): p is PromotionDto => p != null && typeof p === 'object' && 'id' in p

/**
 * Every promotion running now at the customer's branch, newest first, and
 * whether any of them this device has not been shown yet. Asked again every
 * couple of minutes and on coming back to the tab: one may start (or end)
 * while the app is open. A server from before the list answers only the one
 * newest, which stands alone then.
 */
export function useLivePromotions(): { promotions: PromotionDto[]; unseen: boolean; markSeen: () => void } {
  const branchId = useBranchStore((s) => s.branchId)
  const refresh = { staleTime: 2 * 60_000, refetchInterval: 2 * 60_000, refetchOnWindowFocus: true } as const
  const all = useQuery({ ...getLivePromotionsOptions({ query: { branchId } }), ...refresh, retry: false })
  const one = useQuery({ ...getLivePromotionOptions({ query: { branchId } }), ...refresh, enabled: all.isError })
  const promotions = all.isError
    ? isPromotion(one.data)
      ? [one.data]
      : []
    : Array.isArray(all.data)
      ? all.data.filter(isPromotion)
      : []
  const unseen = useSeen((s) => promotions.some((p) => !s.seen.includes(keyOf(p))))
  const see = useSeen((s) => s.see)
  return { promotions, unseen, markSeen: () => see(promotions.map(keyOf)) }
}

/**
 * The promotions as a sheet out of the dock: a deck, one at a time, each
 * picture whole and big over its own colours blurred (a wide banner is not
 * cut down to a slice), what it is and what it costs under it, and the one
 * button for the promotion on screen. With more than one, a bar each along
 * the top fills as it shows and the deck moves on; a swipe or a tap on
 * either half steps it, a held press stops it.
 */
export function PromoPopup({
  promotions,
  open,
  onOpenChange,
  onGo,
  itemOf,
}: {
  promotions: PromotionDto[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onGo: (promotion: PromotionDto) => void
  /** The menu's item a promotion opens, for its words and price */
  itemOf: (id: number) => CatalogItemDto | undefined
}) {
  const t = useT()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* The picture is the sheet's own top: it runs to the sheet's edges and under its handle, cut by the
          sheet's one set of round corners, not a round card set inside a round sheet */}
      <SheetContent className='-mt-7 gap-0 p-0'>
        <SheetTitle className='sr-only'>{t('promoOffers')}</SheetTitle>
        <button
          type='button'
          onClick={() => onOpenChange(false)}
          aria-label={t('close')}
          className='absolute end-3 top-3 z-30 grid size-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm'
        >
          <X className='size-4' />
        </button>
        {open && promotions.length > 0 && (
          <Deck
            promotions={promotions}
            itemOf={itemOf}
            onGo={(promotion) => {
              onOpenChange(false)
              onGo(promotion)
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function Deck({
  promotions,
  itemOf,
  onGo,
}: {
  promotions: PromotionDto[]
  itemOf: (id: number) => CatalogItemDto | undefined
  onGo: (promotion: PromotionDto) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const rtl = useLanguage((s) => s.language) === 'ar'
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false)
  const many = promotions.length > 1
  const at = Math.min(index, promotions.length - 1)
  const promotion = promotions[at]
  const go = (next: number) => setIndex((next + promotions.length) % promotions.length)
  const goRef = useRef(go)
  useEffect(() => {
    goRef.current = go
  })
  // The deck moves on by itself, unless held or there is only the one
  useEffect(() => {
    if (!many || held) return
    const id = window.setTimeout(() => goRef.current(at + 1), STEP_MS)
    return () => window.clearTimeout(id)
  }, [at, held, many])
  const downX = useRef(0)

  const item = promotion.link === 'Item' && promotion.linkId != null ? itemOf(Number(promotion.linkId)) : undefined
  const onOffer = item ? isOnOffer(item) : false
  const action =
    promotion.link === 'Item'
      ? t('promoOrderNow')
      : promotion.link === 'Category'
        ? t('promoSeeMenu')
        : promotion.link === 'Book'
          ? t('promoBookNow')
          : null
  const picture = promotion.pictureUri ? promotionPictureUrl(promotion, 1280) : null

  return (
    <div className='relative flex flex-col'>
      {many && (
        // One bar per promotion, over the picture's top: those shown full, this one filling
        <div className='absolute inset-x-4 top-7 z-10 flex gap-1 pe-11' dir={rtl ? 'rtl' : 'ltr'}>
          {promotions.map((p, i) => (
            <span key={p.id} className='h-1 flex-1 overflow-hidden rounded-full bg-white/30'>
              {i < at ? (
                <span className='block h-full w-full bg-white' />
              ) : i === at ? (
                <motion.span
                  key={`${at}-${held}`}
                  className='block h-full bg-white'
                  initial={{ width: '0%' }}
                  animate={held ? undefined : { width: '100%' }}
                  transition={{ duration: STEP_MS / 1000, ease: 'linear' }}
                />
              ) : null}
            </span>
          ))}
        </div>
      )}

      <div
        className='relative aspect-[4/5] max-h-[68svh] w-full touch-pan-y overflow-hidden bg-black select-none'
        onPointerDown={(e) => {
          downX.current = e.clientX
          setHeld(true)
        }}
        onPointerCancel={() => setHeld(false)}
        onPointerUp={(e) => {
          setHeld(false)
          if (!many) return
          const dx = e.clientX - downX.current
          // A swipe moves along the reading direction; a tap on the line's start half goes back
          if (Math.abs(dx) > 40) {
            go(at + (dx < 0 !== rtl ? 1 : -1))
            return
          }
          const box = e.currentTarget.getBoundingClientRect()
          const onRight = e.clientX > box.left + box.width / 2
          go(at + (onRight === rtl ? -1 : 1))
        }}
      >
        <AnimatePresence initial={false} mode='popLayout'>
          <motion.div
            key={promotion.id}
            className='absolute inset-0'
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            {picture && (
              <>
                {/* Its own colours, blurred, fill the frame; the picture sits whole on them */}
                <img
                  src={promotionPictureUrl(promotion, 320)}
                  alt=''
                  className='absolute inset-0 size-full scale-125 object-cover opacity-80 blur-2xl'
                />
                <img
                  src={picture}
                  alt=''
                  draggable={false}
                  className='absolute inset-x-0 top-[14%] max-h-[62%] w-full object-contain drop-shadow-2xl'
                />
              </>
            )}
            <div className='absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/75' />
            {/* What it is and what it costs, in words, under the picture */}
            <div className='absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-white'>
              <span className='text-title font-bold'>{localized(promotion.headline)}</span>
              {item && localized(item.description) && (
                <span className='text-note line-clamp-2 opacity-85'>{localized(item.description)}</span>
              )}
              {item && (
                <span className='mt-1 flex items-baseline gap-2 tabular-nums'>
                  <span className='bg-primary text-primary-foreground rounded-full px-3 py-1 text-[17px] font-extrabold'>
                    {price(onOffer ? item.offerPrice : item.price)}
                  </span>
                  {onOffer && <span className='text-note line-through opacity-70'>{price(item.price)}</span>}
                </span>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {action && (
        <div className='p-3'>
          <button type='button' className={pillAction} onClick={() => onGo(promotion)}>
            {action}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * The way back to the promotions in the top bar: a percent badge in the business's
 * colour with how many are running, wobbling while any of them has not been
 * shown on this device
 */
export function PromoChip({ count, fresh, onOpen }: { count: number; fresh: boolean; onOpen: () => void }) {
  const t = useT()
  const reduced = useReducedMotion()
  return (
    <button
      type='button'
      onClick={onOpen}
      aria-label={t('promoOffers')}
      className='relative grid size-10 shrink-0 place-items-center rounded-full transition-transform active:scale-95'
    >
      <motion.span
        className='bg-primary text-primary-foreground grid size-10 place-items-center rounded-full'
        animate={fresh && !reduced ? { rotate: [0, -12, 10, -6, 0] } : { rotate: 0 }}
        transition={fresh && !reduced ? { duration: 0.8, repeat: Infinity, repeatDelay: 1.6 } : { duration: 0.2 }}
      >
        <BadgePercent className='size-5.5' strokeWidth={2.2} />
      </motion.span>
      {count > 1 && (
        <span className='bg-foreground text-background ring-background absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full text-[11px] font-bold tabular-nums ring-2'>
          {count}
        </span>
      )}
    </button>
  )
}
