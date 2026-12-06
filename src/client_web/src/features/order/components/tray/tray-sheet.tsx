import { useContext, useEffect, useRef, useState } from 'react'
import { CreditCard, Loader2, MapPin, Minus, Plus, Send, Trash2 } from 'lucide-react'
import {
  animate,
  AnimatePresence,
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'motion/react'
import { useArabicStyle, useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { blurSwap, ease, useOrderNudge } from '@/lib/motion'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { SignInOptions } from '@/features/auth/public'
import { DeliveryChoice, PickupFrom } from '@/features/delivery/public'
import { PayChoice } from '@/features/pay/public'
import { StillHereCard, PlaceIcon } from '@/features/places/public'
import { ItemPhoto } from '../../../menu/components/item-photo'
import { lineKey, useCart, type CartLine } from '../../cart'
import { useDockOrder } from '../../live-order'
import { STAGE_LABEL, words } from '../../order-pill'
import type { OrderStep } from '../../order-steps'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { SeatShown } from './seat-shown'
import { StepBar } from './step-bar'
import { TrayExtras } from './tray-extras'
import { FOLD_MS, SPRING, swipeRemoves, type TrayOrder } from './tray-model'
import { TrayNudge } from './tray-nudge'

/** The open sheet's top edge: pulled down or tapped, it closes; no bar of its own, the dock's handle has come up onto it */
export function SheetHandle({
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

export function OrderSheet({
  order,
  extras,
  cloudKitchen,
  canOrder,
  steps,
}: {
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  steps?: { current: OrderStep; steps: OrderStep[]; at: number; of: number }
}) {
  const t = useT()
  const localized = useLocalized()
  const lines = useCart((s) => s.lines)

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex items-baseline justify-between px-5 pb-2'>
        <h2 className='heading text-headline'>{t('ninjaYourOrder')}</h2>
      </div>
      {steps && canOrder && !order.destination && order.block !== 'table' && <StepBar {...steps} />}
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
              {!order.block && order.payAhead.offered && (
                <PayChoice
                  payAhead={order.payAhead}
                  delivering={order.delivery.active}
                  fee={order.payAhead.feeFor(extras.total + order.delivery.fee)}
                />
              )}
            </>
          ) : order.block === 'table' ? (
            <p className='opacity-80'>{t(order.isGuest ? 'scanTableToOrder' : 'tablesOnlyHere')}</p>
          ) : order.block === 'account' ? (
            // The ways in, right here in the open order: no second sheet over this one
            <div className='flex flex-col gap-3'>
              <p className='opacity-80'>{t('signInToOrder')}</p>
              <SignInOptions onCard />
            </div>
          ) : (
            <>
              {/* No delivery, more than one branch: which one it is collected from, a tap from choosing another */}
              <PickupFrom onlyWithChoice />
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
export function OrderButton({
  open,
  onOpen,
  onPlace,
  busy,
  online = false,
  disabled,
  blocked = false,
  onBlocked,
  step = 'send',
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
  /** The step the order is at: the open button names it (the address to choose, or sending it) */
  step?: OrderStep
}) {
  const t = useT()
  const reduced = useReducedMotion()
  const swap = blurSwap(reduced)
  // Said once the order is open, in place of Place order; shut, the button only opens it
  const state = busy ? 'busy' : open ? (step === 'address' ? 'address' : 'place') : 'order'
  // An address just chosen is not the end of it: once its sheet has gone the button shakes, so the eye finds
  // the one step left (a buzz with it; under reduce motion it only grows a little)
  const nudge = useOrderNudge()
  const [scope, shake] = useAnimate<HTMLButtonElement>()
  useEffect(() => {
    if (nudge === 0 || !scope.current) return
    navigator.vibrate?.(20)
    void shake(
      scope.current,
      reduced
        ? { scale: [1, 1.06, 1] }
        : { x: [0, -9, 9, -7, 7, -4, 4, 0], scale: [1, 1.06, 1.06, 1.04, 1.04, 1.02, 1, 1] },
      { duration: reduced ? 0.4 : 0.6, delay: 0.45, ease: 'easeInOut' }
    )
  }, [nudge, reduced, shake, scope])
  return (
    <motion.button
      ref={scope}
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
          ) : state === 'address' ? (
            <>
              <MapPin className='size-4' />
              {t('orderStepAddress')}
            </>
          ) : state === 'place' ? (
            <>
              {online ? <CreditCard className='size-4' /> : <Send className='size-4' />}
              {t(online ? 'payAheadPlace' : 'orderStepSend')}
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
export function OrderOnItsWay() {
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
