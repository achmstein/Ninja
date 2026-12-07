import type { StoredPlace } from '@/stores/place-store'
import type { DeliveryState, OrderDestination } from '@/features/delivery/public'
import type { PayAhead } from '@/features/pay/public'
import { cartCount, cartTotal, lineKey, type CartLine } from '../../cart'
import type { CheckoutBlock } from '../../order-payload'

/** What the docked tray shows: the latest lines' photos, how many more there are, and the running count and total. */
export type TraySummary = {
  thumbs: Array<{ key: string; pictureUrl?: string; name: string; nameAr?: string; quantity: number }>
  /** Lines not shown as a thumbnail */
  more: number
  count: number
  total: number
}

/** Two photos fit beside the total and the hold button on the narrowest phone; the rest are a count */
const TRAY_THUMBS = 2

export function traySummary(lines: CartLine[], max = TRAY_THUMBS): TraySummary {
  // The newest first, so the item that just flew in sits at the front
  const newest = [...lines].reverse()
  return {
    thumbs: newest.slice(0, max).map((l) => ({
      key: lineKey(l),
      pictureUrl: l.pictureUrl,
      name: l.nameEn || l.nameAr,
      nameAr: l.nameAr,
      quantity: l.quantity,
    })),
    more: Math.max(0, newest.length - max),
    count: cartCount(lines),
    total: cartTotal(lines),
  }
}

/** A line swiped sideways this far (a share of its width), or flicked fast enough, is removed; otherwise it springs back. */
const SWIPE_REMOVE_SHARE = 0.4
const SWIPE_REMOVE_VELOCITY = 600

export function swipeRemoves(offset: number, width: number, velocity: number): boolean {
  if (width <= 0) return false
  return Math.abs(offset) >= width * SWIPE_REMOVE_SHARE || Math.abs(velocity) >= SWIPE_REMOVE_VELOCITY
}

/** The tray opens when dragged up far enough or flicked up, and closes the same way down. */
const TRAY_DRAG_DISTANCE = 60
const TRAY_DRAG_VELOCITY = 400

export function trayOpensAfterDrag(expanded: boolean, offsetY: number, velocityY: number): boolean {
  if (!expanded) return offsetY <= -TRAY_DRAG_DISTANCE || velocityY <= -TRAY_DRAG_VELOCITY
  return !(offsetY >= TRAY_DRAG_DISTANCE || velocityY >= TRAY_DRAG_VELOCITY)
}

/**
 * The flight of a photo into the tray: where it starts and lands, as a
 * translate and a scale from the start box, so only transform moves.
 */
export type Box = { x: number; y: number; width: number; height: number }

export function flightPath(from: Box, to: Box): { dx: number; dy: number; scale: number } {
  const scale = from.width > 0 ? to.width / from.width : 1
  return {
    dx: to.x + to.width / 2 - (from.x + from.width / 2),
    dy: to.y + to.height / 2 - (from.y + from.height / 2),
    scale,
  }
}

export { DOCK_H } from '../../../../components/ninja/shell/chrome'

/** The tray's spring: the sheet, the photos and the total move on it */
export const SPRING = { type: 'spring', stiffness: 420, damping: 40 } as const

/** How long a removed line takes to fold shut, ms */
export const FOLD_MS = 240

/** What the tray needs to send the order, and how it may go */
export type TrayOrder = {
  submit: () => Promise<boolean>
  isPending: boolean
  block: CheckoutBlock
  isGuest: boolean
  /** A guest where there are tables: the table's code is another way to order, beside signing in */
  canScan: boolean
  destination: OrderDestination
  tableUnconfirmed: boolean
  activePlace: StoredPlace | null
  /** Brought by the branch's rider: offered where it delivers and the order is not for a place */
  delivery: DeliveryState
  /** Paid ahead online: offered for a door or the counter where the business takes it */
  payAhead: PayAhead
}

/** The order needs an account before it can go: this business's orders do, or its deliveries */
export function needsSignIn(order: TrayOrder) {
  return order.block === 'account' || (order.delivery.active && order.isGuest)
}

/** The turn of a page: the two pages and the sheet's height move on this one curve, in step */
export const TURN = { duration: 0.3, ease: [0.32, 0.72, 0, 1] } as const
