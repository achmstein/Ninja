import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useActivePlace, useActivePlaceConfirmed } from '@/stores/place-store'
import { formatClock, useSecondTick } from '@/lib/clock'
import { useDockNews } from '@/lib/dock-news'
import { useDockSheet } from '@/lib/dock-sheet'
import { useArabicStyle, useLanguage, useLocalized, useT } from '@/lib/i18n'
import { blurSwap, rowFlow } from '@/lib/motion'
import { SERVICE_REQUEST } from '@/lib/services/notifications'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { DOCK_H } from '@/components/ninja/shell/chrome'
import { hasLiveBill, OpenBills, type LiveBills } from '@/features/bills/public'
import { useOrderPoints } from '@/features/loyalty/public'
import { trayOpensAfterDrag, payOrderLink, useDockOrder, PILL_WORDS, STAGE_LABEL, words } from '@/features/order/public'
import { PaySheet, useDockPay } from '@/features/pay/public'
import {
  RoomView,
  TableView,
  placeKindOf,
  stayTakesControllerRequests,
  useMyHold,
  useOrderArrival,
  useServiceRequests,
  useActiveStay,
} from '@/features/places/public'
import { useDockPreview } from './dock-preview'
import { DockRequests } from './dock-requests'
import { dockRowsOf, type DockRowView } from './dock-row'
import { EndButton, NewsBody, RowBody } from './dock-row-parts'
import { useDockRowShown } from './use-dock-row'

/** What a dot on the row stands for: something asked for and not yet done with */
const ASKED = [
  SERVICE_REQUEST.callWaiter,
  SERVICE_REQUEST.receiptToPay,
  SERVICE_REQUEST.controllerChange,
  SERVICE_REQUEST.changeOption,
]

/** Under this many seconds left, a hold says it is about to end */
const HOLD_ENDING_S = 120

/** Two things at once take turns on the row, each this long */
const TURN_MS = 4000

/**
 * The bill running now and the order on its way, on the dock: one row (features/shell/dock-row.tsx says
 * what it holds) whose icon lives the order's stage, a bold title over a quiet caption with the bill
 * rolling after it, and the next thing to do at its end. A new row rises in out of a blur as the old one
 * leaves; the end button keeps its place and changes its words. Two things at once (an order on its way
 * while at a table) take turns, a 2 on the icon. A tap opens the bill, the table or the room out of the
 * dock as its sheet. On the menu an item going into the tray takes the row back, and it returns when the
 * tray is empty again; on the other tabs it sits above the tabs. The sheet is one for the app
 * (lib/dock-sheet.ts): the Book tab's "you're in" card opens it too. Nothing at all while there is no
 * bill, no order and no place.
 */
