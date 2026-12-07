import { memo, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useStore } from 'zustand'
import { useIsCloudKitchen } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { DOCK_INSET, DOCK_SIDE } from '@/components/ninja/shell/chrome'
import { useTuck, useTuckOnScroll } from '@/components/ninja/shell/use-tuck'
import { takeOrderResume } from '@/features/auth/public'
import { useLiveBills } from '@/features/bills/public'
import { useCart, Tray, useOrderPill, useCheckoutExtras, usePlaceOrder } from '@/features/order/public'
import { DockBill, DockShortcuts, TuckedTabs, useDockRowShown } from '@/features/shell/public'
import { type MenuScreenStore } from './menu-screen-store'

/** How long a sent order's sheet says so before it shuts, ms */
const SENT_MS = 2400

/**
 * One dock: the tray over the app's tabs, a single dark slab floating off
 * the edges. It keeps the order's own state (its sheet open or not, the nudge
 * as an item lands, the note and the code going with it, the cart it sends),
 * so opening the order or a line changing renders the dock, not the menu.
 */
export const MenuDock = memo(function MenuDock({
  store,
  target,
  canOrder,
  scroller,
  deckTucked,
}: {
  store: MenuScreenStore
  target: RefObject<HTMLDivElement | null>
  canOrder: boolean
  /** The whole menu's scroller while it is on screen: its scroll tucks the dock's tabs */
  scroller: HTMLDivElement | null
  /** On the deck: the chrome has made way for the cards past the first one */
  deckTucked: boolean
}) {
  const t = useT()
  const cloudKitchen = useIsCloudKitchen()
  const trayEmpty = useCart((s) => s.lines.length === 0)
  const live = useLiveBills()
  // An empty tray with nothing to show in its place (no bill, order, table or room) takes no row until an item is on its way
  // Ordering paused says so in the tray's row
  const dockRow = useDockRowShown(live) || !canOrder
  const inFlight = useStore(store, (s) => s.flights.length > 0)
  const bare = trayEmpty && !dockRow && !inFlight
  const bump = useStore(store, (s) => s.bump)
  const expanded = useStore(store, (s) => s.expanded)
  // Back from signing in with the order open: it goes on from where it was left, not from its first page
  // (asked once, as the menu comes up)
  const [resumed] = useState(takeOrderResume)
  const setExpanded = useCallback((open: boolean) => store.setState({ expanded: open }), [store])
  useTuckOnScroll(scroller, scroller != null && !expanded)

  // The note, the code and the points, set in the tray's order and sent with it
  const extras = useCheckoutExtras()

  // Sent: the sheet says so for a moment (the order's number, who has it) before it shuts and the dock
  // takes the order from there. Shut by hand sooner, it is done with at once
  const [sent, setSent] = useState<{ orderId: number | null } | null>(null)
  const afterSent = useRef<(() => void) | null>(null)
  const order = usePlaceOrder({
    onPlaced: (finish, placed) => {
      const done = () => {
        afterSent.current = null
        setSent(null)
        setExpanded(false)
        extras.reset()
        store.setState({ announce: t('orderPlacedSuccessfully') })
        // In one render the tray empties (the hold button goes) and the pill at
        // the top grows out of it, to follow the order from here
        useOrderPill.getState().follow()
        finish()
      }
      // Paid online: straight on to paying it, with no page between
      if (placed.payOnline) return done()
      afterSent.current = done
      setSent({ orderId: placed.orderId })
      window.setTimeout(() => afterSent.current?.(), SENT_MS)
    },
  })
  useEffect(() => {
    if (!expanded) afterSent.current?.()
  }, [expanded])

  // Back from signing in out of the open order, whichever way in: the order they were sending is open again
  useEffect(() => {
    if (resumed && !trayEmpty) store.setState({ expanded: true })
    // Asked once, as the menu comes up
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <DockFrame scroller={scroller} deckTucked={deckTucked} bare={bare}>
        <Tray
          targetRef={target}
          bump={bump}
          expanded={expanded}
          onExpandedChange={setExpanded}
          canOrder={canOrder}
          // The hold sends the note, the code and the points set in the order with it
          order={{ ...order, submit: () => order.submit(extras.payload()) }}
          extras={extras}
          bare={bare}
          cloudKitchen={cloudKitchen}
          sent={sent}
        />
        {/* The bill running now, in the tray's row while the tray is empty */}
        <DockBill live={live} trayEmpty={trayEmpty} paused={!canOrder} />
      </DockFrame>

      {order.dialogs}
    </>
  )
})

/**
 * The dock's slab, the one part of the menu that follows the tuck: it reads
 * the flag itself, so a scroll that flips it restyles the slab and folds the
 * tabs while the tray inside (`children`, made by the dock) is passed by.
 */
function DockFrame({
  scroller,
  deckTucked,
  bare,
  children,
}: {
  scroller: HTMLDivElement | null
  deckTucked: boolean
  bare: boolean
  children: ReactNode
}) {
  const scrolledDown = useTuck((s) => s.tucked)
  const tucked = scroller ? scrolledDown : deckTucked
  // Nothing in the tray's row and the tabs tucked: the dock is gone, the categories left at the bottom
  const docked = !(tucked && bare)
  // The tabs tucked with the tray's row kept: the row settles onto the screen's bottom edge, full
  // width, rounded on top only, rather than floating over a strip of page
  const stuck = tucked && !bare
  return (
    <div
      className={cn(
        'slab relative z-40 shrink-0 transition-[margin,padding,border-radius,box-shadow] duration-300 ease-out motion-reduce:transition-none',
        stuck ? 'rounded-t-[1.75rem] rounded-b-none' : 'rounded-[1.75rem]',
        docked && 'shadow-(--slab-shadow)'
      )}
      style={{
        marginInline: stuck ? 0 : DOCK_SIDE,
        marginBottom: stuck
          ? 0
          : docked
            ? `max(${DOCK_INSET}px, env(safe-area-inset-bottom))`
            : 'env(safe-area-inset-bottom)',
        paddingBottom: stuck ? 'env(safe-area-inset-bottom)' : undefined,
      }}
      // A sheet grows out of it (components/ui/ninja-sheet.tsx)
      data-dock-slab
    >
      {/* Held, the dock offers a regular's shortcuts */}
      <DockShortcuts>
        {children}
        {/* Scrolling down the whole menu folds the tabs, the tray staying: the order is what is at hand */}
        <TuckedTabs tucked={tucked} className={bare ? undefined : 'border-background/10 border-t'} />
      </DockShortcuts>
    </div>
  )
}
