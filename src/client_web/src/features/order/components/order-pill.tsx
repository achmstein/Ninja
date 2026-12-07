import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { Bike, Check, ChefHat, CreditCard, House, PackageCheck, ReceiptText, Send, ShoppingBag, X } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { type OrderSummary } from '@ninja/api/ordering'
import { partOf } from '@ninja/web-core/query-keys'
import { useBrandName, useFeatures } from '@/lib/brand'
import { useArabicStyle, useLanguage, useLocalized, usePrice } from '@/lib/i18n'
import { island, type IslandFace } from '@/lib/island'
import { getOrderQueryKey, getOrdersByUserOptions } from '../api/queries'
import { clearLiveOrder, getDeliveryLive, useLiveOrder } from '../live-order'
import {
  CLOCK_SLACK_MS,
  nextCheck,
  PILL_WORDS,
  pickOrder,
  LINGER_MS,
  noteFor,
  pillVisible,
  STAGE_LABEL,
  stageOf,
  useOrderPill,
  words,
  type PillStage,
} from '../order-pill'

const ICONS: Record<PillStage, typeof Send> = {
  awaitingPayment: CreditCard,
  sent: Send,
  confirmed: Check,
  preparing: ChefHat,
  packed: PackageCheck,
  onTheWay: Bike,
  ready: ShoppingBag,
  delivered: House,
  notDelivered: X,
  paid: ReceiptText,
  cancelled: X,
}

const NOTES = {
  awaitingPayment: PILL_WORDS.awaitingPaymentNote,
  sent: PILL_WORDS.sentNote,
  confirmed: PILL_WORDS.confirmedNote,
  preparing: PILL_WORDS.preparingNote,
  packed: PILL_WORDS.packedNote,
  onTheWay: PILL_WORDS.onTheWayNote,
  ready: PILL_WORDS.readyNote,
  delivered: PILL_WORDS.deliveredNote,
  notDelivered: PILL_WORDS.notDeliveredNote,
  paid: PILL_WORDS.paidNote,
  cancelled: PILL_WORDS.cancelledNote,
} as const

/** How long the island stays open to say that the order has moved on, ms */
const ANNOUNCE_MS = 4200

/** The stages worth interrupting for (turned down, or a delivery at the door); the others only change the dock quietly */
const LOUD: PillStage[] = ['cancelled', 'onTheWay', 'ready', 'delivered', 'notDelivered']

/** A stage in the island's colours: waiting on the business, done, or turned down */
const TYPES: Record<PillStage, IslandFace['type']> = {
  awaitingPayment: 'loading',
  sent: 'loading',
  confirmed: 'success',
  preparing: 'loading',
  packed: 'loading',
  onTheWay: 'loading',
  ready: 'success',
  delivered: 'success',
  notDelivered: 'error',
  paid: 'success',
  cancelled: 'error',
}

/** How far back an order still under way is picked up again when the app opens with nothing followed */
const RESUME_WITHIN_MS = 2 * 60 * 60_000
/** The stages an order is still under way in: the business has it, or it is being made or brought */
const UNDERWAY: PillStage[] = ['sent', 'awaitingPayment', 'preparing', 'packed', 'onTheWay']

/** When the newest order still under way was placed (what following it starts from); null for none */
function resumable(orders: readonly OrderSummary[], kitchen: boolean): number | null {
  const newest = [...orders]
    .filter((o) => UNDERWAY.includes(stageOf(o, kitchen)) || stageOf(o, kitchen) === 'ready')
    .map((o) => Date.parse(o.date ?? ''))
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => b - a)[0]
  return newest ?? null
}

/**
 * The order just placed, followed: which order it is and where it has got
 * to (Sent, Confirmed), for the dock to show quietly beside the bill
 * (useLiveOrder, components/ninja/dock-bill.tsx). When it is turned down,
 * the island (lib/island.ts) says so out loud for a moment, opened with the
 * items and the way to the bill. It is let go a little
 * after the order is done with. Draws nothing itself; mounted once, in the
 * root layout.
 */
