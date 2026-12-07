import { create } from 'zustand'
import { cn } from '@/lib/utils'
import { accountPreview } from '@/features/auth/public'
import type { PillStage } from '@/features/order/public'

/**
 * The dock's proposed changes, tried in the real app: a development build
 * with `?preview-account` only (the same switch as the account by phone).
 * Its states come from a small panel in the page's corner instead of a real
 * order, so each can be looked at without placing one: an order moving
 * through its stages, with or without an unsent order in the tray, a
 * waiter asked for, a place held (ending in 2:15), someone else paying online,
 * and the points a paid order earned. (Offering the customer's usual on an idle dock was tried
 * and dropped: the owner's view is that they already know what they have.) A production build never has any of it.
 */
export const useDockPreview = create<{
  on: boolean
  /** The stage the panel put the order at; null for no order on its way */
  stage: PillStage | null
  /** The waiter was asked for */
  waiter: boolean
  /** A place held for the customer until this time; null for none */
  holdUntil: number | null
  /** Someone else on the bill paying online */
  paying: boolean
  /** The paid order earned points */
  points: boolean
  /** The bill can be paid from the phone (the business takes payments online) */
  pay: boolean
}>(() => ({
  on: accountPreview(),
  stage: null,
  waiter: false,
  holdUntil: null,
  paying: false,
  points: false,
  pay: false,
}))

/** About how many minutes are left at each stage, for the row's headline */
export const PREVIEW_MINUTES: Partial<Record<PillStage, number>> = { confirmed: 12, preparing: 8, onTheWay: 4 }

const STAGES: Array<[PillStage | null, string]> = [
  [null, 'No order'],
  ['sent', 'Sent'],
  ['confirmed', 'Confirmed'],
  ['preparing', 'Being made'],
  ['packed', 'Waiting for the rider'],
  ['onTheWay', 'On its way'],
  ['delivered', 'Delivered'],
  ['ready', 'Ready to collect'],
  ['paid', 'Paid'],
  ['cancelled', 'Cancelled'],
]

/** A held place in the preview has this long left when switched on: past the two minutes that turn it red */
const HOLD_PREVIEW_MS = 135_000

/** The panel that sets the dock's state in the preview: not part of the app's own screens */
export function DockPreviewPanel() {
  const { on, stage, waiter, holdUntil, paying, points, pay } = useDockPreview()
  if (!on) return null
  const chip = 'rounded-full px-2.5 py-1 text-[11px] font-semibold'
  return (
    <div
      dir='ltr'
      className='fixed start-2 top-2 z-[300] flex max-w-[15rem] flex-col gap-1.5 rounded-2xl bg-amber-50 p-2 text-amber-950 shadow-lg ring-1 ring-amber-300'
    >
      <span className='px-1 text-[11px] font-bold'>Preview: the order</span>
      <div className='flex flex-wrap gap-1'>
        {STAGES.map(([value, label]) => (
          <button
            key={label}
            type='button'
            onClick={() => useDockPreview.setState({ stage: value })}
            className={cn(chip, stage === value ? 'bg-amber-900 text-amber-50' : 'bg-amber-200')}
          >
            {label}
          </button>
        ))}
      </div>
      <div className='flex flex-wrap gap-1'>
        {(
          [
            ['Waiter asked for', waiter, () => useDockPreview.setState({ waiter: !waiter })],
            [
              'Place held',
              holdUntil != null,
              () => useDockPreview.setState({ holdUntil: holdUntil != null ? null : Date.now() + HOLD_PREVIEW_MS }),
            ],
            ['Omar paying', paying, () => useDockPreview.setState({ paying: !paying })],
            ['Pays online', pay, () => useDockPreview.setState({ pay: !pay })],
            ['Points earned', points, () => useDockPreview.setState({ points: !points })],
          ] as const
        ).map(([label, set, toggle]) => (
          <button
            key={label}
            type='button'
            onClick={toggle}
            className={cn(chip, set ? 'bg-amber-900 text-amber-50' : 'bg-amber-200')}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
