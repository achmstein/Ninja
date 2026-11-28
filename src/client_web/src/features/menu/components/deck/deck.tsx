import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { CatalogItemDto } from '@ninja/api/catalog'
import { columnAt, pinchIntent, type DeckColumn } from './deck-model'
import { DeckCard, UpNext } from './deck-parts'

/** How much of the next card shows under the one in view, px */
export const PEEK = 44

/**
 * Room at the top of a column, px: --deck-top, set by the Ninja style (the
 * top bar's room on the first card, a sliver past it; styles/index.css eases
 * it between the two)
 */
const topOf = (column: HTMLElement) => parseFloat(getComputedStyle(column).scrollPaddingTop) || 0

/** How long the deck must rest on the next category's card before it moves on, ms (counted once the column has come to rest) */
const ADVANCE_AFTER = 60

/** How long a scroll must be still before it counts as resting on a card, ms (a snap's last frames included) */
const SETTLE_MS = 110

/**
 * The card a column rests on: the last one whose top has reached the room at
 * the column's top. Measured by the cards themselves, since the category's
 * poster at the head of a column is shorter than an item's card
 */
function rowAt(column: HTMLElement, count: number): number {
  const line = column.scrollTop + topOf(column) + 8
  let row = 0
  Array.from(column.children).forEach((card, i) => {
    if (i < count && (card as HTMLElement).offsetTop <= line) row = i
  })
  return row
}

export type DeckPosition = { column: number; row: number }

/**
 * The deck: one column of big cards per category, side by side. Both
 * directions are the browser's own scroll snapping, so a swipe feels native
 * on any phone and costs nothing when the finger lifts; in Arabic the
 * columns run right to left because the page does. Memoised: the menu
 * screen renders as its chrome moves (past the first card, the tabs asked
 * back), and the deck has nothing to redraw for that.
 */
