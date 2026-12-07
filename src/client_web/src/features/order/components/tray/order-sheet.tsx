import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { useLanguage, useLocalized, useT } from '@/lib/i18n'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useSignInPreview } from '@/features/auth/public'
import { AddressPicker, DeliveryChoice, DeliveryWhere, PickupFrom, useAddressSheet } from '@/features/delivery/public'
import { PayChoice } from '@/features/pay/public'
import { BranchPicker, StillHereCard, PlaceIcon } from '@/features/places/public'
import { lineKey, useCart } from '../../cart'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { OnSlab } from './on-slab'
import { OrderFoot } from './order-foot'
import { OrderReceipt } from './order-receipt'
import { OrderSent } from './order-sent'
import { Settle } from './settle'
import { TrayExtras } from './tray-extras'
import { SPRING, type TrayOrder } from './tray-model'
import { TrayNudge } from './tray-nudge'
import { SwipeLine } from './tray-sheet'

/**
 * The sheet's height follows what is in it, moving there: the addresses page is shorter than the order,
 * and a sheet that snapped between the two heights made the turn of the page a jump. The content keeps
 * its own height; the box round it is brought to that height on a spring.
 */
function Grow({ page, children }: { page: string; children: ReactNode }) {
  const reduced = useReducedMotion()
  const inner = useRef<HTMLDivElement>(null)
  // 'auto' but for the turn of a page: anything else that changes the height (a line added, the code's
  // field opening and shutting) moves by itself, and a box measured a frame behind it shook the foot
  const height = useMotionValue<number | string>('auto')
  const shown = useRef(page)
  useLayoutEffect(() => {
    const el = inner.current
    if (shown.current === page || !el || reduced || typeof ResizeObserver === 'undefined') {
      shown.current = page
      return
    }
    shown.current = page
    // Held at the height it has, then brought to each height the new page takes as it comes in
    height.set(el.offsetHeight)
    let moving: { stop: () => void } | undefined
    const observer = new ResizeObserver(() => {
      moving?.stop()
      moving = animate(height, el.offsetHeight, SPRING)
    })
    observer.observe(el)
    const done = setTimeout(() => {
      observer.disconnect()
      moving?.stop()
      height.set('auto')
    }, 700)
    return () => {
      clearTimeout(done)
      observer.disconnect()
      moving?.stop()
      height.set('auto')
    }
  }, [page, reduced, height])
  return (
    // overflow-clip, not hidden: the order's foot still sticks to the sheet's own scroll
    <motion.div style={{ height }} className='shrink-0 overflow-clip'>
      <div ref={inner} className='flex flex-col'>
        {children}
      </div>
    </motion.div>
  )
}

/** A tap on the island (a line taken off, with its Undo) is not a tap away from the order */
const keepForIsland = (event: Event) => {
  if (event.target instanceof Element && event.target.closest('[data-sileo-viewport]')) event.preventDefault()
}

/**
 * The order, opened from the dock as a sheet of its own: one page, read top to bottom, with everything
 * that is decided before it goes. What is in it; a note, a code, points; collected or brought, and to
 * which door (the last one used is there already, a tap changes it); how it is paid; what it all comes
 * to. Nothing is a step to get through: what is already known is simply shown, and only what is missing
 * asks. Its one button stays at the card's foot and sends the order for what it comes to; a customer
 * who must sign in first finds the ways in there instead, and comes back to this page as they left it.
 */
