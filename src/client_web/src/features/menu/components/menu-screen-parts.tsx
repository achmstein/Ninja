import { useCallback, type ComponentProps } from 'react'
import { AnimatePresence } from 'motion/react'
import { useStore } from 'zustand'
import type { CatalogItemDto } from '@ninja/api/catalog'
import { useCart } from '@/features/order/public'
import { LiquidTabs } from './category-tabs'
import { FlightLayer } from './flights'
import { MenuGrid } from './list/menu-grid'
import { type MenuScreenStore, type Tuning } from './menu-screen-store'
import { MAX_ON_SHEET, pairedFor } from './paired-items'
import { Tune, type TuneResult } from './tune'

/** The whole menu, with what it follows from the store: the category asked for, and the one in view */
export function GridStage({
  store,
  ...props
}: Omit<ComponentProps<typeof MenuGrid>, 'jump' | 'onSection'> & { store: MenuScreenStore }) {
  const jump = useStore(store, (s) => s.jump)
  const onSection = useCallback((index: number) => store.setState({ section: index }), [store])
  return <MenuGrid {...props} jump={jump} onSection={onSection} />
}

/** On the whole menu the categories are a jump bar: the pill follows the one in view, a tap scrolls to one */
export function GridTabs({
  store,
  labels,
  onZoomOut,
}: {
  store: MenuScreenStore
  labels: string[]
  onZoomOut?: () => void
}) {
  const active = useStore(store, (s) => s.section)
  return (
    <LiquidTabs
      zoomed
      labels={labels}
      active={active}
      onSelect={(index) => store.setState((s) => ({ jump: { index, n: (s.jump?.n ?? 0) + 1 } }))}
      onZoomOut={onZoomOut}
    />
  )
}

/** The item open in place, over the menu */
export function TuneLayer({
  store,
  canOrder,
  onAdd,
  menu,
  onSuggest,
}: {
  store: MenuScreenStore
  canOrder: boolean
  onAdd: (tuning: Tuning, result: TuneResult, photo: HTMLElement | null) => void
  menu: ReadonlyMap<string, CatalogItemDto>
  onSuggest: (item: CatalogItemDto, photo: HTMLElement | null) => void
}) {
  const tuning = useStore(store, (s) => s.tuning)
  const lines = useCart((s) => s.lines)
  return (
    <AnimatePresence>
      {tuning && (
        <Tune
          key={String(tuning.item.id)}
          item={tuning.item}
          canOrder={canOrder}
          from={tuning.from ?? null}
          onClose={() => store.setState({ tuning: null })}
          leaving={tuning.leaving}
          onAdd={(result, photo) => onAdd(tuning, result, photo)}
          // None on an item that was itself a suggestion: taking one never brings on the next
          suggestions={tuning.suggestion ? [] : pairedFor(tuning.item, menu, lines).slice(0, MAX_ON_SHEET)}
          onSuggest={onSuggest}
        />
      )}
    </AnimatePresence>
  )
}

/** The photos in the air; each lands its item in the order and gives the tray its nudge */
export function Flights({ store }: { store: MenuScreenStore }) {
  const flights = useStore(store, (s) => s.flights)
  const onLand = useCallback(
    (id: number) => {
      store
        .getState()
        .flights.find((x) => x.id === id)
        ?.land()
      store.setState((s) => ({ flights: s.flights.filter((x) => x.id !== id), bump: s.bump + 1 }))
    },
    [store]
  )
  return <FlightLayer flights={flights} onLand={onLand} />
}

export function Announcer({ store }: { store: MenuScreenStore }) {
  const announce = useStore(store, (s) => s.announce)
  return (
    <p aria-live='polite' className='sr-only'>
      {announce}
    </p>
  )
}