export function OrderPill() {
  const placedAt = useOrderPill((s) => s.placedAt)
  const dismissed = useOrderPill((s) => s.dismissed)
  const setShown = useOrderPill((s) => s.setShown)
  const language = useLanguage((s) => s.language)
  const standard = useArabicStyle((s) => s.standard)
  const businessName = useBrandName()
  const price = usePrice()
  const navigate = useNavigate()
  // With a kitchen screen, an order collected from the counter is followed until it is ready
  const kitchen = useFeatures().kds
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [now, setNow] = useState(() => Date.now())

  // Opened again with nothing followed (the app was closed, or the phone dropped the tab while the order was
  // made), a signed-in customer's order still under way is picked up again, so the dock goes on to say the
  // rider has set off rather than nothing at all. Asked once as the app opens
  const auth = useAuth()
  const resume = placedAt == null && !dismissed && auth.isAuthenticated
  const recentQuery = useQuery({
    ...getOrdersByUserOptions({
      query: { pageIndex: 0, pageSize: 5, fromDate: new Date(now - RESUME_WITHIN_MS).toISOString() },
    }),
    enabled: resume,
    staleTime: Infinity,
  })
  const underway = resume ? resumable(recentQuery.data?.items ?? [], kitchen) : null
  const follow = useOrderPill((s) => s.follow)
  useEffect(() => {
    if (underway != null) follow(underway)
  }, [underway, follow])

  const following = placedAt != null && !dismissed
  const ordersQuery = useQuery({
    ...getOrdersByUserOptions({
      query: {
        pageIndex: 0,
        pageSize: 10,
        fromDate: new Date((placedAt ?? 0) - CLOCK_SLACK_MS).toISOString(),
      },
    }),
    enabled: following,
    // The hub's OrderStatusChanged refetches this at once; the poll only
    // covers a socket that silently died
    refetchInterval: following ? 8_000 : false,
  })
  const order = following ? pickOrder(ordersQuery.data?.items ?? [], placedAt) : null
  const stage: PillStage = order ? stageOf(order, kitchen) : 'sent'
  const orderNumber = order?.orderNumber != null ? Number(order.orderNumber) : null

  // When each stage was first seen (the fetch that brought it), which is what its linger counts from
  const [since, setSince] = useState<{ stage: PillStage; at: number }>({ stage, at: placedAt ?? 0 })
  if (since.stage !== stage) setSince({ stage, at: ordersQuery.dataUpdatedAt || (placedAt ?? 0) })

  const visibility = {
    placedAt: placedAt ?? 0,
    order,
    stageSince: since.at,
    dismissed: dismissed || placedAt == null,
    now,
    kitchen,
  }
  const visible = following && pillVisible(visibility) && !pathname.startsWith('/pay')

  // Wake once, when the answer could next change: no ticking while idle
  const wakeAt = following ? nextCheck(visibility) : null
  useEffect(() => {
    if (wakeAt == null) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, wakeAt - Date.now()) + 50)
    return () => clearTimeout(timer)
  }, [wakeAt])

  // An end stage that has had its moment is done with for good: the stage's clock lives only in
  // memory, so a reload would otherwise start it over and say Confirmed again for an old order
  const settledOut = following && order != null && LINGER_MS[stage] != null && !pillVisible(visibility)
  useEffect(() => {
    if (settledOut) useOrderPill.getState().dismiss()
  }, [settledOut])

  // The island says it: the hub need not say it as well
  useEffect(() => {
    setShown(visible ? orderNumber : null, visible)
  }, [visible, orderNumber, setShown])

  // A delivery being made or on its way: the server says about how long is left and who is
  // bringing it. Keyed as an order, so the hub's OrderStatusChanged reads it again at once
  const onItsWay =
    visible &&
    order?.delivery != null &&
    orderNumber != null &&
    (stage === 'preparing' || stage === 'packed' || stage === 'onTheWay')
  const liveQuery = useQuery({
    queryKey: partOf(getOrderQueryKey({ path: { orderId: orderNumber ?? 0 } }), 'deliveryLive'),
    queryFn: () => getDeliveryLive(orderNumber!),
    enabled: onItsWay,
    // On the way it moves, as the rider app reports where it is: read it more often then
    refetchInterval: onItsWay ? (stage === 'onTheWay' ? 15_000 : 30_000) : false,
  })
  const live = onItsWay ? liveQuery.data : null
  const minutes = live?.etaMinutes != null && live.etaMinutes > 0 ? live.etaMinutes : null
  const riderName = live?.riderName ?? (onItsWay ? order?.delivery?.riderName : null) ?? null
  const riderPhone = stage === 'onTheWay' ? (live?.riderPhone ?? null) : null
  const progress = stage === 'onTheWay' && live?.progress != null ? Math.min(1, Math.max(0, live.progress / 100)) : null
  const nearby = stage === 'onTheWay' && live?.nearby === true

  // The dock shows the order while it is followed (components/ninja/dock-bill.tsx)
  useEffect(() => {
    if (visible) useLiveOrder.setState({ stage, orderNumber, minutes, riderName, riderPhone, progress, nearby })
    else clearLiveOrder()
  }, [visible, stage, orderNumber, minutes, riderName, riderPhone, progress, nearby])
  useEffect(() => clearLiveOrder, [])

  // What is worth interrupting for (turned down) the island says out loud, opened with the order's
  // items; the rest of the way the dock's quiet change is enough
  const say = (w: Parameters<typeof words>[0]) => words(w, language, standard, businessName)
  const items = order?.items ?? []
  const total = order?.total
  const note = noteFor(stage, order, NOTES)
  const noteText = say(note.words).replaceAll('{rider}', note.rider ?? '')
  const told = useRef<PillStage | null>(null)
  useEffect(() => {
    if (!visible) {
      told.current = null
      return
    }
    const moved = told.current != null && told.current !== stage
    told.current = stage
    if (!moved || !LOUD.includes(stage)) return
    const Icon = ICONS[stage]
    island.flash(
      {
        type: TYPES[stage],
        title: orderNumber != null ? `${say(STAGE_LABEL[stage])} · #${orderNumber}` : say(STAGE_LABEL[stage]),
        icon: <Icon className='size-4' />,
        description: (
          <OrderDetails
            note={noteText}
            items={items}
            total={total != null && Number(total) > 0 ? price(total) : null}
          />
        ),
        button: { title: say(PILL_WORDS.seeBills), onClick: () => void navigate({ to: '/bills' }) },
      },
      ANNOUNCE_MS
    )
    try {
      navigator.vibrate?.(40)
    } catch {
      // Not every browser lets a page buzz the phone
    }
    // Said once, when the stage moves on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, stage])

  return null
}

/** The island opened: where the order is, what is in it, and what it comes to */
function OrderDetails({
  note,
  items,
  total,
}: {
  note: string
  items: NonNullable<OrderSummary['items']>
  total: string | null
}) {
  const localized = useLocalized()
  return (
    <span className='flex flex-col gap-2 text-start'>
      <span className='opacity-80'>{note}</span>
      {items.length > 0 && (
        <span className='flex flex-col gap-0.5'>
          {items.slice(0, 4).map((line, i) => (
            <span key={i} className='flex gap-2'>
              <span className='w-6 shrink-0 tabular-nums opacity-60'>{Number(line.units ?? 1)}×</span>
              <span className='min-w-0 truncate'>{localized(line.productName)}</span>
            </span>
          ))}
          {items.length > 4 && <span className='ps-8 opacity-60'>+{items.length - 4}</span>}
        </span>
      )}
      {total && <span className='font-semibold tabular-nums'>{total}</span>}
    </span>
  )
}
