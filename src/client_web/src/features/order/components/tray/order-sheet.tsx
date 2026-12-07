import { type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { keepOrderOpen, SignInOptions } from '@/features/auth/public'
import { DeliveryAddressPage, DeliveryChoice, PickupFrom, showDeliveryNote } from '@/features/delivery/public'
import { PayChoice } from '@/features/pay/public'
import { ScanTableButton, StillHereCard, PlaceIcon } from '@/features/places/public'
import { lineKey, useCart } from '../../cart'
import type { OrderPage, OrderPages } from '../../order-steps'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { StepBar } from './step-bar'
import { StepButton, type StepAction } from './step-button'
import { TrayExtras } from './tray-extras'
import { SPRING, type TrayOrder } from './tray-model'
import { TrayNudge } from './tray-nudge'
import { SwipeLine } from './tray-sheet'

const TITLES = { order: 'ninjaYourOrder', signIn: 'orderPageSignIn', address: 'orderPageAddress' } as const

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
 * The order, opened from the dock as a sheet of its own: a card over the dimmed page that pages through
 * what is left before it goes. The order itself (its items, extras, and collect or brought), signing in
 * where the customer must, and where it is brought, each sliding in from the way it is going under a
 * back arrow, with a bar counting them. Its one button stays at the card's foot: it names the next
 * page, and on the last one sends the order for what it comes to.
 */
export function OrderSheet({
  open,
  onOpenChange,
  order,
  extras,
  cloudKitchen,
  canOrder,
  pages,
  total,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  pages: OrderPages
  /** What the customer pays: the items, less a code and points, the delivery and payment fees on top */
  total: number
}) {
  const t = useT()
  const price = usePrice()
  const reduced = useReducedMotion()
  const rtl = useLanguage((s) => s.language) === 'ar'
  const { page, dir } = pages
  // Forward comes in from the reading side's end: from the right in English, from the left in Arabic
  const from = reduced ? 0 : dir * (rtl ? -48 : 48)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='gap-0 p-0' onInteractOutside={keepForIsland} aria-describedby={undefined}>
        <div className='flex items-center gap-2 px-5 pe-14 pb-3'>
          {page !== 'order' && (
            <button
              type='button'
              onClick={pages.back}
              aria-label={t('back')}
              className='bg-muted -ms-1 grid size-9 shrink-0 place-items-center rounded-full transition-transform active:scale-95 motion-reduce:transform-none'
            >
              <ArrowLeft className='size-4 rtl:rotate-180' />
            </button>
          )}
          <SheetTitle>{t(TITLES[page])}</SheetTitle>
        </div>
        <OnSlab>
          <StepBar pages={pages.pages} at={pages.at} />
        </OnSlab>
        <div className='overflow-x-clip px-3 pb-3'>
          <AnimatePresence mode='popLayout' initial={false} custom={from}>
            <motion.div
              key={page}
              custom={from}
              variants={{
                enter: (x: number) => ({ x, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                leave: (x: number) => ({ x: -x, opacity: 0 }),
              }}
              initial='enter'
              animate='center'
              exit='leave'
              transition={SPRING}
            >
              <PageBody page={page} order={order} extras={extras} cloudKitchen={cloudKitchen} canOrder={canOrder} />
            </motion.div>
          </AnimatePresence>
        </div>
        <OrderFoot order={order} canOrder={canOrder} pages={pages} total={price(total)} />
      </SheetContent>
    </Sheet>
  )
}

/**
 * The foot of the card, kept in sight over a long order: the button for this page. A page still to come
 * is named and a press goes to it; the last page sends. The sign-in page's own buttons are its way on,
 * and an order that cannot be taken here has none.
 */
function OrderFoot({
  order,
  canOrder,
  pages,
  total,
}: {
  order: TrayOrder
  canOrder: boolean
  pages: OrderPages
  total: string
}) {
  if (!canOrder || pages.page === 'signIn') return null
  const next = pages.next
  // A delivery short of something: the button stays pressable, and a press shows what is missing, on
  // the door's page (a delivery always goes by it)
  const held = !next && order.delivery.active && !order.delivery.ready
  const action: StepAction = next ?? (order.isPending ? 'busy' : order.payAhead.online ? 'pay' : 'send')
  return (
    <OnSlab className='sticky bottom-0 z-10 px-4 pt-2 pb-4'>
      {order.block === 'table' ? (
        <ScanTableButton className='h-14 w-full rounded-full' />
      ) : (
        <StepButton
          action={action}
          total={total}
          disabled={!next && order.tableUnconfirmed}
          held={held}
          onPress={() => {
            if (next) pages.go(next)
            else if (held) {
              if (pages.page === 'address') showDeliveryNote()
              else pages.go('address')
            } else void order.submit()
          }}
        />
      )}
    </OnSlab>
  )
}

function PageBody({
  page,
  order,
  extras,
  cloudKitchen,
  canOrder,
}: {
  page: OrderPage
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
}) {
  const t = useT()
  const localized = useLocalized()
  const lines = useCart((s) => s.lines)
  const payAhead = (delivering: boolean, total: number) =>
    !order.block &&
    order.payAhead.offered && (
      <PayChoice payAhead={order.payAhead} delivering={delivering} fee={order.payAhead.feeFor(total)} />
    )

  // The ways in are a sheet's own, in its scheme: not the dock's
  if (page === 'signIn')
    return (
      <div className='text-note flex flex-col gap-3 px-2'>
        <p className='text-muted-foreground'>
          {t(order.block === 'account' ? 'signInToOrder' : 'deliveryNeedsAccount')}
        </p>
        <SignInOptions onCard onLeave={keepOrderOpen} />
      </div>
    )

  if (page === 'address')
    return (
      <OnSlab className='text-note px-2'>
        <DeliveryAddressPage delivery={order.delivery}>
          {payAhead(true, extras.total + order.delivery.fee)}
        </DeliveryAddressPage>
      </OnSlab>
    )

  return (
    <OnSlab>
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
            {/* Collect it or have it brought; brought, the door is the next page */}
            <DeliveryChoice delivery={order.delivery} cloudKitchen={cloudKitchen} />
            {!order.delivery.active && payAhead(false, extras.total)}
          </>
        ) : order.block === 'table' ? (
          <p className='opacity-80'>{t(order.isGuest ? 'scanTableToOrder' : 'tablesOnlyHere')}</p>
        ) : order.block === 'account' ? null : (
          <>
            {/* No delivery, more than one branch: which one it is collected from, a tap from choosing another */}
            <PickupFrom onlyWithChoice />
            {payAhead(false, extras.total)}
          </>
        )}
      </div>
    </OnSlab>
  )
}