export function DockBill({
  live,
  trayEmpty,
  paused = false,
  className,
}: {
  live: LiveBills
  trayEmpty: boolean
  /** On the menu: the business is not taking orders here for now */
  paused?: boolean
  className?: string
}) {
  const t = useT()
  const localized = useLocalized()
  const language = useLanguage((s) => s.language)
  const standard = useArabicStyle((s) => s.standard)
  const reduced = useReducedMotion()
  const open = useDockSheet((s) => s.open)
  const setOpen = useDockSheet((s) => s.setOpen)
  // In a development preview a small panel can stand in for an order (lib/dock-preview), so each of the row's
  // states is looked at without placing one
  const preview = useDockPreview()
  const previewed = preview.on && preview.stage != null
  const order = useDockOrder()
  const navigate = useNavigate()
  const stay = useActiveStay()
  // A running room is where the customer is, over a table scanned before it
  const scanned = useActivePlace()
  const table = stay ? null : scanned
  const confirmed = useActivePlaceConfirmed()
  // A place held for them, while they are at no other
  const heldPlace = useMyHold()
  const hold = stay || table ? null : heldPlace
  // The preview's held place, when the panel holds one
  const previewHold = preview.on && preview.holdUntil != null && !stay && !table && !hold
  const requests = useServiceRequests(
    stay
      ? {
          placeId: Number(stay.placeId),
          placeKind: Number(stay.placeKind),
          placeName: stay.placeName ?? {},
          sessionId: Number(stay.id),
        }
      : hold
        ? { placeId: Number(hold.placeId), placeKind: Number(hold.placeKind ?? 0), placeName: hold.placeName ?? {} }
        : { placeId: table?.id ?? 0, placeKind: table?.kind ?? 0, placeName: table?.name ?? {} }
  )
  const asking =
    (preview.on && preview.waiter) ||
    ((table != null || stay != null) && ASKED.some((type) => requests.stateOf(type).phase !== 'idle'))
  // Ready at the counter: "I'm here" tells the counter
  const arrival = useOrderArrival(order.stage === 'ready' ? (order.orderNumber ?? null) : null)
  // Paid: the points the order earned, said as news once and kept on the row
  const earned = useOrderPoints(order.stage === 'paid' ? (order.orderNumber ?? null) : null)
  useEarnedNews(order.orderNumber ?? null, earned?.points ?? null)
  const shown = useDockRowShown(live) || hold != null || previewHold || paused
  // The room's clock ticks in the row, and so does the time left on a hold
  const now = useSecondTick(stay?.startedAt != null || hold?.expiresAt != null || previewHold)
  const holdUntil = hold?.expiresAt ? new Date(hold.expiresAt).getTime() : previewHold ? preview.holdUntil : null
  const holdLeft = holdUntil != null ? Math.max(0, (holdUntil - now) / 1000) : null
  const holdArrived = requests.stateOf(SERVICE_REQUEST.arrived).phase

  const first = live.open[0]?.bill ?? live.forming?.bill
  // The bill that could be paid from the phone: the first open one the rider does not collect at the door.
  // Whether it can be now is the server's word (the business takes payments online, the clock has
  // stopped, something is left on it), and so is someone else paying their share of it
  const toPay = live.open.find((entry) => !entry.door)?.bill
  const payTicket = toPay?.id != null ? Number(toPay.id) : null
  const payingNow = useDockPay(payTicket)
  const paying = useDockSheet((s) => s.payTicket)
  const pay = useDockSheet((s) => s.pay)
  const billed =
    live.open.reduce((sum, { bill }) => sum + Number(bill.total ?? 0), 0) + Number(live.forming?.bill.total ?? 0)
  // The previewed order comes to something, as a real one would
  const total = billed > 0 ? billed : previewed ? 310 : 0
  const place = stay ? localized(stay.placeName) : table ? localized(table.name) : localized(first?.locationName)
  const placeKind = stay
    ? Number(stay.placeKind)
    : table
      ? table.kind
      : first?.placeId != null
        ? placeKindOf(first.placeKind)
        : null
  const rows = dockRowsOf({
    stage: order.stage,
    stageLabel: order.stage ? words(STAGE_LABEL[order.stage], language, standard) : null,
    payNowLabel: words(PILL_WORDS.payNow, language, standard),
    orderNumber: order.orderNumber ?? null,
    minutes: order.minutes ?? null,
    riderName: order.riderName ?? null,
    riderPhone: order.riderPhone ?? null,
    progress: order.progress ?? null,
    nearby: !!order.nearby,
    asking,
    arrival: arrival.state.phase === 'onTheWay' ? 'coming' : arrival.state.phase === 'idle' ? 'idle' : 'sent',
    hold:
      hold || previewHold
        ? {
            place: hold ? localized(hold.placeName) : 'Room 3',
            placeKind: hold ? Number(hold.placeKind ?? 0) : 1,
            left: holdLeft != null ? formatClock(holdLeft) : null,
            ending: holdLeft != null && holdLeft < HOLD_ENDING_S,
          }
        : null,
    earned: earned ?? (preview.on && preview.points ? { points: 25, balance: 340 } : null),
    payingNow: payingNow.paying ? { name: payingNow.name } : preview.on && preview.paying ? { name: 'Omar' } : null,
    holdArrival: holdArrived === 'onTheWay' ? 'coming' : holdArrived === 'idle' ? 'idle' : 'sent',
    place,
    placeKind,
    inStay: stay != null,
    atTable: table != null,
    tableConfirmed: confirmed,
    total,
    canPay: payingNow.canPay || (preview.on && preview.pay),
    paused,
    clock: stay?.startedAt ? formatClock((now - new Date(stay.startedAt).getTime()) / 1000) : null,
    t,
  })
  const turn = useTurn(rows.length)
  useRowNews(rows, order.riderName ?? null)
  // Someone picking up what was asked for at the place is news too
  const coming = ASKED.map((type) => requests.stateOf(type)).find((state) => state.phase === 'onTheWay')
  useComingNews(coming?.phase === 'onTheWay' ? { id: coming.id, by: coming.by } : null)
  const news = useDockNews((s) => s.news)
  if (!shown || rows.length === 0) return null
  const row = rows[turn % rows.length]

  // The end button's own press, where it does something other than open the row's sheet
  const press = (r: DockRowView) => {
    switch (r.action.key) {
      case 'payOrder':
        if (order.orderNumber != null) void navigate(payOrderLink(order.orderNumber))
        return
      case 'callRider':
        window.location.href = `tel:${order.riderPhone}`
        return
      case 'callWaiter':
        void requests.send(SERVICE_REQUEST.callWaiter)
        return
      case 'arrived':
        void arrival.send()
        return
      case 'arrivedPlace':
        void requests.send(SERVICE_REQUEST.arrived)
        return
      case 'hold':
        void navigate({ to: '/places' })
        return
      case 'pay':
        // Straight to paying it; with nothing to pay it with, the bill itself
        if (payTicket != null) pay(payTicket)
        else setOpen(true)
        return
      default:
        setOpen(true)
    }
  }

  // A tap on the row itself: the order to pay goes to its payment, a hold to the booking, the rest open the sheet
  const openRow = (r: DockRowView) => {
    if (r.action.key === 'payOrder') press(r)
    else if (r.key === 'paused') return
    else if (r.key.startsWith('hold')) void navigate({ to: '/places' })
    else setOpen(true)
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {trayEmpty && (
          <motion.div
            key='bill'
            role='button'
            tabIndex={0}
            onClick={() => openRow(row)}
            onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && openRow(row)}
            // Pulled up by its handle, as the tray's row is, it opens too
            onPanEnd={(_, info) => trayOpensAfterDrag(false, info.offset.y, info.velocity.y) && setOpen(true)}
            aria-label={row.title}
            {...blurSwap(reduced)}
            // Over the tray's own row, in the dock's colour, so the empty tray does not show under it
            className={cn(
              'slab absolute inset-x-0 top-0 z-10 flex cursor-pointer touch-none items-center gap-3 overflow-hidden rounded-t-[1.75rem] ps-6 pe-3 text-start',
              className
            )}
            style={{ height: DOCK_H }}
          >
            {/* The dock's grab handle, as on the tray's row: every row of the dock has it */}
            <span
              aria-hidden
              className='bg-background/30 absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full'
            />
            {/* News glows round the dock for a moment as it takes the row */}
            {news && !reduced && (
              <motion.span
                key={news.id}
                aria-hidden
                className='ring-primary pointer-events-none absolute inset-0 rounded-t-[1.75rem] shadow-[inset_0_0_18px_var(--primary)] ring-2 ring-inset'
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.2, 1, 0] }}
                transition={{ duration: 1.6, ease: 'easeInOut' }}
              />
            )}
            <AnimatePresence mode='popLayout' initial={false}>
              <motion.span
                key={news ? `news-${news.id}` : row.key}
                {...rowFlow(reduced)}
                className='flex min-w-0 flex-1 items-center gap-3'
                aria-live='polite'
              >
                {news ? <NewsBody text={news.text} /> : <RowBody row={row} count={rows.length} />}
              </motion.span>
            </AnimatePresence>
            {/* A room's end is what can be asked for there; any other row's is its next thing to do */}
            {row.kind === 'room' && stay && !news ? (
              <DockRequests requests={requests} controller={stayTakesControllerRequests(stay)} />
            ) : (
              <EndButton row={row} onPress={() => press(row)} />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={open} onOpenChange={setOpen}>
        {stay ? (
          // The room: its clock, what to ask for, its bills, the way out
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{localized(stay.placeName)}</SheetTitle>
            </SheetHeader>
            <RoomView stay={stay} live={live} onLeft={() => setOpen(false)} />
          </SheetContent>
        ) : table ? (
          // The table first (the waiter, the bill, the way out), then its bills
          <SheetContent className='gap-0 p-0'>
            <SheetTitle className='sr-only'>{localized(table.name)}</SheetTitle>
            <div className='max-h-[85svh] overflow-y-auto'>
              <TableView place={table} onClose={() => setOpen(false)} />
              {hasLiveBill(live) && (
                <div className='px-4 pb-6'>
                  <OpenBills live={live} />
                </div>
              )}
            </div>
          </SheetContent>
        ) : (
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{t('ninjaBillOpen')}</SheetTitle>
            </SheetHeader>
            <OpenBills live={live} />
          </SheetContent>
        )}
      </Sheet>

      {/* Paying the bill from the phone: from the row's Pay, or the held dock's shortcut */}
      {paying != null && (
        <PaySheet source={{ ticketId: paying }} start='any' open onOpenChange={(next) => !next && pay(null)} />
      )}
    </>
  )
}

