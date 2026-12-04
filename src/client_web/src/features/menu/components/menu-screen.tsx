import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { animate, LayoutGroup, motion, MotionConfig, useMotionValue, useReducedMotion } from 'motion/react'
import { useStore } from 'zustand'
import type { CatalogItemDto, PromotionDto } from '@ninja/api/catalog'
import { useT } from '@/lib/i18n'
import { useHandler } from '@/lib/use-handler'
import { cn } from '@/lib/utils'
import { useTimeout } from '@/components/ninja/gestures/use-hint'
import { DECK_COMPACT_TOP, DECK_TOP, TABS_H } from '@/components/ninja/shell/chrome'
import { NinjaTopBar } from '@/components/ninja/shell/top-bar'
import { NearestBranchPrimer } from '@/features/places/public'
import { PromoChip, PromoPopup, useLivePromotions } from '@/features/promotions/public'
import { LiquidTabs } from './category-tabs'
import type { HomeProps } from './data/use-menu'
import { Deck, type DeckPosition } from './deck/deck'
import { buildDeck, pickUsual, positionOf } from './deck/deck-model'
import { MenuDock } from './menu-dock'
import { Announcer, Flights, GridStage, GridTabs, TuneLayer } from './menu-screen-parts'
import { createMenuScreenStore } from './menu-screen-store'
import { MenuSearch } from './menu-search'
import { MenuSkeleton } from './menu-skeleton'
import { useMenuStyle } from './menu-style'
import { menuById } from './paired-items'
import { OrderingPausedNote } from './paused-note'
import { FlyingPhoto } from './photo-flight'
import { useMenuAdding } from './use-menu-adding'
import { useMenuZoom } from './use-menu-zoom'

/**
 * The menu tab: ordering as one surface that never leaves the page, in the
 * style the business chose (./menu-style.ts). A list (the default) or the tiles
 * are one scrolling page under the tab's title (./list/menu-grid.tsx). On
 * the deck, items are big cards (up and down within a category, sideways
 * between them). Either way an item opens in place into its options; what is added flies into
 * the tray; and a held press sends the order through the same path the cart
 * page uses, after which the order pill at the top takes over. Pinch, or tap
 * the category again, to see the whole menu. The bar at the top goes up
 * past the first card, the dock's tabs folding with it, so a small screen
 * gives the cards its room; the tray and the app's tabs are one dock below.
 * Nothing is taught up front: each card carries its own add button, the next card and the
 * categories show there is more, and the gestures are shortcuts for whoever finds them.
 *
 * The screen itself holds only what moves between the deck and the whole
 * menu. What a tap or a scroll changes (the item open, the photos in the
 * air, the tray, the tuck, the category in view) is read by the part that
 * shows it (./menu-screen-store.ts), so none of those renders the menu.
 */
