import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ChevronUp, Phone, Sparkles } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useActivePlace, useActivePlaceConfirmed } from '@/stores/place-store'
import { formatClock, useSecondTick } from '@/lib/clock'
import { useDockNews } from '@/lib/dock-news'
import { useDockSheet } from '@/lib/dock-sheet'
import { useArabicStyle, useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { blurSwap, rowFlow, spring } from '@/lib/motion'
import { SERVICE_REQUEST } from '@/lib/services/notifications'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { LiveIcon } from '@/components/ninja/live-icon'
import { Odometer } from '@/components/ninja/odometer'
import { DOCK_H } from '@/components/ninja/shell/chrome'
import { hasLiveBill, OpenBills, type LiveBills } from '@/features/bills/public'
import { trayOpensAfterDrag, payOrderLink, useDockOrder, PILL_WORDS, STAGE_LABEL, words } from '@/features/order/public'
import { RoomView, TableView, placeKindOf, useServiceRequests, useActiveStay } from '@/features/places/public'
import { useDockPreview } from './dock-preview'
import { dockRowsOf, type DockRowView } from './dock-row'
import { useDockRowShown } from './use-dock-row'

/** What a dot on the row stands for: something asked for and not yet done with */
const ASKED = [
  SERVICE_REQUEST.callWaiter,
  SERVICE_REQUEST.receiptToPay,
  SERVICE_REQUEST.controllerChange,
  SERVICE_REQUEST.changeOption,
]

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
export function DockBill({ live, trayEmpty, className }: { live: LiveBills; trayEmpty: boolean; className?: string }) {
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
  const requests = useServiceRequests(
    stay
      ? {
          placeId: Number(stay.placeId),
          placeKind: Number(stay.placeKind),
          placeName: stay.placeName ?? {},
          sessionId: Number(stay.id),
        }
      : { placeId: table?.id ?? 0, placeKind: table?.kind ?? 0, placeName: table?.name ?? {} }
  )
  const asking =
    (preview.on && preview.waiter) ||
    ((table != null || stay != null) && ASKED.some((type) => requests.stateOf(type).phase !== 'idle'))
  const shown = useDockRowShown(live)
  // The room's clock ticks in the row
  const now = useSecondTick(stay?.startedAt != null)

  const first = live.open[0]?.bill ?? live.forming?.bill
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
    place,
    placeKind,
    inStay: stay != null,
    atTable: table != null,
    tableConfirmed: confirmed,
    total,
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
      default:
        setOpen(true)
    }
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {trayEmpty && (
          <motion.div
            key='bill'
            role='button'
            tabIndex={0}
            onClick={() => (row.action.key === 'payOrder' ? press(row) : setOpen(true))}
            onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && setOpen(true)}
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
            <EndButton row={row} onPress={() => press(row)} />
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

/** News in the row: a bright disc that bounces in, "Just now" over the news in up to two lines */
function NewsBody({ text }: { text: string }) {
  const t = useT()
  const reduced = useReducedMotion()
  return (
    <>
      <motion.span
        className='bg-primary text-primary-foreground grid size-11 shrink-0 place-items-center rounded-full'
        initial={reduced ? false : { scale: 0.4, rotate: -30 }}
        animate={{ scale: [0.4, 1.18, 1], rotate: [-30, 12, 0] }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <Sparkles className='size-5' />
      </motion.span>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='text-micro font-semibold opacity-70'>{t('dockNow')}</span>
        <span className='text-note line-clamp-2 leading-tight font-bold'>{text}</span>
      </span>
    </>
  )
}

const CAPTION_TONE = {
  amber: 'font-semibold text-amber-300',
  red: 'font-semibold text-red-400',
  green: 'font-semibold text-emerald-400',
}

/** The row's icon, its title and its caption with the bill after it */
function RowBody({ row, count }: { row: DockRowView; count: number }) {
  const price = usePrice()
  const caption = (
    <span className='text-caption flex min-w-0 items-center gap-1'>
      {row.caption && (
        <span className={cn('truncate', row.captionTone ? CAPTION_TONE[row.captionTone] : 'opacity-70')}>
          <bdi>{row.caption}</bdi>
        </span>
      )}
      {row.caption && row.total != null && (
        <span aria-hidden className='shrink-0 opacity-70'>
          ·
        </span>
      )}
      {row.total != null && <Odometer value={price(row.total)} className='shrink-0 opacity-70' />}
    </span>
  )

  // A room on the clock: the clock is the headline with a live dot in front, the room and the bill under it
  if (row.kind === 'room') {
    return (
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='text-name flex items-center gap-2 font-bold tabular-nums'>
          <span className='relative grid size-2.5 shrink-0 place-items-center'>
            <span className='absolute inset-0 animate-ping rounded-full bg-emerald-400/60 motion-reduce:animate-none' />
            <span className='size-2.5 rounded-full bg-emerald-400' />
          </span>
          <bdi dir='ltr'>
            <Odometer value={row.title} />
          </bdi>
        </span>
        {caption}
      </span>
    )
  }

  return (
    <>
      {/* The ring round it has its own room; the negative margin keeps the disc where it was */}
      <span className='relative -m-[5px] shrink-0'>
        <LiveIcon status={row.status} />
        {row.dot && <span className='ring-foreground absolute end-1 top-1 size-2.5 rounded-full bg-amber-400 ring-2' />}
        {count > 1 && (
          <span className='bg-background text-foreground ring-foreground text-micro absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full font-bold ring-2'>
            {count}
          </span>
        )}
      </span>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='text-name truncate font-bold' dir={row.titleLtr ? 'ltr' : undefined}>
          {row.title}
        </span>
        {(row.caption || row.total != null) && caption}
      </span>
    </>
  )
}

/**
 * The row's end: the next thing to do. It keeps its place from row to row and only its words change, the
 * new ones blurring in; filled when it does something now (pay, call), plain with a chevron when it opens
 * the row's sheet.
 */
function EndButton({ row, onPress }: { row: DockRowView; onPress: () => void }) {
  const reduced = useReducedMotion()
  const { action } = row
  return (
    <motion.button
      type='button'
      layout
      transition={spring}
      onClick={(event) => {
        event.stopPropagation()
        onPress()
      }}
      className={cn(
        'text-note relative z-10 flex h-10 shrink-0 items-center gap-1 overflow-hidden rounded-full ps-4 pe-3 font-semibold transition-colors',
        action.filled ? 'bg-background text-foreground pe-4' : 'bg-background/12'
      )}
    >
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.span key={action.key + action.label} {...blurSwap(reduced)} className='flex items-center gap-1'>
          {action.key === 'callRider' && <Phone className='size-4' />}
          {action.label}
          {!action.filled && <ChevronUp className='size-4' />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}