/** Which of several rows is up: turns every few seconds while there are two, from the first again when one is left */
function useTurn(count: number) {
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (count < 2) return
    const id = window.setInterval(() => setTurn((n) => n + 1), TURN_MS)
    return () => window.clearInterval(id)
  }, [count])
  return count < 2 ? 0 : turn
}

/** What the row's arriving says as news, by the row's key; the rest arrive quietly */
function useRowNews(rows: DockRowView[], riderName: string | null) {
  const t = useT()
  const say = useDockNews((s) => s.say)
  const key = rows.length === 1 ? rows[0].key : null
  const last = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    const before = last.current
    last.current = key
    // Nothing is news on arriving at the page, nor while two things take turns
    if (before === undefined || key == null || key === before) return
    const text =
      key === 'confirmed'
        ? t('dockNewsConfirmed')
        : key === 'onTheWay-near'
          ? riderName
            ? t('dockNewsRiderNear', { name: riderName })
            : t('dockNewsNear')
          : key === 'delivered'
            ? t('dockNewsDelivered')
            : key === 'packed'
              ? t('dockNewsPacked')
              : key === 'ready'
                ? t('dockNewsReady')
                : null
    if (text) say(text)
  }, [key, riderName, say, t])
}

/** A request at the place picked up by someone: said once as it is picked up */
function useComingNews(coming: { id: number; by: string | null } | null) {
  const t = useT()
  const say = useDockNews((s) => s.say)
  const id = coming?.id ?? null
  const by = coming?.by ?? null
  const last = useRef<number | null>(null)
  useEffect(() => {
    if (id == null || id === last.current) return
    last.current = id
    say(by ? t('dockNewsComingBy', { name: by }) : t('dockNewsComing'))
  }, [id, by, say, t])
}

/** Points earned by a paid order: said once for the order, as they are known */
function useEarnedNews(orderNumber: number | null, points: number | null) {
  const t = useT()
  const say = useDockNews((s) => s.say)
  const told = useRef<number | null>(null)
  useEffect(() => {
    if (orderNumber == null || points == null || told.current === orderNumber) return
    told.current = orderNumber
    say(t('dockNewsEarned', { n: points }))
  }, [orderNumber, points, say, t])
}
