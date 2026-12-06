import { ArrowLeft } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useLanguage, useLocalized, useT } from '@/lib/i18n'
import { SignInOptions } from '@/features/auth/public'
import { DeliveryAddressPage, DeliveryChoice, PickupFrom } from '@/features/delivery/public'
import { PayChoice } from '@/features/pay/public'
import { StillHereCard, PlaceIcon } from '@/features/places/public'
import { lineKey, useCart } from '../../cart'
import type { OrderPage, OrderPages } from '../../order-steps'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { StepBar } from './step-bar'
import { TrayExtras } from './tray-extras'
import { SPRING, type TrayOrder } from './tray-model'
import { TrayNudge } from './tray-nudge'
import { SwipeLine } from './tray-sheet'

const TITLES = { order: 'ninjaYourOrder', signIn: 'orderPageSignIn', address: 'orderPageAddress' } as const

/**
 * The open order, one card over the dock that pages through what is left before it goes: the order
 * itself (its items, extras, and collect or brought), signing in where the customer must, and where it
 * is brought. Each page slides in from the way it is going, under a back arrow; the dock's button below
 * names the next page, and on the last one sends it.
 */
export function OrderSheet({
  order,
  extras,
  cloudKitchen,
  canOrder,
  pages,
}: {
  order: TrayOrder
  extras: CheckoutExtras
  cloudKitchen: boolean
  canOrder: boolean
  pages: OrderPages
}) {
  const t = useT()
  const reduced = useReducedMotion()
  const rtl = useLanguage((s) => s.language) === 'ar'
  const { page, dir } = pages
  // Forward comes in from the reading side's end: from the right in English, from the left in Arabic
  const from = reduced ? 0 : dir * (rtl ? -48 : 48)
  const stepped = canOrder && !order.destination && order.block !== 'table'

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex items-center gap-2 px-5 pb-2'>
        {page !== 'order' && (
          <button
            type='button'
            onClick={pages.back}
            aria-label={t('back')}
            className='bg-background/12 -ms-1 grid size-9 shrink-0 place-items-center rounded-full'
          >
            <ArrowLeft className='size-4 rtl:rotate-180' />
          </button>
        )}
        <h2 className='heading text-headline'>{t(TITLES[page])}</h2>
      </div>
      {stepped && <StepBar pages={pages.pages} at={pages.at} sends={pages.next === null && page !== 'signIn'} />}
      <div className='no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-3'>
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
    </div>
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

  if (page === 'signIn')
    return (
      <div className='text-note flex flex-col gap-3 px-2'>
        <p className='opacity-80'>{t(order.block === 'account' ? 'signInToOrder' : 'deliveryNeedsAccount')}</p>
        <SignInOptions onCard />
      </div>
    )

  if (page === 'address')
    return (
      <div className='text-note px-2'>
        <DeliveryAddressPage delivery={order.delivery}>
          {payAhead(true, extras.total + order.delivery.fee)}
        </DeliveryAddressPage>
      </div>
    )

  return (
    <>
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
    </>
  )
}
