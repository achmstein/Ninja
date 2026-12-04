import { useNavigate } from '@tanstack/react-router'
import {
  BellRing,
  Bike,
  Check,
  ChefHat,
  ChevronUp,
  CircleHelp,
  CreditCard,
  House,
  Phone,
  ReceiptText,
  Send,
  X,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useActivePlace, useActivePlaceConfirmed } from '@/stores/place-store'
import { formatClock, useSecondTick } from '@/lib/clock'
import { useDockSheet } from '@/lib/dock-sheet'
import { useArabicStyle, useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { blurSwap } from '@/lib/motion'
import { SERVICE_REQUEST } from '@/lib/services/notifications'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { LiveIcon, type LiveStatus } from '@/components/ninja/live-icon'
import { Odometer } from '@/components/ninja/odometer'
import { DOCK_H } from '@/components/ninja/shell/chrome'
import { hasLiveBill, OpenBills, type LiveBills } from '@/features/bills/public'
import {
  trayOpensAfterDrag,
  payOrderLink,
  useDockOrder,
  PILL_WORDS,
  STAGE_LABEL,
  words,
  type PillStage,
} from '@/features/order/public'
import {
  RoomView,
  TableView,
  PlaceIcon,
  placeKindOf,
  useServiceRequests,
  useActiveStay,
} from '@/features/places/public'
import { useDockPreview } from './dock-preview'
import { useDockRowShown } from './use-dock-row'

/** What a dot on the row stands for: something asked for and not yet done with */
const ASKED = [
  SERVICE_REQUEST.callWaiter,
  SERVICE_REQUEST.receiptToPay,
  SERVICE_REQUEST.controllerChange,
  SERVICE_REQUEST.changeOption,
]

const STAGE_ICONS: Record<PillStage, typeof Send> = {
  awaitingPayment: CreditCard,
  sent: Send,
  confirmed: Check,
  preparing: ChefHat,
  onTheWay: Bike,
  delivered: House,
  notDelivered: X,
  paid: ReceiptText,
  cancelled: X,
}

/** How each stage lives in the row's icon: its colour, what it does, how far along the order is */
const STAGE_LIFE: Record<PillStage, Omit<LiveStatus, 'key' | 'glyph'>> = {
  awaitingPayment: { tone: 'wait', act: 'breathe' },
  sent: { tone: 'quiet', act: 'fly', waiting: true },
  confirmed: { tone: 'good', act: 'draw', progress: 0.25 },
  preparing: { tone: 'news', act: 'steam', progress: 0.5 },
  onTheWay: { tone: 'news', act: 'ride', progress: 0.78 },
  delivered: { tone: 'good', act: 'pop', progress: 1 },
  notDelivered: { tone: 'bad', act: 'shake' },
  paid: { tone: 'good', act: 'pop' },
  cancelled: { tone: 'bad', act: 'shake' },
}

function StageGlyph({ stage }: { stage: PillStage }) {
  const Icon = STAGE_ICONS[stage]
  return <Icon />
}

/**
 * The bill running now and the order on its way, on the dock: the row says
 * where the order has got to (Sent, Confirmed) above what the bill
 * comes to, rolling as rounds land, each change swapping in with a short
 * blur. A tap opens the bill out of the dock as its sheet, its rounds
 * standing open, the way to pay under them. On the menu an item going into
 * the tray takes the row back, and it returns when the tray is empty again;
 * on the other tabs it sits above the tabs. At a table, or in a room with
 * the clock running, the row is that place too: its name (the top bar keeps
 * only the brand), a dot while something is asked for, and a tap opens what
 * can be asked for there (the waiter, the bill, a controller, the rate)
 * with the bills under it. A room is a table with a clock: the same row
 * with its time ticking, the same tiles, and the clock as the sheet's hero.
 * The row's end button is the next thing to do: the waiter called at a table
 * with nothing ordered yet, the rider rung while a delivery is on its way,
 * Pay once there is something to pay and nothing still coming.
 * The sheet is one for the app (lib/dock-sheet.ts): the Book tab's "you're
 * in" card opens it too. Nothing at all while there is no bill, no order and no
 * place.
 */
export function DockBill({ live, trayEmpty, className }: { live: LiveBills; trayEmpty: boolean; className?: string }) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const language = useLanguage((s) => s.language)
  const standard = useArabicStyle((s) => s.standard)
  const swap = blurSwap(useReducedMotion())
  const open = useDockSheet((s) => s.open)
  const setOpen = useDockSheet((s) => s.setOpen)
  // In a development preview a small panel can stand in for an order (lib/dock-preview), so each of the row's
  // states is looked at without placing one
  const preview = useDockPreview()
  const previewed = preview.on && preview.stage != null
  const { stage, orderNumber, minutes, riderName, riderPhone, progress, nearby } = useDockOrder()
  const navigate = useNavigate()
  // Waiting for its payment ahead: the row is the way to pay it, not the bill
  const toPay = stage === 'awaitingPayment' && orderNumber != null
  const stay = useActiveStay()
  // A running room is where the customer is, over a table scanned before it
  const scanned = useActivePlace()
  const table = stay ? null : scanned
  const confirmed = useActivePlaceConfirmed()
  // A dot on the table while the waiter or the bill is asked for, so the answer is one tap away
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
  // The room's clock ticks in the row, so the tab it lived on can go back to booking
  const now = useSecondTick(stay?.startedAt != null)
  if (!shown) return null

  const first = live.open[0]?.bill ?? live.forming?.bill
  const billed =
    live.open.reduce((sum, { bill }) => sum + Number(bill.total ?? 0), 0) + Number(live.forming?.bill.total ?? 0)
  // The previewed order comes to something, as a real one would
  const total = billed > 0 ? billed : previewed ? 310 : 0
  const place =
    (stay ? localized(stay.placeName) : table ? localized(table.name) : localized(first?.locationName)) ||
    t('atTheCounter')
  // The order on its way says where it is in the row's top line; otherwise the line is where the customer is
  // With nothing on the bill yet the place is the row's one line
  const clock = stay?.startedAt ? formatClock((now - new Date(stay.startedAt).getTime()) / 1000) : null
  // About how long is left: the server says it for a delivery (lib/live-order), and nothing is said where it does not
  const headline = stage
    ? `${words(STAGE_LABEL[stage], language, standard)}${minutes ? ` · ${t('dockAboutMinutes', { n: minutes })}` : ''}`
    : ''
  // A waiter or the bill asked for is said in words, not only by the dot
  const line =
    asking && !stage
      ? t('dockWaiterComing')
      : stage
        ? `${words(STAGE_LABEL[stage], language, standard)}${orderNumber != null ? ` · #${orderNumber}` : ''}`
        : total > 0 || clock
          ? place
          : null
  const placeKind = stay
    ? Number(stay.placeKind)
    : table
      ? table.kind
      : first?.placeId != null
        ? placeKindOf(first.placeKind)
        : null
  // The end button is the next thing to do. Pay, once there is something to pay and nothing
  // still on its way (the sheet it opens has the way to pay under the bill)
  const payNext = !toPay && total > 0 && (stage == null || stage === 'delivered')
  // A delivery on its way: its rider is the quiet line, and ringing them the end button
  const rider = stage === 'onTheWay' ? riderName : null
  const callRider = stage === 'onTheWay' && riderPhone ? riderPhone : null
  // At a table that is theirs, with nothing ordered and nothing asked for, the waiter is the next thing to want
  const callWaiter = table != null && confirmed && !stay && !stage && total === 0 && !asking
  const label = toPay
    ? words(PILL_WORDS.payNow, language, standard)
    : callRider
      ? t('dockCallRider')
      : callWaiter
        ? t('dockCallWaiter')
        : payNext
          ? t('dockPay')
          : t(stay ? 'ninjaRoomOpen' : table ? 'ninjaTableOpen' : 'ninjaBillOpen')
  // The end button's own press, where it does something other than open the row's sheet
  const endPress = callRider
    ? () => {
        window.location.href = `tel:${callRider}`
      }
    : callWaiter
      ? () => void requests.send(SERVICE_REQUEST.callWaiter)
      : null

  // The row's icon as a live status: what it means, how it acts, how far along the order is
  const liveStatus: LiveStatus = stage
    ? {
        // The rider coming near the door is news of its own: the icon greets it as a new status
        key: nearby ? `${stage}-near` : stage,
        glyph: <StageGlyph stage={stage} />,
        ...STAGE_LIFE[stage],
        // On the way, the ring follows the rider: the last stretch of the journey, as far as they have come
        ...(stage === 'onTheWay' && progress != null ? { progress: 0.55 + 0.45 * progress } : {}),
      }
    : asking
      ? { key: 'asking', glyph: <BellRing />, tone: 'wait', act: 'ring' }
      : {
          key: table && !confirmed ? 'unconfirmed' : `place-${placeKind ?? 'bill'}`,
          glyph:
            table && !confirmed ? (
              // A table from an earlier session shows as a question until answered
              <CircleHelp />
            ) : placeKind != null ? (
              <PlaceIcon kind={placeKind} />
            ) : (
              <ReceiptText />
            ),
          tone: 'quiet',
          act: 'none',
        }

  return (
    <>
      <AnimatePresence initial={false}>
        {trayEmpty && (
          <motion.button
            key='bill'
            type='button'
            onClick={() => (toPay ? void navigate(payOrderLink(orderNumber)) : setOpen(true))}
            // Pulled up by its handle, as the tray's row is, it opens too: it had only the tap, so a pull on
            // the handle it draws did nothing while an order was waiting
            onPanEnd={(_, info) => trayOpensAfterDrag(false, info.offset.y, info.velocity.y) && setOpen(true)}
            aria-label={label}
            {...swap}
            // Over the tray's own row, in the dock's colour, so the empty tray does not show under it
            className={cn(
              'slab absolute inset-x-0 top-0 z-10 flex touch-none items-center gap-3 rounded-t-[1.75rem] ps-6 pe-3 text-start',
              className
            )}
            style={{ height: DOCK_H }}
          >
            {/* The dock's grab handle, as on the tray's row: every row of the dock has it */}
            <span
              aria-hidden
              className='bg-background/30 absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full'
            />
            {/* The order's stage when one is on its way, alive (components/ninja/live-icon.tsx), else the place.
                The ring round it has its own room; the negative margin keeps the disc where it was */}
            <span className='relative -m-[5px] shrink-0'>
              <LiveIcon status={liveStatus} />
              {/* One dot at a time: amber while the waiter or the bill is asked for (the more urgent), else
                  green and live while the room's clock runs */}
              {asking && stage ? (
                <span className='ring-foreground absolute end-1 top-1 size-2.5 rounded-full bg-amber-400 ring-2' />
              ) : (
                stay &&
                !stage &&
                !asking && (
                  <span className='absolute end-1 top-1 grid size-2.5 place-items-center'>
                    <span className='absolute inset-0 animate-ping rounded-full bg-emerald-400/60 motion-reduce:animate-none' />
                    <span className='ring-foreground size-2.5 rounded-full bg-emerald-400 ring-2' />
                  </span>
                )
              )}
            </span>
            {/* An order on its way: where it has got to is the row's headline, the place and the bill quiet under it */}
            {stage ? (
              <span className='flex min-w-0 flex-1 flex-col'>
                <AnimatePresence mode='popLayout' initial={false}>
                  <motion.span key={headline} {...swap} className='text-name truncate font-bold'>
                    {headline}
                  </motion.span>
                </AnimatePresence>
                <span className='text-caption flex min-w-0 items-center gap-1'>
                  {asking ? (
                    <span className='truncate font-semibold text-amber-300'>{t('dockWaiterComing')}</span>
                  ) : (
                    <span className='truncate opacity-70'>{rider ? <bdi>{rider}</bdi> : place}</span>
                  )}
                  {total > 0 && (
                    <>
                      <span aria-hidden className='shrink-0 opacity-70'>
                        ·
                      </span>
                      <Odometer value={price(total)} className='shrink-0 opacity-70' />
                    </>
                  )}
                </span>
              </span>
            ) : (
              <span className='flex min-w-0 flex-1 flex-col'>
                <span className='text-caption flex min-w-0 items-center gap-1'>
                  <AnimatePresence mode='popLayout' initial={false}>
                    {line && (
                      <motion.span key={line} {...swap} className='truncate opacity-70'>
                        {line}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {/* With a bill to show, the room's time rides along the top line */}
                  {/* The dot stands on its own so it sits between the name and the time in either direction;
                      inside the time's ltr span it ended up after the time in Arabic */}
                  {clock && total > 0 && !stage && (
                    <>
                      <span aria-hidden className='shrink-0 opacity-70'>
                        ·
                      </span>
                      <span dir='ltr' className='shrink-0 opacity-70'>
                        <Odometer value={clock} />
                      </span>
                    </>
                  )}
                </span>
                {total > 0 ? (
                  <Odometer value={price(total)} className='text-name font-bold' />
                ) : clock ? (
                  <span dir='ltr' className='text-name self-start font-bold'>
                    <Odometer value={clock} />
                  </span>
                ) : (
                  <span className='text-name truncate font-bold'>{place}</span>
                )}
              </span>
            )}
            <span
              // Its own press where it has one (the rider rung, the waiter called): the row under it still opens the sheet
              role={endPress ? 'link' : undefined}
              onClick={
                endPress
                  ? (event) => {
                      event.stopPropagation()
                      endPress()
                    }
                  : undefined
              }
              className={cn(
                'text-note flex h-10 shrink-0 items-center gap-1 rounded-full ps-4 pe-3 font-semibold',
                toPay || payNext || endPress ? 'bg-background text-foreground pe-4' : 'bg-background/12',
                callRider && 'ps-3'
              )}
            >
              {callRider && <Phone className='size-4' />}
              {label}
              {!toPay && !payNext && !endPress && <ChevronUp className='size-4' />}
            </span>
          </motion.button>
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