export function OrderSheet({
  open,
  onOpenChange,
  order,
  extras,
  cloudKitchen,
  canOrder,
  total,
  sent,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  /** What the customer pays: the items, less a code and points, the delivery and payment fees on top */
  total: number
  /** Just sent: the sheet says so (the order's number, who has it) before it shuts */
  sent: { orderId: number | null } | null
}) {
  const t = useT()
  // The addresses and the branches are pages of this sheet, never a sheet over it: the order turns to
  // one (a back arrow at its head) and back again once a door or a branch is picked
  const addresses = useAddressSheet((a) => a.open)
  const setAddresses = useAddressSheet((a) => a.setOpen)
  const [branches, setBranches] = useState(false)
  // The preview's pretend Send shows the same page, with a number made up
  const pretended = useSignInPreview((p) => p.sent)
  const said = sent ?? (pretended ? { orderId: 1024 } : null)
  const view = said
    ? 'sent'
    : !open
      ? 'order'
      : addresses && order.delivery.active
        ? 'address'
        : branches
          ? 'branch'
          : 'order'
  // Shut, it opens next time on the order
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) {
      setBranches(false)
      if (addresses) setAddresses(false)
    }
  }
  // Which way the pages slide: on from the order, or back to it
  const reduced = useReducedMotion()
  const rtl = useLanguage((l) => l.language) === 'ar'
  const from = reduced ? 0 : (view === 'order' ? -1 : 1) * (rtl ? -56 : 56)
  const back = () => {
    setBranches(false)
    setAddresses(false)
  }
  const head = (title: string, extra?: ReactNode) => (
    <div className='flex flex-col gap-2 px-2 pb-3'>
      <div className='flex items-center gap-2 pe-12'>
        <button
          type='button'
          onClick={back}
          aria-label={t('back')}
          className='bg-muted grid size-9 shrink-0 place-items-center rounded-full transition-transform active:scale-95 motion-reduce:transform-none'
        >
          <ArrowLeft className='size-4 rtl:rotate-180' />
        </button>
        <SheetTitle>{title}</SheetTitle>
      </div>
      {extra}
    </div>
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className='max-h-[94svh] gap-0 overflow-x-clip p-0'
        onInteractOutside={keepForIsland}
        aria-describedby={undefined}
      >
        <Grow page={view}>
          {/* Turning to a page and back: the old one fades out first, quickly, then the new one slides in
              from the side it is on (forward from the reading side's end, back from its start). One at a
              time: two pages of different heights drawn over each other flashed through one another */}
          <AnimatePresence mode='wait' initial={false} custom={from}>
            <motion.div
              key={view}
              custom={from}
              variants={{
                enter: (x: number) => ({ x, opacity: 0 }),
                center: { x: 0, opacity: 1, transition: SPRING },
                leave: { opacity: 0, transition: { duration: 0.1, ease: 'easeOut' } },
              }}
              initial='enter'
              animate='center'
              exit='leave'
              className='flex min-h-0 flex-col'
            >
              {view === 'sent' ? (
                <OrderSent orderId={said?.orderId ?? null} />
              ) : view === 'address' ? (
                <div className='px-3 pb-4'>
                  <AddressPicker open onClose={back} header={(title) => head(title)} />
                </div>
              ) : view === 'branch' ? (
                <div className='px-3 pb-4'>
                  <BranchPicker open onPicked={back} header={head} />
                </div>
              ) : (
                <>
                  <div className='px-5 pe-14 pb-3'>
                    <SheetTitle>{t('ninjaYourOrder')}</SheetTitle>
                  </div>
                  <div className='px-3 pb-3'>
                    <PageBody
                      order={order}
                      extras={extras}
                      cloudKitchen={cloudKitchen}
                      canOrder={canOrder}
                      total={total}
                      onChangeBranch={() => setBranches(true)}
                    />
                  </div>
                  <OrderFoot order={order} canOrder={canOrder} total={total} />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </Grow>
      </SheetContent>
    </Sheet>
  )
}

function PageBody({
  order,
  extras,
  cloudKitchen,
  canOrder,
  total,
  onChangeBranch,
}: {
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  total: number
  onChangeBranch: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const lines = useCart((s) => s.lines)
  const { delivery } = order
  // Its fee is the receipt's to say
  const payChoice = !order.block && order.payAhead.offered && (
    <PayChoice payAhead={order.payAhead} delivering={delivery.active} fee={0} />
  )
  const brought = delivery.active && delivery.quoted && delivery.inRange && delivery.problem !== 'areaOff'

  return (
    <OnSlab>
      {/* First, where the order goes (it decides the fee, the minimum and how long), or why it cannot yet;
          nothing to say leaves no gap. Collect or deliver swaps the line under the switch: the box settles
          to it, and the items under it glide */}
      <Settle>
        <div className='text-note mb-3 flex flex-col gap-2 px-2 empty:hidden'>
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
            // One card: collect it or have it brought, and under the switch its answer, the branch it is
            // collected from or the door it goes to (the last one used there already), a tap from changing
            <div className='bg-background/6 flex flex-col gap-0.5 rounded-[1.75rem] p-1.5 [&_[data-where-row]]:bg-transparent'>
              <DeliveryChoice delivery={delivery} cloudKitchen={cloudKitchen} onChangeBranch={onChangeBranch} />
              {delivery.active && <DeliveryWhere delivery={delivery} />}
            </div>
          ) : order.block === 'table' ? (
            <p className='opacity-80'>{t(order.isGuest ? 'scanTableToOrder' : 'tablesOnlyHere')}</p>
          ) : order.block === 'account' ? null : (
            // No delivery, more than one branch: which one it is collected from, a tap from choosing another
            <PickupFrom onlyWithChoice onChange={onChangeBranch} />
          )}
        </div>
      </Settle>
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
      {/* How it is paid: a quiet row, a tap from the other way */}
      {payChoice && <div className='text-note mt-3 flex flex-col px-2'>{payChoice}</div>}
      {/* What it comes to, once there is more to it than its items */}
      {canOrder && !order.block && (
        <Settle>
          <div className='mt-3 px-2 empty:hidden'>
            <OrderReceipt
              subtotal={extras.subtotal}
              promoDiscount={extras.promoDiscount}
              pointsDiscount={extras.pointsDiscount}
              delivery={brought ? delivery.fee : null}
              payFee={order.payAhead.feeFor(extras.total + delivery.fee)}
              total={total}
            />
          </div>
        </Settle>
      )}
    </OnSlab>
  )
}
