import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

/** What a status means, as its colour says it */
export type LiveTone = 'quiet' | 'news' | 'good' | 'wait' | 'bad'
/** How the icon lives while the status lasts */
export type LiveAct = 'none' | 'fly' | 'draw' | 'steam' | 'ride' | 'pop' | 'ring' | 'breathe' | 'shake'

export type LiveStatus = {
  /** A new key is a new status: the icon greets it */
  key: string
  /** The icon itself (a lucide icon); 'draw' draws its own tick instead */
  glyph: ReactNode
  tone: LiveTone
  act: LiveAct
  /** How far along the journey, 0 to 1, as a ring filling round the disc; null for no ring */
  progress?: number | null
  /** Waiting on someone else (the place to accept): a short arc goes round instead */
  waiting?: boolean
}

const TONE: Record<LiveTone, string> = {
  quiet: 'bg-background/12 text-background',
  news: 'bg-primary text-primary-foreground',
  good: 'bg-emerald-500 text-white',
  wait: 'bg-amber-400 text-black',
  bad: 'bg-red-500 text-white',
}
const RING: Record<LiveTone, string> = {
  quiet: 'text-background/80',
  news: 'text-primary',
  good: 'text-emerald-400',
  wait: 'text-amber-300',
  bad: 'text-red-400',
}
const SPARKS = ['#34d399', 'var(--primary)', '#fbbf24', '#f472b6', '#60a5fa', '#34d399', 'var(--primary)', '#fbbf24']
/** The ring's room round the disc, px a side */
export const LIVE_RING = 5

/**
 * A status as one round icon that greets a new status and keeps living while it lasts: the disc takes
 * the status's colour, a ring washes out from it, the icon acts it (a plane flying off, steam off the
 * pan, a bike riding, a bell ringing), good news throws a few sparks and a cancel shakes; round it a
 * ring fills as the order gets closer, or turns while it waits on the place. The ring's room is outside
 * the disc (LIVE_RING a side), so a caller keeps the disc where it was with a negative margin. Under
 * reduce motion it only changes colour and fades.
 */
