import { type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { keepOrderOpen, SignInOptions } from '@/features/auth/public'
import { chooseAddress, DeliveryChoice, DeliveryWhere, PickupFrom, showDeliveryNote } from '@/features/delivery/public'
import { PayChoice } from '@/features/pay/public'
import { ScanTableButton, StillHereCard, PlaceIcon } from '@/features/places/public'
import { lineKey, useCart } from '../../cart'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { OrderReceipt } from './order-receipt'
import { StepButton, type StepAction } from './step-button'
import { TrayExtras } from './tray-extras'
import { type TrayOrder } from './tray-model'
import { TrayNudge } from './tray-nudge'
import { SwipeLine } from './tray-sheet'

/**
 * The dock's slab inside a sheet. A sheet is set in the dark scheme, where the slab's own colours would
 * resolve to the dark page's; here they are the dock's again, so what was drawn for the dock (the
 * order's lines, the step bar, the button) reads in a sheet as it does on the dock.
 */
const DOCK_SLAB = {
  '--slab': 'var(--dock-slab)',
  '--slab-ink': 'var(--dock-slab-ink)',
  '--slab-primary': 'var(--dock-primary)',
  '--slab-primary-foreground': 'var(--dock-primary-foreground)',
} as CSSProperties

function OnSlab({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('slab', className)} style={DOCK_SLAB}>
      {children}
    </div>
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
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  /** What the customer pays: the items, less a code and points, the delivery and payment fees on top */
  total: number
}) {
  const t = useT()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='max-h-[94svh] gap-0 p-0' onInteractOutside={keepForIsland} aria-describedby={undefined}>
        <div className='px-5 pe-14 pb-3'>
          <SheetTitle>{t('ninjaYourOrder')}</SheetTitle>
        </div>
        <div className='px-3 pb-3'>
          <PageBody order={order} extras={extras} cloudKitchen={cloudKitchen} canOrder={canOrder} total={total} />
        </div>
        <OrderFoot order={order} canOrder={canOrder} total={total} />
      </SheetContent>
    </Sheet>
  )
}

/** The order needs an account before it can go: this business's orders do, or its deliveries */
function needsSignIn(order: TrayOrder) {
  return order.block === 'account' || (order.delivery.active && order.isGuest)
}

/**
 * The foot of the card, kept in sight over a long order: the button that sends it. A customer who has to
 * sign in first has the ways in here instead, one tap from the order; a delivery short of something
 * keeps the button pressable, and a press shows what is missing (or opens the addresses, with none
 * chosen). An order that cannot be taken here has no foot.
 */
function OrderFoot({ order, canOrder, total }: { order: TrayOrder; canOrder: boolean; total: number }) {
  const t = useT()
  const price = usePrice()
  if (!canOrder) return null
  if (order.block === 'table')
    return (
      <OnSlab className='sticky bottom-0 z-10 px-4 pt-2 pb-4'>
        <ScanTableButton className='h-14 w-full rounded-full' />
      </OnSlab>
    )
  // The ways in are a sheet's own, in its scheme: not the dock's
  if (needsSignIn(order))
    return (
      // Kept short: the order is what the sheet is for. One line saying why, the ways in side by side,
      // and for someone sitting in the shop a quiet line to their table's code
      <div className='bg-background border-foreground/10 sticky bottom-0 z-10 flex flex-col gap-2.5 border-t px-4 pt-3 pb-4'>
        <p className='text-note text-center font-semibold'>
          {t(order.block === 'account' ? 'signInToOrder' : 'deliveryNeedsAccount')}
        </p>
        <SignInOptions compact onLeave={keepOrderOpen} />
        {/* Not for a delivery: whoever has it brought is not at a table */}
        {order.block === 'account' && order.canScan && !order.delivery.active && (
          <div className='text-caption text-muted-foreground -mb-1.5 flex items-center justify-center gap-1'>
            {t('orAtTable')}
            <ScanTableButton className='text-foreground text-caption h-8 w-auto rounded-full bg-transparent px-2 font-semibold underline underline-offset-4 shadow-none hover:bg-transparent' />
          </div>
        )}
      </div>
    )
  const held = order.delivery.active && !order.delivery.ready
  const action: StepAction = order.isPending ? 'busy' : order.payAhead.online ? 'pay' : 'send'
  return (
    <OnSlab className='sticky bottom-0 z-10 px-4 pt-2 pb-4'>
      <StepButton
        action={action}
        total={price(total)}
        disabled={order.tableUnconfirmed}
        held={held}
        onPress={() => {
          if (!held) void order.submit()
          else if (order.delivery.problem === 'address') chooseAddress()
          else showDeliveryNote()
        }}
      />
    </OnSlab>
  )
}

function PageBody({
  order,
  extras,
  cloudKitchen,
  canOrder,
  total,
}: {
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  total: number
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
          nothing to say leaves no gap */}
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
            <DeliveryChoice delivery={delivery} cloudKitchen={cloudKitchen} />
            {delivery.active && <DeliveryWhere delivery={delivery} />}
          </div>
        ) : order.block === 'table' ? (
          <p className='opacity-80'>{t(order.isGuest ? 'scanTableToOrder' : 'tablesOnlyHere')}</p>
        ) : order.block === 'account' ? null : (
          // No delivery, more than one branch: which one it is collected from, a tap from choosing another
          <PickupFrom onlyWithChoice />
        )}
      </div>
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
      )}
    </OnSlab>
  )
}
