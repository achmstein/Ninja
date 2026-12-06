import { useEffect, type RefObject } from 'react'
import { LogIn, ShoppingBag } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, type MotionValue } from 'motion/react'
import { usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { DOCK_INSET, TABS_H } from '@/components/ninja/shell/chrome'
import { showDeliveryNote } from '@/features/delivery/public'
import { ScanTableButton } from '@/features/places/public'
import { HintBubble } from '../../../../components/ninja/gestures/hint-bubble'
import { useHint, useTimeout } from '../../../../components/ninja/gestures/use-hint'
import { Odometer } from '../../../../components/ninja/odometer'
import { useCart } from '../../cart'
import { useOrderPages } from '../../order-steps'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { OrderSheet } from './order-sheet'
import { SeatShown } from './seat-shown'
import { DOCK_H, SPRING, TUCK, traySummary, type TrayOrder } from './tray-model'
import { SeatFlights, Thumbs } from './tray-seats'
import { OrderButton, OrderOnItsWay, SheetHandle } from './tray-sheet'
import { useTraySheet } from './use-tray-sheet'

export type { TrayOrder }

/** How long the first item's line about the order stays up, ms */
const TRAY_CUE_MS = 4500

/** The grab handle's distance from the top edge it sits on, px */
const HANDLE_TOP = 6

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

  const {
    sheetOn,
    y,
    sheetRef,
    seats,
    dockRef,
    dockThumbsShown,
    thumbsSize,
    thumbsGap,
    countOpacity,
    countHeight,
    totalScale,
    seatShown,
    handleY,
    pan,
  } = useTraySheet({ expanded, onExpandedChange, empty, openness, reduced, hint, targetRef, bump })

  // The open order's pages: the order, signing in where it must, the door for a delivery; the last one sends it
  const stepped = canOrder && !order.destination && order.block !== 'table'
  const pages = useOrderPages(expanded, {
    signIn: stepped && (order.block === 'account' || (order.delivery.active && order.delivery.problem === 'signIn')),
    address: stepped && order.delivery.active,
  })

  const action = (() => {
    if (!canOrder || empty) return null
    if (order.block === 'table') return <ScanTableButton className='h-12 rounded-full px-5' />
    // Open: the button goes on to the next page, or sends the order from the last one. The sign-in page's
    // own buttons are its way on
    const next = pages.next
    if (expanded && stepped && next) {
      return <OrderButton open onOpen={() => {}} onPlace={() => pages.go(next)} step={next} busy={false} />
    }
    if (expanded && pages.page === 'signIn') return null
    if (order.block) {
      return (
        <button
          type='button'
          onClick={onSignIn}
          className='bg-primary text-primary-foreground text-note flex h-12 items-center gap-2 rounded-full px-5 font-bold'
        >
          <LogIn className='size-4' />
          {t(expanded ? 'orderStepSignIn' : 'signIn')}
        </button>
      )
    }
    return (
      <OrderButton
        open={expanded}
        onOpen={() => onExpandedChange(true)}
        onPlace={() => void order.submit()}
        step='send'
        busy={order.isPending}
        online={order.payAhead.online}
        disabled={order.tableUnconfirmed}
        // A delivery short of something: the button stays pressable, and a press shows what is missing
        blocked={order.delivery.active && !order.delivery.ready}
        // Off the door's page (a delivery always goes by it), the press takes the customer there
        onBlocked={pages.page === 'address' ? showDeliveryNote : () => pages.go('address')}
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
              <OrderSheet order={order} extras={extras} cloudKitchen={cloudKitchen} canOrder={canOrder} pages={pages} />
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