export function LiveIcon({ status, size = 44, className }: { status: LiveStatus; size?: number; className?: string }) {
  const reduced = useReducedMotion()
  // A new status is met as it renders: good news counts a burst of sparks (a counter, so a second one plays again)
  const [shown, setShown] = useState(status.key)
  const [burst, setBurst] = useState(0)
  if (shown !== status.key) {
    setShown(status.key)
    if (!reduced && status.tone === 'good') setBurst((n) => n + 1)
  }
  // The phone gives a short buzz with it, a double one for bad news
  const seen = useRef(status.key)
  useEffect(() => {
    if (seen.current === status.key) return
    seen.current = status.key
    if (!reduced) navigator.vibrate?.(status.tone === 'bad' ? [30, 40, 30] : 18)
  }, [status.key, status.tone, reduced])

  const ring = size + LIVE_RING * 2
  const r = ring / 2 - 2
  const px = Math.round(size * 0.45)
  const act: LiveAct = reduced ? 'none' : status.act

  return (
    <span className={cn('relative grid shrink-0 place-items-center', className)} style={{ width: ring, height: ring }}>
      {(status.progress != null || status.waiting) && (
        <svg
          width={ring}
          height={ring}
          viewBox={`0 0 ${ring} ${ring}`}
          className={cn('absolute inset-0 -rotate-90', RING[status.tone])}
          aria-hidden
        >
          <circle
            cx={ring / 2}
            cy={ring / 2}
            r={r}
            fill='none'
            stroke='currentColor'
            strokeOpacity={0.18}
            strokeWidth={2.5}
          />
          {status.waiting ? (
            <motion.circle
              cx={ring / 2}
              cy={ring / 2}
              r={r}
              fill='none'
              stroke='currentColor'
              strokeWidth={2.5}
              strokeLinecap='round'
              strokeDasharray={`${r * 1.6} ${r * 10}`}
              style={{ originX: '50%', originY: '50%' }}
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: 1.4, ease: 'linear', repeat: Infinity }}
            />
          ) : (
            <motion.circle
              cx={ring / 2}
              cy={ring / 2}
              r={r}
              fill='none'
              stroke='currentColor'
              strokeWidth={2.5}
              strokeLinecap='round'
              initial={false}
              animate={{ pathLength: Math.max(0.001, status.progress ?? 0) }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          )}
        </svg>
      )}

      <motion.span
        className={cn(
          'relative grid place-items-center rounded-full transition-colors duration-300',
          TONE[status.tone]
        )}
        style={{ width: size, height: size }}
        animate={act === 'breathe' ? { scale: [1, 1.07, 1] } : { scale: 1 }}
        transition={act === 'breathe' ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
      >
        {/* A new status: one ring of its colour washes out from the disc */}
        {!reduced && (
          <AnimatePresence initial={false}>
            <motion.span
              key={status.key}
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-0 rounded-full border-2 border-current',
                RING[status.tone]
              )}
              initial={{ scale: 1, opacity: 0.7 }}
              animate={{ scale: 1.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            />
          </AnimatePresence>
        )}
        <AnimatePresence mode='popLayout' initial={false}>
          <motion.span
            key={status.key}
            className='relative grid place-items-center'
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 520, damping: act === 'pop' ? 14 : 30 }}
          >
            <Acting act={act} glyph={status.glyph} px={px} />
          </motion.span>
        </AnimatePresence>
      </motion.span>

      {/* Good news: a handful of sparks thrown out round the disc */}
      <AnimatePresence>
        {burst > 0 && (
          <motion.span key={burst} aria-hidden className='pointer-events-none absolute inset-0' exit={{ opacity: 0 }}>
            {SPARKS.map((colour, i) => {
              const angle = (i / SPARKS.length) * Math.PI * 2 + 0.3
              const dot = i % 2 ? 5 : 7
              return (
                <motion.span
                  key={i}
                  className='absolute top-1/2 left-1/2 rounded-full'
                  style={{ width: dot, height: dot, marginLeft: -dot / 2, marginTop: -dot / 2, background: colour }}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                  animate={{
                    x: Math.cos(angle) * size * 0.95,
                    y: Math.sin(angle) * size * 0.95,
                    scale: [0.4, 1.2, 0],
                    opacity: [1, 1, 0],
                  }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  onAnimationComplete={i === 0 ? () => setBurst(0) : undefined}
                />
              )
            })}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

/** The icon doing what its status does */
function Acting({ act, glyph, px }: { act: LiveAct; glyph: ReactNode; px: number }) {
  const box = { width: px, height: px }
  const fill = 'grid place-items-center [&_svg]:size-full'
  switch (act) {
    case 'fly':
      return (
        <motion.span
          dir='ltr'
          className={fill}
          style={box}
          animate={{ x: [0, px * 0.9, -px * 0.9, 0], y: [0, -px * 0.9, px * 0.9, 0], opacity: [1, 0, 0, 1] }}
          transition={{
            duration: 1.6,
            times: [0, 0.32, 0.33, 0.62],
            repeat: Infinity,
            repeatDelay: 0.5,
            ease: 'easeInOut',
          }}
        >
          {glyph}
        </motion.span>
      )
    case 'draw':
      return (
        <svg
          viewBox='0 0 24 24'
          style={box}
          fill='none'
          stroke='currentColor'
          strokeWidth={2.6}
          strokeLinecap='round'
          strokeLinejoin='round'
        >
          <motion.path
            d='M5 12.5l4.5 4.5L19 7.5'
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
          />
        </svg>
      )
    case 'steam':
      return (
        <span className='relative grid place-items-center' style={box}>
          <motion.span
            className={fill}
            style={box}
            animate={{ y: [0, -1.5, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {glyph}
          </motion.span>
          {[-0.28, 0, 0.28].map((dx, i) => (
            <motion.span
              key={i}
              className='absolute rounded-full bg-current'
              style={{ width: 2, height: px * 0.3, left: `calc(50% + ${dx * px}px - 1px)`, top: -px * 0.35 }}
              animate={{ y: [px * 0.25, -px * 0.25], opacity: [0, 0.85, 0] }}
              transition={{ duration: 1.3, repeat: Infinity, delay: i * 0.35, ease: 'easeOut' }}
            />
          ))}
        </span>
      )
    case 'ride':
      return (
        <span dir='ltr' className='relative grid place-items-center' style={box}>
          {[0.3, 0.62].map((top, i) => (
            <motion.span
              key={i}
              className='absolute h-[2px] rounded-full bg-current'
              style={{ width: px * 0.35, top: `${top * 100}%`, left: -px * 0.35 }}
              animate={{ x: [px * 0.2, -px * 0.25], opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.25, ease: 'linear' }}
            />
          ))}
          <motion.span
            className={fill}
            style={box}
            animate={{ y: [0, -1.5, 0, -0.5, 0], rotate: [0, -2, 0, 1, 0] }}
            transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut' }}
          >
            {glyph}
          </motion.span>
        </span>
      )
    case 'pop':
      return (
        <motion.span
          className={fill}
          style={box}
          initial={{ scale: 0.5 }}
          animate={{ scale: [0.5, 1.3, 1] }}
          transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
        >
          {glyph}
        </motion.span>
      )
    case 'ring':
      return (
        <motion.span
          className={fill}
          style={{ ...box, originY: 0.15 }}
          animate={{ rotate: [0, -16, 14, -10, 7, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.9, ease: 'easeInOut' }}
        >
          {glyph}
        </motion.span>
      )
    case 'shake':
      return (
        <motion.span
          className={fill}
          style={box}
          animate={{ x: [0, -5, 5, -4, 4, -2, 0] }}
          transition={{ duration: 0.5 }}
        >
          {glyph}
        </motion.span>
      )
    default:
      return (
        <span className={fill} style={box}>
          {glyph}
        </span>
      )
  }
}
