import { createElement } from 'react'
import {
  BellRing,
  Bike,
  Check,
  ChefHat,
  CirclePause,
  CircleHelp,
  CreditCard,
  House,
  PackageCheck,
  ReceiptText,
  Send,
  ShoppingBag,
  X,
} from 'lucide-react'
import { type LiveStatus } from '@/components/ninja/live-icon'
import { type PillStage } from '@/features/order/public'
import { PlaceIcon } from '@/features/places/public'

/**
 * What the dock's row says at a moment, as data: the icon's live status, a bold title and a quiet
 * caption under it (with the bill rolling after it), and the end button: the next thing to do. Worked
 * out here from what is going on (dockRowsOf), drawn by DockBill. More than one row means two things
 * at once (an order on its way while sitting at a table): the dock takes turns with them.
 */
export type DockRowView = {
  /** A new key is a new row: the row swaps with a short blur, the icon greets it */
  key: string
  /** A room on the clock draws its clock as the headline with a live dot, and no icon */
  kind: 'status' | 'room'
  status: LiveStatus
  /** An amber dot on the icon: something asked for and not answered yet */
  dot?: boolean
  title: string
  /** The title reads left to right whatever the language (a clock) */
  titleLtr?: boolean
  caption?: string | null
  captionTone?: 'amber' | 'red' | 'green'
  /** The bill so far, rolling after the caption */
  total?: number | null
  action: DockRowAction
}

type DockActionKey =
  'order' | 'payOrder' | 'pay' | 'callRider' | 'callWaiter' | 'arrived' | 'arrivedPlace' | 'hold' | 'open'

type DockRowAction = {
  key: DockActionKey
  label: string
  /** Filled: a thing to do now (pay, call); plain with a chevron: it only opens the row's sheet */
  filled: boolean
  /** Shown but not to be pressed: ordering while the business has paused it */
  disabled?: boolean
}

type Translate = (key: DockWord, values?: Record<string, string | number>) => string

/** The shell's own words the row uses (lib/i18n/shell.ts) */
type DockWord =
  | 'ninjaBillOpen'
  | 'ninjaTableOpen'
  | 'ninjaRoomOpen'
  | 'dockAboutMinutes'
  | 'dockWaiterComing'
  | 'dockPay'
  | 'dockCallRider'
  | 'dockCallWaiter'
  | 'dockTableUnconfirmed'
  | 'dockOrderHere'
  | 'dockImHere'
  | 'dockArrivedSent'
  | 'dockArrivedComing'
  | 'dockArrivedPlace'
  | 'dockHeldForYou'
  | 'dockHoldEnding'
  | 'dockSeeHold'
  | 'dockSomeonePaying'
  | 'dockEarned'
  | 'dockNamePaying'
  | 'atTheCounter'
  | 'dockPaused'
  | 'dockOrder'
  | 'orderingPausedTitle'

export type DockRowInputs = {
  stage: PillStage | null
  /** The stage in the customer's words (order-pill words(), which know the Arabic style) */
  stageLabel: string | null
  /** "Pay now" for an order waiting for its payment ahead, in the same words */
  payNowLabel: string
  orderNumber: number | null
  minutes: number | null
  riderName: string | null
  riderPhone: string | null
  /** How far the rider has come, 0 to 1 */
  progress: number | null
  nearby: boolean
  /** The waiter, the bill or a controller asked for and not yet done with */
  asking: boolean
  /** "I'm here" for an order ready at the counter, or "I've arrived" at a held place: not said, said, or picked up */
  arrival?: 'idle' | 'sent' | 'coming'
  /** A place held for the customer, not yet sat at: its name, its kind, the time left on it (m:ss) */
  hold?: { place: string; placeKind: number; left: string | null; ending: boolean } | null
  /** The points the paid order earned, and the balance now */
  earned?: { points: number; balance: number } | null
  /** Someone else on the bill paying their share online right now: their name when they gave one */
  payingNow?: { name: string | null } | null
  /** "I've arrived" at the held place: not said, said, or picked up */
  holdArrival?: 'idle' | 'sent' | 'coming'
  /** The place's name, '' when the customer is at none */
  place: string
  placeKind: number | null
  inStay: boolean
  atTable: boolean
  tableConfirmed: boolean
  /** The open bills together */
  total: number
  /**
   * The bill can be paid from the phone now: the business takes payments online and the server takes
   * one for this bill. Pay is offered only then; otherwise the row opens the bill, to be paid at the
   * till or to the rider
   */
  canPay?: boolean
  /** The business is not taking orders here for now (the menu's dock says so when nothing else is on it) */
  paused?: boolean
  /** The room's clock, m:ss or h:mm:ss, while it runs */
  clock: string | null
  t: Translate
}

