import { useEffect, type RefObject } from 'react'
import { Send, ShoppingBag } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { ScanTableButton } from '@/features/places/public'
import { HintBubble } from '../../../../components/ninja/gestures/hint-bubble'
import { useHint, useTimeout } from '../../../../components/ninja/gestures/use-hint'
import { Odometer } from '../../../../components/ninja/odometer'
import { useCart } from '../../cart'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { OrderSheet } from './order-sheet'
import { DOCK_H, SPRING, trayOpensAfterDrag, traySummary, type TrayOrder } from './tray-model'
import { Thumbs } from './tray-seats'
import { OrderOnItsWay } from './tray-sheet'

export type { TrayOrder }

/** How long the first item's line about the order stays up, ms */
const TRAY_CUE_MS = 4500

/**
 * The tray: the order not yet sent, the top row of the dock (the app's tabs are the row under it, one
 * dark slab). It shows the items' photos, how many there are and a total that rolls, with the way to
 * the order at its end. A tap on it, a pull up, or that button opens the order as a sheet of its own
 * (order-sheet.tsx): one page with what is in it, where it goes, what it comes to and the button that sends it. The first item to
 * land says where the order is, once.
 */
export function Tray({
  targetRef,
  bump,
  expanded,
  onExpandedChange,
  canOrder,
  order,
  extras,
  cloudKitchen,
  bare = false,
  sent = null,
}: {
  /** Where a flying photo lands */
  targetRef: RefObject<HTMLDivElement | null>
  /** Goes up by one each time a photo lands, to give the tray a nudge */
  bump: number
  /** The order's sheet is open */
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  canOrder: boolean
  order: TrayOrder
  /** The note, the code and the points, set in the open order */
  extras: CheckoutExtras
  cloudKitchen: boolean
  /** Nothing in it and nothing on its way, and no bill or table in the dock: the row folds away, leaving the tabs */
  bare?: boolean
  /** The order just sent, while its sheet says so */
  sent?: { orderId: number | null } | null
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

  // The first item in: a line saying where the order is; opening it is the end of that
  const hint = useHint('tray')
  const { pending: hintPending, show: showHint, done: hintDone } = hint
  useEffect(() => {
    if (bump > 0 && hintPending) showHint()
  }, [bump, hintPending, showHint])
  useEffect(() => {
    if (expanded && hintPending) hintDone()
  }, [expanded, hintPending, hintDone])
  useTimeout(hint.showing, TRAY_CUE_MS, hint.done)

  const open = () => !empty && onExpandedChange(true)

  return (
    // Bare, it takes no room: its row stays drawn where it will be (anchored to the bottom, over the
    // menu, faded out) so an item flying in lands on its place while the row grows under it
    <div
      className='relative z-10 shrink-0 transition-[height] duration-300 ease-out motion-reduce:transition-none'
      style={{ height: bare ? 0 : DOCK_H }}
    >
      <AnimatePresence>
        {hint.showing && !expanded && (
          <div key='tray-words' className='absolute inset-x-0 bottom-full z-20 mb-4 flex justify-center'>
            <HintBubble>
              <ShoppingBag className='size-3.5' />
              {t('ninjaHintTray')}
            </HintBubble>
          </div>
        )}
      </AnimatePresence>

      {/* The tray's row of the dock */}
      {/* px-6: the items and the total start where a card's name does */}
      <div
        className={cn(
          '@container absolute inset-x-0 bottom-0 flex items-center gap-3 ps-6 pe-3 transition-opacity duration-200',
          bare && 'pointer-events-none opacity-0'
        )}
        style={{ height: DOCK_H }}
      >
        <motion.button
          type='button'
          // A tap opens the order, and so does pulling the dock up by its handle
          onTap={open}
          onPanEnd={(_, info) => trayOpensAfterDrag(false, info.offset.y, info.velocity.y) && open()}
          aria-haspopup='dialog'
          aria-expanded={expanded}
          aria-label={t('ninjaYourOrder')}
          disabled={empty}
          className='flex min-w-0 flex-1 touch-none items-center gap-3 text-start'
        >
          {/* The dock's grab handle: every row of the dock has it */}
          <span
            aria-hidden
            className='bg-background/30 absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full'
          />
          <motion.div
            ref={targetRef}
            key={bump}
            initial={bump > 0 && !reduced ? { scale: 1.18 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 14 }}
            // A little room past the stack: its +N badge hangs over its end
            className='relative me-1.5 flex h-11 min-w-11 shrink-0 items-center'
          >
            {empty ? (
              <span className='border-background/30 grid size-11 place-items-center rounded-full border border-dashed'>
                <ShoppingBag className='size-4 opacity-60' />
              </span>
            ) : (
              <Thumbs summary={summary} />
            )}
          </motion.div>
          <span className='min-w-0 flex-1'>
            {empty ? (
              <span className='text-caption line-clamp-2 leading-snug opacity-70'>{t('ninjaEmptyTray')}</span>
            ) : (
              <>
                {/* A delivery still short of the branch's minimum says so here, while items are being added,
                    not at the end when the order is about to go */}
                {order.delivery.problem === 'minimum' ? (
                  <span className='text-caption block truncate font-semibold text-amber-300'>
                    {t('deliveryAddMore', { amount: price(order.delivery.short) })}
                  </span>
                ) : (
                  <span className='text-caption block truncate opacity-70'>
                    {t('itemCount', { count: summary.count })}
                    <OrderOnItsWay />
                  </span>
                )}
                <Odometer value={price(total)} className='text-name @max-[21rem]:text-note font-bold' />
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
        {/* The way to the order: it is looked over, and sent, in its own sheet. An order that must be for
            a table goes by the table's code first */}
        {!canOrder || empty ? null : order.block === 'table' ? (
          <ScanTableButton className='h-12 rounded-full px-5' />
        ) : (
          <button
            type='button'
            onClick={open}
            className='bg-primary text-primary-foreground text-body flex h-12 shrink-0 items-center gap-2 rounded-full px-5 font-bold shadow-[0_8px_20px_-10px_rgb(0_0_0/0.45)] transition-transform active:scale-[0.97] motion-reduce:transform-none @max-[21rem]:h-11 @max-[21rem]:px-4'
          >
            <Send className='size-4' />
            {t('ninjaOrder')}
          </button>
        )}
      </div>

      <OrderSheet
        open={expanded && !empty}
        onOpenChange={onExpandedChange}
        order={order}
        extras={extras}
        cloudKitchen={cloudKitchen}
        canOrder={canOrder}
        total={total}
        sent={sent}
      />
    </div>
  )
}
