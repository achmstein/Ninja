import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Check, CreditCard, Loader2, LogIn, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type PanInfo,
} from 'motion/react'
import type { StoredPlace } from '@/stores/place-store'
import { useArabicStyle, useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { blurSwap, ease } from '@/lib/motion'
import { toast } from '@/lib/toast'
import { usePullDown } from '@/lib/use-pull-down'
import { cn } from '@/lib/utils'
import { DOCK_INSET, TABS_H } from '@/components/ninja/shell/chrome'
import { DeliveryChoice, PickupFrom, showDeliveryNote } from '@/features/delivery/components/delivery-choice'
import type { DeliveryState } from '@/features/delivery/delivery'
import type { OrderDestination } from '@/features/delivery/order-destination'
import { lineKey, useCart, type CartLine } from '@/features/order/cart'
import { useDockOrder } from '@/features/order/live-order'
import type { CheckoutBlock } from '@/features/order/order-payload'
import { STAGE_LABEL, words } from '@/features/order/order-pill'
import type { CheckoutExtras } from '@/features/order/use-checkout-extras'
import { PayChoice } from '@/features/pay/components/pay-choice'
import type { PayAhead } from '@/features/pay/pay-ahead'
import { StillHereCard } from '@/features/places/components/still-here'
import { ScanTableButton } from '@/features/places/components/table-scanner'
import { PlaceIcon } from '@/features/places/places'
import { HintBubble } from '../../../../components/ninja/gestures/hint-bubble'
import { useHint, useTimeout } from '../../../../components/ninja/gestures/use-hint'
import { Odometer } from '../../../../components/ninja/odometer'
import { ItemPhoto } from '../../../menu/components/item-photo'
import { TrayExtras } from './tray-extras'
import { DOCK_H, swipeRemoves, traySummary, trayOpensAfterDrag } from './tray-model'
import { TrayNudge } from './tray-nudge'

/** How long the first item's line about the order stays up, ms */
const TRAY_CUE_MS = 4500
const SPRING = { type: 'spring', stiffness: 420, damping: 40 } as const

/** How far the order sheet reaches down into the dock, px: it rises from inside it */
const TUCK = 28
/** The grab handle's distance from the top edge it sits on, px */
const HANDLE_TOP = 6

export type TrayOrder = {
  submit: () => Promise<boolean>
  isPending: boolean
  block: CheckoutBlock
  isGuest: boolean
  destination: OrderDestination
  tableUnconfirmed: boolean
  activePlace: StoredPlace | null
  /** Brought by the branch's rider: offered where it delivers and the order is not for a place */
  delivery: DeliveryState
  /** Paid ahead online: offered for a door or the counter where the business takes it */
  payAhead: PayAhead
}

/**
 * The tray: the order, the top row of the dock (the app's tabs are the row
 * under it, one dark slab). It shows the items' photos and a total that
 * rolls; drag it up (or tap it) and it opens into the order, where a line
 * swipes away and steps up or down. The order goes with a press held until
 * the ring fills. The first item to land lets the order peek out once, with
 * a word on dragging it up.
 *
 * The dock never moves. The order is a sheet that rises out of it: under a
 * finger it follows the finger (and so does the dimming behind it, through
 * `openness`, 0 shut to 1 open), and on release it springs open or back
 * down depending on how far and how fast it was pulled.
 */
export function Tray({
  targetRef,
  bump,
  expanded,
  onExpandedChange,
  openness,
  canOrder,
  order,
  extras,
  cloudKitchen,
  onSignIn,
  bare = false,
}: {
  /** Where a flying photo lands */
  targetRef: RefObject<HTMLDivElement | null>
  /** Goes up by one each time a photo lands, to give the tray a nudge */
  bump: number
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  /** How far the order is open, 0 to 1, for the dimming behind it */
  openness: MotionValue<number>
  canOrder: boolean
  order: TrayOrder
  /** The note, the code and the points, set in the open order */
  extras: CheckoutExtras
  cloudKitchen: boolean
  onSignIn: () => void
  /** Nothing in it and nothing on its way, and no bill or table in the dock: the row folds away, leaving the tabs */
  bare?: boolean
}) {
  const t = useT()
  const price = usePrice()
  const reduced = useReducedMotion()
  const lines = useCart((s) => s.lines)
  const summary = traySummary(lines)
  const empty = summary.count === 0
  // What the customer pays, the delivery fee on top once the branch has quoted it
  const total = extras.total + order.delivery.fee + order.payAhead.feeFor(extras.total + order.delivery.fee)

  // An empty tray has nothing to open
  useEffect(() => {
    if (empty && expanded) onExpandedChange(false)
  }, [empty, expanded, onExpandedChange])

  // The first item in: the order peeks out once, with a line saying where it is; opening it is the end of that
  const hint = useHint('tray')
  const { pending: hintPending, show: showHint, done: hintDone } = hint
  useEffect(() => {
    if (bump > 0 && hintPending) showHint()
  }, [bump, hintPending, showHint])
  useEffect(() => {
    if (expanded && hintPending) hintDone()
  }, [expanded, hintPending, hintDone])
  useTimeout(hint.showing, TRAY_CUE_MS, hint.done)

  // The sheet: mounted while open, opening, closing, peeking or under a finger; y is how far it sits below open
  const [sheetOn, setSheetOn] = useState(false)
  const [peek, setPeek] = useState(false)
  const y = useMotionValue(0)
  const sheetRef = useRef<HTMLDivElement>(null)
  const height = useRef(0)
  // The sheet's height as a value the handle follows: the order grows and shrinks while it is open
  // (an item added from its suggestion, one swiped away), and the handle must stay on its edge
  const sheetHeight = useMotionValue(0)
  const dragging = useRef(false)
  useMotionValueEvent(y, 'change', (v) =>
    openness.set(height.current > 0 ? Math.max(0, Math.min(1, 1 - v / height.current)) : 0)
  )

  // Opened from outside a drag (a tap): the sheet mounts, tucked in the dock, and rises
  const [wasExpanded, setWasExpanded] = useState(expanded)
  if (expanded !== wasExpanded) {
    setWasExpanded(expanded)
    if (expanded && !empty) setSheetOn(true)
  }
  // The first item in: the order peeks out of the dock once and tucks back
  const [wasHinting, setWasHinting] = useState(hint.showing)
  if (hint.showing !== wasHinting) {
    setWasHinting(hint.showing)
    if (hint.showing && !reduced && !expanded && !empty) {
      setPeek(true)
      setSheetOn(true)
    }
  }

  // The items' circles: on the way up they leave the dock and fly to their rows; on the way down, back
  const [seats, setSeats] = useState<Seat[]>([])
  const dockRef = useRef<HTMLDivElement>(null)
  const measureSeats = () => {
    const sheet = sheetRef.current
    const dock = dockRef.current
    if (!sheet || !dock || reduced) return
    const clip = sheet.parentElement?.getBoundingClientRect()
    const dockThumbs = new Map<string, DOMRect>()
    dock
      .querySelectorAll<HTMLElement>('[data-thumb]')
      .forEach((el) => dockThumbs.set(el.dataset.thumb ?? '', el.getBoundingClientRect()))
    const stack = dockThumbs.values().next().value as DOMRect | undefined
    const offset = y.get()
    const next: Seat[] = []
    sheet.querySelectorAll<HTMLElement>('[data-seat]').forEach((el) => {
      const key = el.dataset.seat ?? ''
      const r = el.getBoundingClientRect()
      const to = { x: r.left, y: r.top - offset, width: r.width, height: r.height }
      // Only the rows the open sheet shows; the rest are simply there when it is open
      if (clip && to.y + to.height > clip.bottom - 4) return
      const from = dockThumbs.get(key) ?? stack
      if (!from) return
      next.push({
        key,
        from: { x: from.left, y: from.top, width: from.width, height: from.height },
        to,
        src: el.dataset.src || null,
        label: el.dataset.label ?? '',
        fromDock: dockThumbs.has(key),
      })
    })
    setSeats(next)
  }
  // Leaving fully open (a pull on the handle, a tap on the dock): the rows may have scrolled, so measure again
  const wasOpen = useRef(false)
  useMotionValueEvent(openness, 'change', (v) => {
    if (wasOpen.current && v < 0.999) measureSeats()
    wasOpen.current = v >= 0.999
  })
  const dockThumbsShown = useTransform(openness, (v): number => (v <= 0.001 ? 1 : 0))
  // Open, the dock is just the total: the circles' place closes up, the count goes and the total grows into the room
  const thumbsWidth = useRef(0)
  // Measured whenever the stack changes while the tray is shut, so an order opening (on a tap, or a
  // pull already under way) closes up from the stack as it is now: measured only as the sheet
  // mounted, a frame late, it was missing or out of date, and the total stood still, then jumped
  useLayoutEffect(() => {
    const el = targetRef.current
    if (!el) return
    const measure = () => {
      if (openness.get() <= 0.001) thumbsWidth.current = el.offsetWidth
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
    // The stack is a new element on every bump (its key), so the observer follows it
  }, [targetRef, openness, bump])
  const thumbsSize = useTransform(openness, (v): number | string =>
    v <= 0.001 || !thumbsWidth.current ? 'auto' : thumbsWidth.current * (1 - v)
  )
  // A little room past the stack at rest (its +N badge hangs over its end), closing up as the sheet opens
  const thumbsGap = useTransform(openness, (v) => 6 - 18 * v)
  const countOpacity = useTransform(openness, (v) => Math.max(0, 1 - v * 2.5))
  const countHeight = useTransform(openness, (v): number | string => (v <= 0.001 ? 'auto' : 16 * (1 - v)))
  const totalScale = useTransform(openness, (v) => 1 + 0.3 * v)
  const seatShown = useTransform(openness, (v): number => (reduced || v >= 0.999 ? 1 : 0))
  // The one grab handle rides the order's top edge: it stays on the dock until the rising sheet reaches
  // it, then goes up with the sheet (under a finger too) and comes back down with it as it closes
  const handleY = useTransform([y, sheetHeight], ([v, h]: number[]) => Math.min(0, TUCK - h + v))

  const settle = (to: 'open' | 'shut') => {
    const target = to === 'open' ? 0 : height.current
    const run = reduced ? Promise.resolve(y.jump(target)) : animate(y, target, SPRING)
    void Promise.resolve(run).then(() => {
      if (to === 'shut' && !dragging.current) setSheetOn(false)
    })
  }

  // A freshly mounted sheet starts tucked in the dock: measure it and put it there
  useLayoutEffect(() => {
    const sheet = sheetRef.current
    if (!sheetOn || !sheet) return
    height.current = sheet.offsetHeight
    sheetHeight.set(height.current)
    y.jump(height.current)
    // Where each circle will sit, once the sheet has laid out its rows
    const frame = requestAnimationFrame(() => measureSeats())
    // And again whenever its rows change the sheet's height: a shut sheet stays tucked at its new height,
    // an open one stays open, and the handle rides its edge either way
    const observer = new ResizeObserver(() => {
      const next = sheet.offsetHeight
      if (!next || next === height.current) return
      const shut = y.get() >= height.current - 0.5
      height.current = next
      sheetHeight.set(next)
      if (shut && !dragging.current) y.jump(next)
    })
    observer.observe(sheet)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measures once per mount, then follows the sheet
  }, [sheetOn, y])

  // Then it goes where it is meant to be, unless a finger or the peek has it
  useEffect(() => {
    if (!sheetOn || dragging.current || peek) return
    settle(expanded && !empty ? 'open' : 'shut')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the switch, not every render
  }, [sheetOn, expanded, empty, peek])

  useEffect(() => {
    if (!peek || !sheetOn) return
    const h = height.current
    const run = animate(y, [h, h - 56, h, h - 28, h], { duration: 1.1, ease: 'easeOut', delay: 0.15 })
    void run.then(() => setPeek(false))
    return () => run.stop()
  }, [peek, sheetOn, y])

  // Pulling the dock up, or the open sheet down by its handle
  const pan = {
    start: () => {
      if (empty) return
      dragging.current = true
      if (!sheetOn) setSheetOn(true)
      else if (!expanded) {
        height.current = sheetRef.current?.offsetHeight ?? height.current
        sheetHeight.set(height.current)
      }
    },
    move: (from: 'dock' | 'sheet', info: PanInfo) => {
      if (!dragging.current || !height.current) return
      const base = from === 'dock' && !expanded ? height.current : 0
      y.set(Math.max(0, Math.min(height.current, base + info.offset.y)))
    },
    end: (from: 'dock' | 'sheet', info: PanInfo) => {
      if (!dragging.current) return
      dragging.current = false
      const open = trayOpensAfterDrag(from === 'sheet' || expanded, info.offset.y, info.velocity.y)
      if (open !== expanded) onExpandedChange(open)
      settle(open ? 'open' : 'shut')
    },
  }

  // Or from anywhere on the order while its list is at the top, as the handle does (lib/use-pull-down.ts)
  usePullDown(sheetRef, sheetOn && expanded && !empty, {
    onStart: () => pan.start(),
    onMove: (offsetY) => pan.move('sheet', { offset: { x: 0, y: offsetY } } as PanInfo),
    onEnd: (offsetY, velocityY) =>
      pan.end('sheet', { offset: { x: 0, y: offsetY }, velocity: { x: 0, y: velocityY } } as PanInfo),
  })

  const action = (() => {
    if (!canOrder || empty) return null
    if (order.block === 'table' && !cloudKitchen) return <ScanTableButton className='h-12 rounded-full px-5' />
    if (order.block) {
      return (
        <button
          type='button'
          onClick={onSignIn}
          className='bg-primary text-primary-foreground text-note flex h-12 items-center gap-2 rounded-full px-5 font-bold'
        >
          <LogIn className='size-4' />
          {t('signIn')}
        </button>
      )
    }
    return (
      <OrderButton
        open={expanded}
        onOpen={() => onExpandedChange(true)}
        onPlace={() => void order.submit()}
        busy={order.isPending}
        online={order.payAhead.online}
        disabled={order.tableUnconfirmed}
        // A delivery short of something: the button stays pressable, and a press shows what is missing
        blocked={order.delivery.active && !order.delivery.ready}
        onBlocked={showDeliveryNote}
      />
    )
  })()

  return (
    // Bare, it takes no room: its row stays drawn where it will be (anchored to the bottom, over the
    // menu, faded out) so an item flying in lands on its place while the row grows under it
    <div
      className='relative z-10 shrink-0 transition-[height] duration-300 ease-out motion-reduce:transition-none'
      style={{ height: bare ? 0 : DOCK_H }}
    >
      <AnimatePresence>
        {hint.showing && !expanded && (
          <div key='drag-words' className='absolute inset-x-0 bottom-full z-20 mb-4 flex justify-center'>
            <HintBubble>
              <ShoppingBag className='size-3.5' />
              {t('ninjaHintTray')}
            </HintBubble>
          </div>
        )}
      </AnimatePresence>

      {/* The order: a sheet that rises out of the dock, clipped at the dock's top edge so it seems to come from inside it */}
      {sheetOn && !empty && (
        <div
          className='pointer-events-none absolute inset-x-0 overflow-hidden rounded-t-[1.75rem]'
          // As tall as the order needs, up to nearly the whole screen: the dock and its tabs stay under it and a
          // strip of the menu over it. It was held to two thirds of the screen, so an order of five or six
          // items scrolled inside a sheet with room to spare above it
          style={{
            bottom: DOCK_H - TUCK,
            height: `calc(100svh - ${DOCK_H + TABS_H + DOCK_INSET}px - env(safe-area-inset-bottom) - 4.5rem)`,
          }}
        >
          <motion.div
            ref={sheetRef}
            role='dialog'
            aria-label={t('ninjaYourOrder')}
            className='slab pointer-events-auto absolute inset-x-0 bottom-0 flex max-h-full flex-col rounded-t-[1.75rem] pb-7'
            style={{ y }}
          >
            <SheetHandle
              onClose={() => onExpandedChange(false)}
              onPanStart={pan.start}
              onPan={(info) => pan.move('sheet', info)}
              onPanEnd={(info) => pan.end('sheet', info)}
            />
            <SeatShown.Provider value={seatShown}>
              <OrderSheet order={order} extras={extras} cloudKitchen={cloudKitchen} canOrder={canOrder} />
            </SeatShown.Provider>
          </motion.div>
        </div>
      )}
      {sheetOn && !empty && !reduced && <SeatFlights seats={seats} openness={openness} />}

      {/* The tray's row of the dock */}
      {/* px-6: the items and the total start where a card's name does */}
      <div
        ref={dockRef}
        className={cn(
          '@container absolute inset-x-0 bottom-0 flex items-center gap-3 ps-6 pe-3 transition-opacity duration-200',
          bare && 'pointer-events-none opacity-0'
        )}
        style={{ height: DOCK_H }}
      >
        <motion.button
          type='button'
          // The dock pulls the order up; a tap opens it too
          onPanStart={pan.start}
          onPan={(_, info) => pan.move('dock', info)}
          onPanEnd={(_, info) => pan.end('dock', info)}
          onTap={() => !empty && onExpandedChange(!expanded)}
          aria-expanded={expanded}
          aria-label={t('ninjaYourOrder')}
          disabled={empty}
          className='flex min-w-0 flex-1 touch-none items-center gap-3 text-start'
        >
          {/* The dock's grab handle, always there: the open sheet shows none of its own, so there is only ever the one, and it goes up and down with the sheet */}
          <motion.span
            aria-hidden
            className='bg-background/30 absolute left-1/2 h-1 w-9 -translate-x-1/2 rounded-full'
            style={{ top: HANDLE_TOP, y: handleY }}
          />
          <motion.div
            ref={targetRef}
            key={bump}
            initial={bump > 0 && !reduced ? { scale: 1.18 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 14 }}
            className='relative flex h-11 min-w-11 shrink-0 items-center'
            style={reduced ? undefined : { width: thumbsSize, minWidth: thumbsSize, marginInlineEnd: thumbsGap }}
          >
            {empty ? (
              <span className='border-background/30 grid size-11 place-items-center rounded-full border border-dashed'>
                <ShoppingBag className='size-4 opacity-60' />
              </span>
            ) : (
              <Thumbs summary={summary} shown={reduced ? (expanded ? 0 : 1) : dockThumbsShown} />
            )}
          </motion.div>
          <span className='min-w-0 flex-1'>
            {empty ? (
              <span className='text-caption line-clamp-2 leading-snug opacity-70'>{t('ninjaEmptyTray')}</span>
            ) : (
              <>
                <motion.span
                  className='text-caption block truncate opacity-70'
                  style={reduced ? undefined : { opacity: countOpacity, height: countHeight }}
                >
                  {t('itemCount', { count: summary.count })}
                  <OrderOnItsWay />
                </motion.span>
                <motion.span
                  className='block origin-[0%_50%] rtl:origin-[100%_50%]'
                  style={reduced ? undefined : { scale: totalScale }}
                >
                  <Odometer value={price(total)} className='text-name @max-[21rem]:text-note font-bold' />
                </motion.span>
                {/* What the code and the points take off, under the total they took it from */}
                <AnimatePresence initial={false}>
                  {extras.promoDiscount + extras.pointsDiscount > 0 && (
                    <motion.span
                      key='saved'
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={SPRING}
                      className='text-micro block font-semibold text-emerald-400 tabular-nums'
                    >
                      −{price(extras.promoDiscount + extras.pointsDiscount)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </>
            )}
          </span>
        </motion.button>
        {action}
      </div>
    </div>
  )
}

function Thumbs({ summary, shown }: { summary: ReturnType<typeof traySummary>; shown: MotionValue<number> | number }) {
  return (
    // space-x is logical in Tailwind v4: it overlaps the right way in Arabic without a reverse
    <motion.span className='relative flex items-center -space-x-3' style={{ opacity: shown }}>
      {summary.thumbs.map((thumb) => (
        <span
          key={thumb.key}
          data-thumb={thumb.key}
          className='bg-background/15 ring-foreground relative size-11 shrink-0 overflow-hidden rounded-full ring-2'
        >
          <ItemPhoto src={thumb.pictureUrl} />
        </span>
      ))}
      {summary.more > 0 && (
        <span className='bg-primary text-primary-foreground ring-foreground text-micro absolute -end-1.5 -bottom-1 z-10 grid h-5 min-w-5 place-items-center rounded-full px-1 font-bold ring-2'>
          +{summary.more}
        </span>
      )}
    </motion.span>
  )
}

type Seat = {
  key: string
  from: { x: number; y: number; width: number; height: number }
  to: { x: number; y: number; width: number; height: number }
  src: string | null
  label: string
  /** Its own circle in the dock; the others come out from behind the stack */
  fromDock: boolean
}

/** Whether a row's photo shows: only once the sheet is fully open, when its circle has landed on it */
const SeatShown = createContext<MotionValue<number> | number>(1)

/**
 * The circles in flight between the dock and the rows, driven by how far
 * the sheet is open, so they follow a finger and come back the way they went.
 * Visible only between shut and open; at either end the real ones show.
 */
function SeatFlights({ seats, openness }: { seats: Seat[]; openness: MotionValue<number> }) {
  const visible = useTransform(openness, (v): number => (v > 0.001 && v < 0.999 ? 1 : 0))
  return (
    <motion.div aria-hidden className='pointer-events-none fixed inset-0 z-50' style={{ opacity: visible }}>
      {seats.map((seat, i) => (
        <SeatFlight key={seat.key} seat={seat} openness={openness} order={i} count={seats.length} />
      ))}
    </motion.div>
  )
}

function SeatFlight({
  seat,
  openness,
  order,
  count,
}: {
  seat: Seat
  openness: MotionValue<number>
  order: number
  count: number
}) {
  // Each circle leaves a touch after the one below it, so they fan out instead of moving as a block
  const lag = count > 1 ? ((count - 1 - order) / (count - 1)) * 0.25 : 0
  const progress = useTransform(openness, (v) => {
    const t = Math.max(0, Math.min(1, (v - lag) / (1 - lag)))
    return t * t * (3 - 2 * t)
  })
  const { from, to } = seat
  const lerp = (a: number, b: number) => (p: number) => a + (b - a) * p
  const x = useTransform(progress, lerp(from.x, to.x))
  // A small rise in the middle of the flight, the same arc an item takes into the tray
  const y = useTransform(progress, (p) => lerp(from.y, to.y)(p) - Math.sin(p * Math.PI) * 18)
  const width = useTransform(progress, lerp(from.width, to.width))
  const height = useTransform(progress, lerp(from.height, to.height))
  const opacity = useTransform(progress, (p) => (seat.fromDock ? 1 : Math.min(1, p * 3)))
  return (
    <motion.span
      className='slab ring-foreground text-note absolute top-0 left-0 grid place-items-center overflow-hidden font-bold shadow-lg ring-2'
      // A circle the whole way, as in the dock and on the row: only its size changes
      style={{ x, y, width, height, borderRadius: '50%', opacity }}
    >
      <ItemPhoto src={seat.src} />
    </motion.span>
  )
}

/** The open sheet's top edge: pulled down or tapped, it closes; no bar of its own, the dock's handle has come up onto it */
function SheetHandle({
  onClose,
  onPanStart,
  onPan,
  onPanEnd,
}: {
  onClose: () => void
  onPanStart: () => void
  onPan: (info: PanInfo) => void
  onPanEnd: (info: PanInfo) => void
}) {
  const t = useT()
  return (
    <motion.button
      type='button'
      aria-label={t('close')}
      onTap={onClose}
      onPanStart={onPanStart}
      onPan={(_, info) => onPan(info)}
      onPanEnd={(_, info) => onPanEnd(info)}
      data-pull-handle
      className='h-8 w-full shrink-0 touch-none'
    />
  )
}

function OrderSheet({
  order,
  extras,
  cloudKitchen,
  canOrder,
}: {
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
}) {
  const t = useT()
  const localized = useLocalized()
  const lines = useCart((s) => s.lines)

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex items-baseline justify-between px-5 pb-2'>
        <h2 className='heading text-headline'>{t('ninjaYourOrder')}</h2>
      </div>
      {/* pb-3: the sheet's own padding already clears the dock it tucks under */}
      <div className='no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3'>
        {/* A line added while the order is open grows into place, and the sheet grows with it, rather than
            the whole sheet jumping a row taller; the lines it opens with are simply there */}
        <AnimatePresence initial={false}>
          {lines.map((line) => (
            <motion.div
              key={lineKey(line)}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              transition={{ duration: 0.26, ease: 'easeOut' }}
              className='overflow-hidden'
            >
              <SwipeLine line={line} />
            </motion.div>
          ))}
        </AnimatePresence>
        {/* What goes well with what is in it: one suggestion, waved away or added in a tap */}
        {canOrder && <TrayNudge />}
        {/* The note, a code, points: small pills under the items, each opening only when wanted */}
        <div className='mt-3 px-2'>
          <TrayExtras extras={extras} />
        </div>
        {/* Where the order goes, or why it cannot yet; nothing to say leaves no gap */}
        <div className='text-note mt-3 flex flex-col gap-2 px-2 empty:hidden'>
          {order.tableUnconfirmed && order.activePlace ? (
            <div className='text-foreground rounded-2xl'>
              <StillHereCard place={order.activePlace} />
            </div>
          ) : order.destination ? (
            <div className='flex items-center gap-2 opacity-70'>
              <PlaceIcon kind={order.destination.placeKind} className='size-4' />
              {localized(order.destination.name)}
            </div>
          ) : order.delivery.offered ? (
            <>
              <DeliveryChoice delivery={order.delivery} cloudKitchen={cloudKitchen} />
              {order.block === 'table' && (
                <p className='opacity-80'>{t(cloudKitchen ? 'signInToOrderPickup' : 'scanTableToOrder')}</p>
              )}
              {!order.block && order.payAhead.offered && (
                <PayChoice
                  payAhead={order.payAhead}
                  delivering={order.delivery.active}
                  fee={order.payAhead.feeFor(extras.total + order.delivery.fee)}
                />
              )}
            </>
          ) : order.block === 'table' ? (
            <p className='opacity-80'>{t(cloudKitchen ? 'signInToOrderPickup' : 'scanTableToOrder')}</p>
          ) : order.block === 'account' ? (
            <p className='opacity-80'>{t('tableOrdersNeedAccount')}</p>
          ) : (
            <>
              {/* No delivery, more than one branch: which one it is collected from, a tap from choosing another */}
              <PickupFrom onlyWithChoice />
              {order.isGuest && (
                <div className='flex items-center gap-2 opacity-70'>
                  <ShoppingBag className='size-4' />
                  {t(cloudKitchen ? 'orderToCollect' : 'guestOrderToCollect')}
                </div>
              )}
              {order.payAhead.offered && (
                <PayChoice payAhead={order.payAhead} delivering={false} fee={order.payAhead.feeFor(extras.total)} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * One line of the order: swipe it either way to take it off, or step it up
 * and down. Its photo is the landing place of its circle from the dock.
 */
/** How long a removed line takes to fold shut, ms */
const FOLD_MS = 240

function SwipeLine({ line }: { line: CartLine }) {
  const t = useT()
  const seatShown = useContext(SeatShown)
  const price = usePrice()
  const language = useLanguage((s) => s.language)
  const setQuantity = useCart((s) => s.setQuantity)
  const add = useCart((s) => s.add)
  const x = useMotionValue(0)
  // The red under a line only shows once it moves, so no edge of it leaks round the corners
  const warn = useTransform(x, (v) => Math.min(1, Math.abs(v) / 48))
  // The bin shows on the side the line uncovers: the left as it moves right, the right as it moves left
  const binLeft = useTransform(x, (v) => (v > 0 ? 1 : 0))
  const binRight = useTransform(x, (v) => (v < 0 ? 1 : 0))
  const row = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  // Slid out: the red it leaves behind folds shut, and only then is the item taken off
  const [folding, setFolding] = useState(false)
  const key = lineKey(line)
  // A business may write its menu in one language only: each name falls back to the other
  const name = (language === 'ar' ? line.nameAr : line.nameEn) || line.nameEn || line.nameAr
  const options = line.customizations
    .map((c) => (language === 'ar' ? c.optionNameAr : c.optionNameEn) || c.optionNameEn || c.optionNameAr || '')
    .join('، ')

  const remove = (direction: number) => {
    setLeaving(true)
    const width = row.current?.offsetWidth ?? 320
    // On timers, not the animations' promises: a drag let go snaps back to its origin at the same
    // moment and cuts the slide short, and a cut animation never says it finished
    animate(x, direction * width, { duration: 0.18, ease: 'easeIn' })
    window.setTimeout(() => setFolding(true), 180)
    window.setTimeout(removed, 180 + FOLD_MS)
  }

  const removed = () => {
    setQuantity(key, 0)
    // Gone with a flick is easy to regret: the toast puts it back
    toast.info(t('ninjaRemoved', { name }), {
      action: { label: t('ninjaUndo'), onClick: () => add(line) },
      duration: 5000,
    })
  }

  return (
    <motion.div
      layout='position'
      transition={SPRING}
      initial={false}
      animate={
        folding ? { height: 0, opacity: 0, transition: { duration: FOLD_MS / 1000, ease: ease.exit } } : undefined
      }
      className='relative overflow-hidden rounded-2xl'
    >
      <motion.div
        aria-hidden
        style={{ opacity: warn }}
        className='bg-destructive absolute inset-0 flex items-center justify-between px-5 text-white'
        dir='ltr'
      >
        <motion.span style={{ opacity: binLeft }}>
          <Trash2 className='size-5' />
        </motion.span>
        <motion.span style={{ opacity: binRight }}>
          <Trash2 className='size-5' />
        </motion.span>
      </motion.div>
      <motion.div
        ref={row}
        style={{ x }}
        drag={leaving ? false : 'x'}
        // Snapping back is for a swipe that did not go far enough; one that did is left to slide out
        dragSnapToOrigin={!leaving}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDragEnd={(_, info) => {
          const width = row.current?.offsetWidth ?? 0
          if (swipeRemoves(info.offset.x, width, info.velocity.x))
            remove(Math.sign(info.offset.x || info.velocity.x) || 1)
        }}
        className='bg-foreground relative flex touch-pan-y items-center gap-3 px-2 py-2.5'
      >
        <motion.span
          data-seat={key}
          data-src={line.pictureUrl ?? ''}
          data-label={name.charAt(0)}
          className='bg-background/10 text-name grid size-12 shrink-0 place-items-center overflow-hidden rounded-full font-bold'
          style={{ opacity: seatShown }}
        >
          <ItemPhoto src={line.pictureUrl} />
        </motion.span>
        <span className='min-w-0 flex-1'>
          <span className='text-note block truncate font-semibold'>{name}</span>
          {options && <span className='text-caption block truncate opacity-60'>{options}</span>}
          {line.specialInstructions && (
            <span className='text-caption block truncate italic opacity-60'>"{line.specialInstructions}"</span>
          )}
          <span className='text-note block font-bold tabular-nums'>{price(line.price * line.quantity)}</span>
        </span>
        <span className='flex items-center gap-1'>
          <button
            type='button'
            aria-label={line.quantity === 1 ? t('ninjaRemove') : t('ninjaLess')}
            onClick={() => (line.quantity === 1 ? remove(-1) : setQuantity(key, line.quantity - 1))}
            className='bg-background/10 grid size-8 place-items-center rounded-full'
          >
            {line.quantity === 1 ? <Trash2 className='size-3.5' /> : <Minus className='size-3.5' />}
          </button>
          <span className='text-note w-6 text-center font-bold tabular-nums'>{line.quantity}</span>
          <button
            type='button'
            aria-label={t('ninjaMore')}
            onClick={() => setQuantity(key, line.quantity + 1)}
            className='bg-background/10 grid size-8 place-items-center rounded-full'
          >
            <Plus className='size-3.5' />
          </button>
        </span>
      </motion.div>
    </motion.div>
  )
}

/**
 * The dock's way to the order, where the thumb is. Shut, it opens the order
 * to look over (what is in it, a note, a code, where it goes); open, the
 * same button places it, a tap as in any app, so nothing is sent unseen.
 */
function OrderButton({
  open,
  onOpen,
  onPlace,
  busy,
  online = false,
  disabled,
  blocked = false,
  onBlocked,
}: {
  open: boolean
  onOpen: () => void
  onPlace: () => void
  busy: boolean
  /** Paid ahead: the button goes on to paying */
  online?: boolean
  /** The order cannot go yet (the table is still to be confirmed in the sheet) */
  disabled?: boolean
  /**
   * The order cannot go yet for a reason written further up the order (a delivery short of its minimum, out of
   * range, with no address). The button looks held but takes a press, and the press brings that reason into
   * sight: a dead button left the customer hunting through a long order for why
   */
  blocked?: boolean
  onBlocked?: () => void
}) {
  const t = useT()
  const swap = blurSwap(useReducedMotion())
  // Said once the order is open, in place of Place order; shut, the button only opens it
  const state = busy ? 'busy' : open ? 'place' : 'order'
  return (
    <motion.button
      type='button'
      layout
      transition={SPRING}
      disabled={open && (disabled || busy)}
      aria-disabled={open && blocked ? true : undefined}
      aria-busy={busy}
      onClick={open ? (blocked ? onBlocked : onPlace) : onOpen}
      style={{ borderRadius: 24 }}
      className={cn(
        'bg-primary text-primary-foreground text-body flex h-12 items-center gap-2 overflow-hidden px-5 font-bold whitespace-nowrap shadow-[0_8px_20px_-10px_rgb(0_0_0/0.45)] transition-[opacity,scale] active:scale-[0.97] disabled:opacity-60 motion-reduce:transform-none @max-[21rem]:h-11 @max-[21rem]:px-4',
        'shrink-0',
        open && blocked && 'opacity-60'
      )}
    >
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.span key={state} className='flex min-w-0 items-center gap-2' {...swap}>
          {state === 'busy' ? (
            <>
              <Loader2 className='size-4 animate-spin' />
              {t('ninjaSending')}
            </>
          ) : state === 'place' ? (
            <>
              {online ? <CreditCard className='size-4' /> : <Check className='size-4' strokeWidth={3} />}
              {t(online ? 'payAheadPlace' : 'placeOrder')}
            </>
          ) : (
            t('ninjaOrder')
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}

/**
 * The order already sent, said on the tray's own row while the tray holds
 * another not yet sent: the row covers the dock's, so an order on its way
 * went out of sight the moment something new went into the tray. Quiet, in
 * the row's caption beside the count: a pill over the dock for it read as
 * an alert.
 */
function OrderOnItsWay() {
  const { stage, orderNumber } = useDockOrder()
  const language = useLanguage((s) => s.language)
  const standard = useArabicStyle((s) => s.standard)
  // Waiting for its payment is the dock's own business, with the way to pay
  if (!stage || stage === 'awaitingPayment') return null
  return (
    <>
      {' · '}
      {words(STAGE_LABEL[stage], language, standard)}
      {orderNumber != null && (
        <span className='tabular-nums'>
          {' #\u200f'}
          {orderNumber}
        </span>
      )}
    </>
  )
}