const STAGE_ICONS: Record<PillStage, typeof Send> = {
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

/** How each stage lives in the row's icon: its colour, what it does, how far along the order is */
const STAGE_LIFE: Record<PillStage, Omit<LiveStatus, 'key' | 'glyph'>> = {
  awaitingPayment: { tone: 'wait', act: 'breathe' },
  sent: { tone: 'quiet', act: 'fly', waiting: true },
  confirmed: { tone: 'good', act: 'draw', progress: 0.25 },
  preparing: { tone: 'news', act: 'steam', progress: 0.5 },
  packed: { tone: 'good', act: 'pop', progress: 0.62 },
  onTheWay: { tone: 'news', act: 'ride', progress: 0.78 },
  ready: { tone: 'good', act: 'pop', progress: 1 },
  delivered: { tone: 'good', act: 'pop', progress: 1 },
  notDelivered: { tone: 'bad', act: 'shake' },
  paid: { tone: 'good', act: 'pop' },
  cancelled: { tone: 'bad', act: 'shake' },
}

const BAD: PillStage[] = ['notDelivered', 'cancelled']

/**
 * The rows for this moment, the most pressing first. An order on its way is a row of its own; the
 * place the customer is at (a table, a room on the clock, a bill at the counter) is the other. With
 * both, the order's row leaves the bill to the place's.
 */
export function dockRowsOf(input: DockRowInputs): DockRowView[] {
  const { stage } = input
  const atPlace = input.inStay || input.atTable
  const rows: DockRowView[] = []
  // Nothing going on and ordering paused: the dock says it rather than offering an order it cannot take
  if (input.paused && !stage && !atPlace && !input.hold && input.total === 0) return [pausedRow(input)]
  if (stage) rows.push(orderRow(input, atPlace))
  // Held and on the way to it: the hold is the place row, until they sit
  if (!atPlace && input.hold) rows.push(holdRow(input, input.hold))
  else if (!stage || atPlace) rows.push(placeRow(input, stage != null))
  return rows
}

function orderRow(input: DockRowInputs, besidePlace: boolean): DockRowView {
  const { t } = input
  const stage = input.stage!
  const Icon = STAGE_ICONS[stage]
  const toPay = stage === 'awaitingPayment' && input.orderNumber != null
  const callRider = stage === 'onTheWay' && input.riderPhone ? input.riderPhone : null
  // The bill rides on this row only when no place row carries it
  const total = besidePlace ? null : input.total
  const title = `${input.stageLabel ?? ''}${input.minutes ? ` · ${t('dockAboutMinutes', { n: input.minutes })}` : ''}`
  // Ready at the counter: the customer says they are here, and the counter answers
  const arrival = stage === 'ready' ? (input.arrival ?? 'idle') : null
  const caption = input.asking
    ? t('dockWaiterComing')
    : stage === 'paid' && input.earned
      ? t('dockEarned', { n: input.earned.points, total: input.earned.balance })
      : arrival === 'sent'
        ? t('dockArrivedSent')
        : arrival === 'coming'
          ? t('dockArrivedComing')
          : stage === 'onTheWay' && input.riderName
            ? input.riderName
            : input.orderNumber != null
              ? `#${input.orderNumber}`
              : input.place || t('atTheCounter')
  return {
    // The rider coming near the door is news of its own: the icon greets it as a new status
    key: input.nearby && stage === 'onTheWay' ? `${stage}-near` : stage,
    kind: 'status',
    status: {
      key: input.nearby && stage === 'onTheWay' ? `${stage}-near` : stage,
      glyph: createElement(Icon),
      ...STAGE_LIFE[stage],
      // On the way, the ring follows the rider: the last stretch of the journey, as far as they have come
      ...(stage === 'onTheWay' && input.progress != null ? { progress: 0.55 + 0.45 * input.progress } : {}),
    },
    dot: input.asking,
    title,
    caption,
    captionTone:
      input.asking || arrival === 'sent'
        ? 'amber'
        : BAD.includes(stage)
          ? 'red'
          : arrival || (stage === 'paid' && input.earned)
            ? 'green'
            : undefined,
    total: total && total > 0 ? total : null,
    action: toPay
      ? { key: 'payOrder', label: input.payNowLabel, filled: true }
      : arrival === 'idle'
        ? { key: 'arrived', label: t('dockImHere'), filled: true }
        : callRider
          ? { key: 'callRider', label: t('dockCallRider'), filled: true }
          : // An order's own row never asks to be paid: a delivery is paid at the door (or was, ahead), and a
            // bill that can be paid from the phone is the place row's, which follows this one
            {
              key: 'open',
              label: t(input.inStay ? 'ninjaRoomOpen' : input.atTable ? 'ninjaTableOpen' : 'ninjaBillOpen'),
              filled: false,
            },
  }
}

function placeRow(input: DockRowInputs, orderBeside: boolean): DockRowView {
  const { t, total } = input
  const place = input.place || t('atTheCounter')
  const unconfirmed = input.atTable && !input.inStay && !input.tableConfirmed
  // At a table that is theirs, with nothing ordered and nothing asked for, the waiter is the next thing to want
  const callWaiter =
    input.atTable && !input.inStay && input.tableConfirmed && !orderBeside && total === 0 && !input.asking
  const payNext = total > 0 && input.canPay === true
  const action: DockRowAction = callWaiter
    ? { key: 'callWaiter', label: t('dockCallWaiter'), filled: true }
    : payNext
      ? { key: 'pay', label: t('dockPay'), filled: true }
      : {
          key: 'open',
          label: t(input.inStay ? 'ninjaRoomOpen' : input.atTable ? 'ninjaTableOpen' : 'ninjaBillOpen'),
          filled: false,
        }
  // Someone else paying their share online: said in their name while their checkout is open
  const paying = input.payingNow
    ? input.payingNow.name
      ? t('dockNamePaying', { name: input.payingNow.name })
      : t('dockSomeonePaying')
    : null
  const caption = input.asking
    ? t('dockWaiterComing')
    : paying
      ? paying
      : unconfirmed
        ? t('dockTableUnconfirmed')
        : total > 0
          ? null
          : input.atTable && !input.inStay
            ? t('dockOrderHere')
            : null
  const captionTone = input.asking || paying ? 'amber' : undefined

  // A room on the clock: the clock is the headline, the room and the bill so far under it
  if (input.inStay && input.clock) {
    return {
      key: 'room',
      kind: 'room',
      status: {
        key: 'room',
        glyph: createElement(PlaceIcon, { kind: input.placeKind ?? 0 }),
        tone: 'quiet',
        act: 'none',
      },
      dot: input.asking,
      title: input.clock,
      titleLtr: true,
      caption: input.asking ? t('dockWaiterComing') : (paying ?? place),
      captionTone,
      total: total > 0 ? total : null,
      action,
    }
  }

  const status: LiveStatus = input.asking
    ? { key: 'asking', glyph: createElement(BellRing), tone: 'wait', act: 'ring' }
    : paying
      ? { key: 'paying', glyph: createElement(CreditCard), tone: 'wait', act: 'breathe', waiting: true }
      : unconfirmed
        ? // A table from an earlier session shows as a question until answered
          { key: 'unconfirmed', glyph: createElement(CircleHelp), tone: 'quiet', act: 'none', waiting: true }
        : {
            key: `place-${input.placeKind ?? 'bill'}`,
            glyph:
              input.placeKind != null
                ? createElement(PlaceIcon, { kind: input.placeKind })
                : createElement(ReceiptText),
            tone: 'quiet',
            act: 'none',
          }
  return {
    key: `place-${status.key}`,
    kind: 'status',
    status,
    title: place,
    caption,
    captionTone,
    total: total > 0 ? total : null,
    action,
  }
}

/** A place held for them: the time left on it, red near its end, and "I've arrived" once they are there */
function holdRow(input: DockRowInputs, hold: NonNullable<DockRowInputs['hold']>): DockRowView {
  const { t } = input
  const arrival = input.holdArrival ?? 'idle'
  const caption =
    arrival === 'sent'
      ? t('dockArrivedSent')
      : arrival === 'coming'
        ? t('dockArrivedComing')
        : hold.ending
          ? t('dockHoldEnding')
          : hold.left
            ? hold.place
            : t('dockHeldForYou')
  return {
    key: hold.ending ? 'hold-ending' : 'hold',
    kind: 'status',
    status: {
      key: hold.ending ? 'hold-ending' : 'hold',
      glyph: createElement(PlaceIcon, { kind: hold.placeKind }),
      tone: hold.ending ? 'bad' : 'wait',
      act: hold.ending ? 'shake' : 'breathe',
    },
    title: hold.left ?? hold.place,
    titleLtr: hold.left != null,
    caption,
    captionTone: arrival === 'sent' ? 'amber' : arrival === 'coming' ? 'green' : hold.ending ? 'red' : undefined,
    total: input.total > 0 ? input.total : null,
    action:
      arrival === 'idle'
        ? { key: 'arrivedPlace', label: t('dockArrivedPlace'), filled: true }
        : { key: 'hold', label: t('dockSeeHold'), filled: false },
  }
}

/** Ordering paused: said where the order would be, its button there but not to be pressed */
function pausedRow({ t }: DockRowInputs): DockRowView {
  return {
    key: 'paused',
    kind: 'status',
    status: { key: 'paused', glyph: createElement(CirclePause), tone: 'wait', act: 'breathe' },
    title: t('dockPaused'),
    caption: t('orderingPausedTitle'),
    action: { key: 'order', label: t('dockOrder'), filled: true, disabled: true },
  }
}
