import { useEffect, useRef } from 'react'
import { ChevronUp, Phone, Sparkles } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { usePrice } from '@/lib/i18n'
import { blurSwap, spring } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { LiveIcon } from '@/components/ninja/live-icon'
import { Odometer } from '@/components/ninja/odometer'
import { type DockRowView } from './dock-row'

// How the dock's row is drawn (dock-bill.tsx lays it out)

/** How long after the end button changes its meaning a press is still taken as meant for the old one */
const CHANGED_MS = 600

const CAPTION_TONE = {
  amber: 'font-semibold text-amber-300',
  red: 'font-semibold text-red-400',
  green: 'font-semibold text-emerald-400',
}

/**
 * The row's icon, its title and its caption with the bill after it. News (what just happened: "your
 * order is confirmed") takes the caption's line for a moment, and nothing else: the title and the
 * button at the row's end stay where the finger knows them.
 */
export function RowBody({ row, count, news }: { row: DockRowView; count: number; news?: string | null }) {
  const price = usePrice()
  const reduced = useReducedMotion()
  const said = news ? (
    <motion.span
      key={news}
      {...blurSwap(reduced)}
      aria-live='polite'
      className='text-caption flex min-w-0 items-center gap-1 font-semibold'
    >
      <Sparkles className='size-3.5 shrink-0' />
      <span className='truncate'>{news}</span>
    </motion.span>
  ) : null
  const caption = said ?? (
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
        {(said || row.caption || row.total != null) && caption}
      </span>
    </>
  )
}

/**
 * The row's end: the next thing to do. It keeps its place from row to row and only its words change, the
 * new ones blurring in; filled when it does something now (pay, call), plain with a chevron when it opens
 * the row's sheet. A press in the moment after its meaning changed is not taken: it was aimed at what
 * the button said before.
 */
export function EndButton({ row, onPress }: { row: DockRowView; onPress: () => void }) {
  const reduced = useReducedMotion()
  const { action } = row
  const changed = useRef({ key: action.key, at: 0 })
  useEffect(() => {
    if (changed.current.key !== action.key) changed.current = { key: action.key, at: performance.now() }
  }, [action.key])
  return (
    <motion.button
      type='button'
      layout
      transition={spring}
      disabled={action.disabled}
      onClick={(event) => {
        event.stopPropagation()
        if (changed.current.key !== action.key || performance.now() - changed.current.at < CHANGED_MS) return
        onPress()
      }}
      className={cn(
        'text-note relative z-10 flex h-10 shrink-0 items-center gap-1 overflow-hidden rounded-full ps-4 pe-3 font-semibold transition-colors disabled:opacity-40',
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