export const Deck = memo(function Deck({
  columns,
  column,
  onColumnChange,
  onRowChange,
  start,
  usualId,
  onOpen,
  onQuickAdd,
  onZoom,
}: {
  columns: DeckColumn[]
  column: number
  onColumnChange: (column: number) => void
  /** The row a column is scrolled to, told to the Ninja style so zooming out can find it */
  onRowChange: (column: number, row: number) => void
  /** Where the deck opens; read on mount only */
  start: DeckPosition
  usualId: number | null
  onOpen: (item: CatalogItemDto, photo: HTMLElement | null) => void
  onQuickAdd: (item: CatalogItemDto, photo: HTMLElement | null) => void
  onZoom: (direction: 'out' | 'in') => void
}) {
  const reduced = useReducedMotion()
  const pager = useRef<HTMLDivElement>(null)
  const columnEls = useRef<Array<HTMLDivElement | null>>([])
  // While the pager is being moved by a tab, its own scroll events are not the customer's
  const steering = useRef(false)
  const shown = useRef(start.column)

  // The cards keep the same two handlers from render to render, so the menu re-rendering (a tray
  // line, a timer, the chrome) passes them by: a card that renders re-measures every shared
  // layout on the page, which on a phone is a dropped frame per card
  const handlers = useRef({ onOpen, onQuickAdd })
  useLayoutEffect(() => {
    handlers.current = { onOpen, onQuickAdd }
  })
  const open = useCallback(
    (item: CatalogItemDto, photo: HTMLElement | null) => handlers.current.onOpen(item, photo),
    []
  )
  const quickAdd = useCallback(
    (item: CatalogItemDto, photo: HTMLElement | null) => handlers.current.onQuickAdd(item, photo),
    []
  )

  // Open where asked, before paint, so a tile growing back lands on its card
  useLayoutEffect(() => {
    const el = pager.current
    if (!el) return
    const rtl = getComputedStyle(el).direction === 'rtl'
    el.scrollLeft = (rtl ? -1 : 1) * start.column * el.clientWidth
    const col = columnEls.current[start.column]
    const card = col?.children[start.row] as HTMLElement | undefined
    if (col && card) col.scrollTop = card.offsetTop - topOf(col)
    onRowChange(start.column, start.row)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A tab picked: glide there, and ignore the scroll that makes
  useEffect(() => {
    const el = pager.current
    if (!el || shown.current === column) return
    shown.current = column
    steering.current = true
    const rtl = getComputedStyle(el).direction === 'rtl'
    el.scrollTo({ left: (rtl ? -1 : 1) * column * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
    const done = () => {
      steering.current = false
    }
    el.addEventListener('scrollend', done, { once: true })
    const fallback = window.setTimeout(done, 700)
    return () => {
      el.removeEventListener('scrollend', done)
      window.clearTimeout(fallback)
    }
  }, [column, reduced])

  // Resting on a column's last card, the "up next" one, moves on to the next
  // category the way a sideways swipe does; the column left behind goes back
  // to its last item, so coming back lands on an item rather than the way on
  // One timer of each kind for the whole deck, all cleared on the way out: nothing is read or told
  // while a swipe is still moving, only once it has come to rest
  const advanceTimer = useRef<number | null>(null)
  const rewindTimer = useRef<number | null>(null)
  const settleTimer = useRef<number | null>(null)
  const pagerTimer = useRef<number | null>(null)
  useEffect(
    () => () => {
      for (const timer of [advanceTimer, rewindTimer, settleTimer, pagerTimer]) {
        if (timer.current !== null) window.clearTimeout(timer.current)
      }
    },
    []
  )
  const watchForNext = (c: number, el: HTMLElement) => {
    // The card is shorter than an item, so the column cannot bring it to the
    // top: reaching the end of the column is resting on it
    const next = el.querySelector<HTMLElement>('[data-up-next]')
    if (!next || el.scrollTop + el.clientHeight < el.scrollHeight - 4) return
    advanceTimer.current = window.setTimeout(() => {
      advanceTimer.current = null
      const nextColumn = columnEls.current[c + 1]
      if (nextColumn) nextColumn.scrollTop = 0
      onColumnChange(c + 1)
      rewindTimer.current = window.setTimeout(() => {
        rewindTimer.current = null
        const last = next.previousElementSibling as HTMLElement | null
        if (last) el.scrollTop = last.offsetTop - topOf(el)
      }, 700)
    }, ADVANCE_AFTER)
  }

  // Two fingers closing zoom out to the whole menu
  useEffect(() => {
    const el = pager.current
    if (!el) return
    let startDistance = 0
    let done = false
    const distance = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return
      startDistance = distance(e.touches)
      done = false
    }
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || done || !startDistance) return
      const intent = pinchIntent(startDistance, distance(e.touches))
      if (intent === 'out') {
        done = true
        onZoom('out')
      }
    }
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
    }
  }, [onZoom])

  return (
    <motion.div
      ref={pager}
      className='no-scrollbar flex h-full [touch-action:pan-x_pan-y] snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain'
      onScroll={(e) => {
        if (steering.current) return
        const el = e.currentTarget
        // The category is told once the sideways swipe has come to rest, as the row is: telling it half
        // way re-rendered the menu while the browser was still snapping
        if (pagerTimer.current !== null) window.clearTimeout(pagerTimer.current)
        pagerTimer.current = window.setTimeout(() => {
          pagerTimer.current = null
          const next = columnAt(el.scrollLeft, el.clientWidth, columns.length)
          if (next !== shown.current) {
            shown.current = next
            onColumnChange(next)
          }
        }, SETTLE_MS)
      }}
    >
      {columns.map((col, c) => (
        <motion.div
          key={col.id}
          ref={(el) => {
            columnEls.current[c] = el
          }}
          role='group'
          aria-label={col.label}
          className='no-scrollbar h-full w-full shrink-0 snap-y snap-mandatory snap-start snap-always overflow-y-auto overscroll-y-contain px-4'
          style={{ paddingTop: 'var(--deck-top)', scrollPaddingTop: 'var(--deck-top)' }}
          onScroll={(e) => {
            const el = e.currentTarget
            // The row is told once the swipe has come to rest on a card, not half way there: what it
            // sets off (the bar going up, the cards growing into its room) resizes the cards, and doing
            // that while the browser is still snapping to one made the move stutter and jump
            // Scrolling reads nothing and sets nothing; the timers only restart
            if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
            if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current)
            advanceTimer.current = null
            settleTimer.current = window.setTimeout(() => {
              settleTimer.current = null
              onRowChange(c, rowAt(el, col.items.length))
              if (c === shown.current) watchForNext(c, el)
            }, SETTLE_MS)
          }}
        >
          {col.items.map((item) => (
            <DeckCard
              key={String(item.id)}
              item={item}
              usual={col.kind === 'usuals' && Number(item.id) === usualId}
              onOpen={open}
              onQuickAdd={quickAdd}
            />
          ))}
          {columns[c + 1] && <UpNext column={columns[c + 1]} onGo={() => onColumnChange(c + 1)} />}
          <div aria-hidden className='h-10 shrink-0' />
        </motion.div>
      ))}
    </motion.div>
  )
})