export function MenuScreen({ menu }: HomeProps) {
  const t = useT()
  const reduced = useReducedMotion()
  const [store] = useState(createMenuScreenStore)

  const columns = useMemo(() => buildDeck(menu.sections), [menu.sections])
  const usual = pickUsual(columns)
  // The deck is keyed by its columns: the usuals arrive a moment after the menu, and the deck then opens on them
  const deckKey = columns.map((c) => c.id).join('|')

  const [activeId, setActiveId] = useState<string | null>(null)
  const [moved, setMoved] = useState<DeckPosition>({ column: 0, row: 0 })
  // Until the customer moves, the deck sits on its first column (the usuals once they land)
  const [touched, setTouched] = useState(false)
  const column = touched
    ? Math.max(
        0,
        columns.findIndex((c) => c.id === activeId)
      )
    : 0
  const start = useMemo<DeckPosition>(() => (touched ? moved : { column: 0, row: 0 }), [touched, moved])
  const rows = useRef<Record<number, number>>({})
  const [pastFirst, setPastFirst] = useState(false)
  // The tabs keep the rule they have on every page: a card on (scrolling down) puts them away, a
  // card back (scrolling up) brings them back, as does the first card (the top)
  const [tabsAsked, setTabsAsked] = useState(false)

  // The business's own menu (a list, or the tiles alone) is the whole menu from the start, with no cards
  // to zoom back into; the deck opens on its cards
  const style = useMenuStyle()
  const list = style.kind === 'list' ? style.list : undefined
  const classic = style.kind !== 'deck'
  const [chosenMode, setMode] = useState<'deck' | 'grid'>('deck')
  const mode = classic ? 'grid' : chosenMode
  // The item the deck was on, which the whole menu opens scrolled to
  const [gridFocus, setGridFocus] = useState<number | null>(null)

  const { stage, leaving, zoomFlights, zoomProgress, arriving, going, beginZoom } = useMenuZoom(reduced, mode)

  // The whole menu scrolls like a page: the top bar goes up with it, and scrolling down tucks the
  // dock's tabs (the tray staying), scrolling back up brings them back. The dock follows that
  // itself (MenuDock), so a scroll never renders the screen
  const [gridScroller, setGridScroller] = useState<HTMLDivElement | null>(null)
  // The deck goes compact past its first card: the top bar goes up, the tabs fold and the cards grow
  // into both. By where the customer is rather than which way they last swiped, so going back a
  // card to compare two items keeps the room; the first card brings the chrome back
  // Held as it was while the deck is being left, so its cards do not change size under their flying photos
  const compact = (mode === 'deck' || leaving === 'deck') && pastFirst && columns.length > 0
  // Asked back on the compact deck, the tabs come up over the next card's peek rather than taking
  // the cards' room: the categories and the dock rise over the deck's bottom, the cards unmoved
  const tabsOver = compact && tabsAsked
  // The top bar goes up with the whole menu's scroll, and past the deck's first card: as far as it
  // is tall, which is the business's (its header size)
  const bar = useRef<HTMLDivElement>(null)
  const barHeight = () => bar.current?.offsetHeight ?? 64
  const barY = useMotionValue(0)
  useEffect(() => {
    if (gridScroller) {
      const follow = () => barY.set(-Math.min(gridScroller.scrollTop, barHeight()))
      follow()
      gridScroller.addEventListener('scroll', follow, { passive: true })
      return () => gridScroller.removeEventListener('scroll', follow)
    }
    const run = animate(
      barY,
      compact ? -barHeight() : 0,
      reduced ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }
    )
    return () => run.stop()
  }, [gridScroller, compact, barY, reduced])
  const target = useRef<HTMLDivElement>(null)
  const canOrder = menu.orderingEnabled
  const loading = menu.isLoading && columns.length === 0

  const { onSuggest, openItem, onQuickAdd, addFromTune } = useMenuAdding({ store, target, reduced, canOrder })
  // The promotions running at the branch: shown once on their own as the menu settles, with nothing open
  // over them, whenever one of them is new to this device; after that the gift in the top bar opens them again
  const live = useLivePromotions()
  const [promoOpen, setPromoOpen] = useState(false)
  const promoWaiting = live.promotions.length > 0 && live.unseen && !promoOpen
  const promoBlocked = useStore(store, (s) => promoWaiting && (s.tuning != null || s.expanded))
  useTimeout(promoWaiting && !loading && columns.length > 0 && !promoBlocked, 900, () => {
    setPromoOpen(true)
    live.markSeen()
  })
  const labels = columns.map((c) => c.label)
  // The whole menu shows the categories alone (each usual is a tile in its own category)
  const gridCategories = columns.filter((c) => c.kind === 'category')
  const gridLabels = gridCategories.map((c) => c.label)

  // The deck, the list and the dock are memoised and keep the same handlers from render to render
  // (each runs the latest of what is below), so a render of the screen passes them by
  const selectColumn = useHandler((index: number) => {
    setTouched(true)
    setActiveId(columns[index]?.id ?? null)
  })

  const onRowChange = useHandler((c: number, row: number) => {
    const was = rows.current[c] ?? 0
    rows.current[c] = row
    if (c !== column) return
    // Only a swipe through the cards moves the chrome: turning to another category (which opens on
    // its first card) keeps it as it was. These flip only when the card changes, so scrolling
    // between cards re-renders nothing
    if (row === was) return
    setPastFirst(row > 0)
    setTabsAsked(row < was)
  })

  const zoomOut = useHandler(() => {
    if (!beginZoom('deck')) return
    const col = columns[column]
    const row = rows.current[column] ?? 0
    setGridFocus(col?.items[row] ? Number(col.items[row].id) : null)
    store.setState({ tuning: null })
    setMode('grid')
  })

  const zoomIn = useHandler((item?: CatalogItemDto) => {
    if (!beginZoom('grid')) return
    const position = item ? positionOf(columns, item.id) : { column, row: rows.current[column] ?? 0 }
    if (position) {
      setTouched(true)
      setActiveId(columns[position.column]?.id ?? null)
      setMoved(position)
      setPastFirst(position.row > 0)
      // Back from the whole menu is a page opened afresh, which starts with its tabs
      setTabsAsked(true)
    }
    setMode('deck')
  })

  const onZoom = useHandler((direction: 'out' | 'in') => (direction === 'out' ? zoomOut() : zoomIn()))
  const zoomInFromGrid = useHandler(() => (classic ? undefined : zoomIn()))
  // Back to the cards at the category in view, or where the deck was if that is the one
  const backToCards = useHandler(() => {
    const shown = gridCategories[store.getState().section]
    zoomIn(shown && shown.id !== columns[column]?.id ? shown.items[0] : undefined)
  })

  // Every item by id, for what an item goes well with
  const byId = useMemo(() => menuById(menu.sections.flatMap((s) => s.items)), [menu.sections])

  // The promotion's button: its item opened in place, its category turned to, or booking
  const navigate = useNavigate()
  const goPromotion = useHandler((promotion: PromotionDto) => {
    if (promotion.link === 'Book') {
      void navigate({ to: '/places' })
      return
    }
    if (promotion.link === 'Item') {
      const item = byId.get(String(promotion.linkId))
      if (item) store.setState({ tuning: { item, from: null } })
      return
    }
    if (promotion.link !== 'Category') return
    const of = (cols: typeof columns) =>
      cols.findIndex(
        (c) => c.kind === 'category' && c.items.some((i) => String(i.catalogTypeId) === String(promotion.linkId))
      )
    if (mode === 'deck') {
      const index = of(columns)
      if (index >= 0) selectColumn(index)
    } else {
      const index = of(gridCategories)
      if (index >= 0) store.setState((s) => ({ jump: { index, n: (s.jump?.n ?? 0) + 1 } }))
    }
  })

  const notice = useMemo(() => (canOrder ? undefined : <OrderingPausedNote />), [canOrder])

  return (
    <MotionConfig reducedMotion='user'>
      <div className='bg-background fixed inset-x-0 top-[env(safe-area-inset-top)] bottom-0 z-10 mx-auto flex max-w-lg flex-col'>
        <div className='relative flex min-h-0 flex-1 flex-col'>
          <div
            className='deck-top min-h-0 flex-1'
            // Its room at the top eases as the bar comes and goes, except in a move to or from the whole
            // menu, where the cards must be the size their photos fly to
            style={
              {
                '--deck-top': compact ? `${DECK_COMPACT_TOP}px` : DECK_TOP,
                transition: leaving ? 'none' : undefined,
              } as CSSProperties
            }
          >
            {loading ? (
              // In the shape the menu's style will take, so it lands where its placeholder stood
              <MenuSkeleton style={style} />
            ) : columns.length === 0 ? (
              <p className='text-muted-foreground grid h-full place-items-center px-8 text-center'>
                {t('noItemsAvailable')}
              </p>
            ) : (
              <div ref={stage} className='relative h-full overflow-hidden'>
                {(mode === 'grid' || leaving === 'grid') && (
                  <motion.div
                    key='grid'
                    data-view='grid'
                    style={{ opacity: leaving === 'grid' ? going : arriving }}
                    className={cn('absolute inset-0', leaving === 'grid' && 'pointer-events-none')}
                  >
                    <GridStage
                      store={store}
                      columns={columns}
                      focusId={gridFocus}
                      onOpen={openItem}
                      onQuickAdd={onQuickAdd}
                      onZoomIn={zoomInFromGrid}
                      list={list}
                      // The business's own menu opens under the page's large title, as every tab does; the deck zoomed out has the way back in its bar
                      title={classic ? t('menu') : undefined}
                      // The classic menu's search sits on its title's line, leaving the bar to the branch and the scan
                      titleAction={classic ? <MenuSearch sections={menu.sections} onOpen={openItem} /> : undefined}
                      onScroller={setGridScroller}
                      notice={notice}
                    />
                  </motion.div>
                )}
                {(mode === 'deck' || leaving === 'deck') && (
                  <motion.div
                    key='deck'
                    data-view='deck'
                    style={{ opacity: leaving === 'deck' ? going : arriving }}
                    className={cn('absolute inset-0', leaving === 'deck' && 'pointer-events-none')}
                  >
                    <Deck
                      key={deckKey}
                      columns={columns}
                      column={column}
                      onColumnChange={selectColumn}
                      onRowChange={onRowChange}
                      start={start}
                      usualId={usual ? Number(usual.id) : null}
                      onOpen={openItem}
                      onQuickAdd={onQuickAdd}
                      onZoom={onZoom}
                    />
                  </motion.div>
                )}
                {zoomFlights.map((flight, i) => (
                  <FlyingPhoto key={i} flight={flight} progress={zoomProgress} />
                ))}
              </div>
            )}
          </div>

          {/* The bar over the cards: the business, where you are; on the whole menu, the way back */}
          {/* Why the app would like the customer's position, before the browser asks for it */}
          <NearestBranchPrimer />

          <NinjaTopBar
            ref={bar}
            className='absolute inset-x-0 top-0'
            style={{ y: barY }}
            end={
              live.promotions.length > 0 ? (
                <span className='flex items-center gap-2'>
                  <PromoChip
                    count={live.promotions.length}
                    fresh={live.unseen && !promoOpen}
                    onOpen={() => {
                      setPromoOpen(true)
                      live.markSeen()
                    }}
                  />
                  {!classic && <MenuSearch sections={menu.sections} onOpen={openItem} />}
                </span>
              ) : classic ? undefined : (
                <MenuSearch sections={menu.sections} onOpen={openItem} />
              )
            }
            start={
              mode === 'grid' && !classic ? (
                <button
                  type='button'
                  onClick={() => zoomIn()}
                  className='-ms-2 flex min-w-0 items-center gap-1.5 rounded-full py-2 ps-2 pe-3'
                >
                  <ArrowLeft className='size-5 shrink-0 rtl:rotate-180' />
                  <span className='heading text-headline truncate'>{t('ninjaWholeMenu')}</span>
                </button>
              ) : undefined
            }
          />
          {/* On the cards, over the first one as the top bar is, and gone with it past there (the whole menu has it at its top) */}
          {!canOrder && mode === 'deck' && (
            <motion.div
              className='bg-background absolute inset-x-4 z-20 rounded-[1.5rem] shadow-(--slab-shadow)'
              style={{ top: DECK_TOP }}
              initial={false}
              animate={{ opacity: compact ? 0 : 1, y: compact ? -24 : 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              inert={compact || undefined}
            >
              <OrderingPausedNote />
            </motion.div>
          )}

          {/* The categories, in the thumb's reach: on the cards they turn the deck, on the whole menu they jump to their heading */}
          {columns.length > 0 && (
            <nav
              aria-label={t('menu')}
              // A soft shadow along its top edge sets it apart from the cards or the tiles running up to it
              className='bg-background relative z-10 shrink-0 pb-1 shadow-[0_-10px_18px_-14px_rgb(0_0_0/0.35)] transition-[margin] duration-300 ease-out motion-reduce:transition-none'
              style={{ marginTop: tabsOver ? -TABS_H : 0 }}
            >
              {mode === 'deck' ? (
                <LiquidTabs labels={labels} active={column} onSelect={selectColumn} onZoomOut={zoomOut} />
              ) : (
                // A classic menu has no cards to go back to
                <GridTabs store={store} labels={gridLabels} onZoomOut={classic ? undefined : backToCards} />
              )}
            </nav>
          )}

          <TuneLayer store={store} canOrder={canOrder} onAdd={addFromTune} menu={byId} onSuggest={onSuggest} />
        </div>

        <LayoutGroup>
          <MenuDock
            store={store}
            target={target}
            canOrder={canOrder}
            scroller={gridScroller}
            deckTucked={compact && !tabsAsked}
          />
        </LayoutGroup>
      </div>

      <Flights store={store} />
      {live.promotions.length > 0 && (
        <PromoPopup
          promotions={live.promotions}
          open={promoOpen}
          onOpenChange={setPromoOpen}
          onGo={goPromotion}
          itemOf={(id) => byId.get(String(id))}
        />
      )}
      <Announcer store={store} />
    </MotionConfig>
  )
}
