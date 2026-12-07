import { useRef, useState } from 'react'
import { Award, Loader2, Minus, NotebookPen, Plus, Tag, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useT } from '@/lib/i18n'
import { blurSwap, springOpen, springSoft } from '@/lib/motion'
import { reveal, revealField } from '@/lib/reveal'
import { cn } from '@/lib/utils'
import { Odometer } from '../../../../components/ninja/odometer'
import type { CheckoutExtras } from '../../use-checkout-extras'
import { POINTS_STEP, promoReasonKey } from '../cart/savings-model'

type Open = 'note' | 'promo' | 'points' | null

/**
 * The extras of an order, quiet until wanted: a row of small pills in the
 * tray's own colours (a note, a code, points), each saying what it holds
 * once set. A tap opens only that one's field under the row, and a tap
 * again (or on another) closes it; nothing stands open by itself.
 */
export function TrayExtras({ extras }: { extras: CheckoutExtras }) {
  const t = useT()
  const reduced = useReducedMotion()
  const swap = blurSwap(reduced)
  // The field opened slides in under the pills and the order's list scrolls to it: at the end of a long
  // order it would open out of sight, and the tap would seem to have done nothing
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<Open>(null)
  const toggle = (which: Exclude<Open, null>) => setOpen((o) => (o === which ? null : which))
  const { promo, points } = extras
  const promoOn = extras.promoDiscount > 0
  const pointsOn = extras.pointsDiscount > 0
  // One tap uses the points, as many as the order takes: that is what nearly everyone wants. The field
  // that opens with it is for using fewer, or none
  const tapPoints = () => {
    if (open !== 'points' && !(points.active && points.count > 0)) {
      points.setCount(points.max)
      points.setActive(true)
      setOpen('points')
    } else toggle('points')
  }

  return (
    <div className='flex flex-col gap-2'>
      {/* One line: the pills share it, a long label truncated rather than pushed onto a line of its own */}
      <div className='flex gap-2'>
        <Pill icon={NotebookPen} on={open === 'note'} set={extras.note.trim() !== ''} onClick={() => toggle('note')}>
          {extras.note.trim() ? <span className='max-w-28 truncate'>{extras.note.trim()}</span> : t('ninjaAddNote')}
        </Pill>
        <Pill icon={Tag} on={open === 'promo'} set={promoOn} onClick={() => toggle('promo')}>
          {promo.code ? (
            <span className={cn('font-mono tracking-wide', promo.reason && 'text-red-300')}>{promo.code}</span>
          ) : (
            t('promoCode')
          )}
        </Pill>
        {points.offered && (
          <Pill icon={Award} on={open === 'points'} set={pointsOn} onClick={tapPoints}>
            {pointsOn ? `${points.count} ${t('pts')}` : `${t('useLoyaltyPoints')} · ${points.max}`}
          </Pill>
        )}
      </div>
      {points.invite && (
        <p className='text-caption flex items-center gap-1.5 px-1 pt-2 opacity-70'>
          <Award className='size-3.5 shrink-0' />
          {t('pointsInvite')}
        </p>
      )}

      {/* One panel: it opens once, and moving to another pill swaps what is in it with a short blur rather than closing and opening again */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key='panel'
            ref={panel}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={springSoft}
            onAnimationComplete={() => reveal(panel.current, reduced)}
            className='scroll-mb-4 overflow-hidden'
          >
            <AnimatePresence mode='wait' initial={false}>
              <motion.div
                key={open}
                {...swap}
                transition={{ duration: 0.14 }}
                onAnimationComplete={() => reveal(panel.current, reduced)}
                className='pt-1'
              >
                {open === 'note' && (
                  <textarea
                    autoFocus
                    onFocus={(e) => revealField(e.currentTarget)}
                    rows={2}
                    value={extras.note}
                    onChange={(e) => extras.setNote(e.target.value)}
                    placeholder={t('orderNoteOptional')}
                    className='bg-background/10 placeholder:text-background/50 focus:bg-background/15 block w-full resize-none rounded-2xl px-4 py-3 text-base transition-colors outline-none'
                  />
                )}
                {open === 'promo' && <PromoField extras={extras} onDone={() => setOpen(null)} />}
                {open === 'points' && <PointsField extras={extras} />}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Why a code does not apply, said under the row whether its field is open or not */}
      <AnimatePresence initial={false}>
        {promo.code && promo.reason && (
          <motion.p key='reason' {...swap} className='text-caption px-1 text-red-300'>
            {t(promoReasonKey(promo.reason))}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

function Pill({
  icon: Icon,
  on,
  set,
  onClick,
  children,
}: {
  icon: typeof Tag
  /** Its field is open */
  on: boolean
  /** It holds something that goes with the order */
  set: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <motion.button
      type='button'
      layout='position'
      transition={springOpen}
      whileTap={{ scale: 0.96 }}
      aria-expanded={on}
      onClick={onClick}
      className={cn(
        'text-caption flex h-9 max-w-full min-w-0 items-center gap-1.5 rounded-full px-3 font-semibold whitespace-nowrap transition-colors duration-200',
        set ? 'bg-emerald-500/20 text-emerald-300' : on ? 'bg-background/20' : 'bg-background/10 opacity-80'
      )}
    >
      <Icon className='size-3.5 shrink-0' />
      <span className='min-w-0 truncate'>{children}</span>
    </motion.button>
  )
}

/** The code, typed and applied in one line; applied, the pill carries it and here it can be taken off */
function PromoField({ extras, onDone }: { extras: CheckoutExtras; onDone: () => void }) {
  const t = useT()
  const [input, setInput] = useState('')
  const { promo } = extras
  if (promo.code) {
    return (
      <div className='bg-background/10 flex items-center gap-2 rounded-2xl px-4 py-2'>
        <span className='text-note min-w-0 flex-1 truncate font-mono font-bold tracking-wide'>{promo.code}</span>
        {promo.checking ? (
          <Loader2 className='size-4 animate-spin opacity-60' />
        ) : (
          <button
            type='button'
            aria-label={t('removePromo')}
            onClick={promo.clear}
            className='bg-background/15 grid size-8 place-items-center rounded-full'
          >
            <X className='size-4' />
          </button>
        )}
      </div>
    )
  }
  return (
    <form
      className='bg-background/10 focus-within:bg-background/15 flex items-center gap-2 rounded-2xl py-1.5 ps-4 pe-1.5 transition-colors'
      onSubmit={(e) => {
        e.preventDefault()
        const typed = input.trim().toUpperCase()
        if (!typed) return
        promo.apply(typed)
        onDone()
      }}
    >
      <input
        autoFocus
        onFocus={(e) => revealField(e.currentTarget)}
        placeholder={t('promoCode')}
        aria-label={t('promoCode')}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        autoCapitalize='characters'
        autoComplete='off'
        className='placeholder:text-background/50 h-9 min-w-0 flex-1 bg-transparent text-base uppercase outline-none placeholder:normal-case'
      />
      <button
        type='submit'
        disabled={!input.trim()}
        className='bg-background text-foreground text-caption h-9 shrink-0 rounded-full px-4 font-bold disabled:opacity-40'
      >
        {t('apply')}
      </button>
    </form>
  )
}

/**
 * Points off the order, in steps: less and more either side of how many,
 * the count and what it takes off rolling as it moves, and a way to use as
 * many as the order takes, or none once all are in. None is the same as not using them.
 */
function PointsField({ extras }: { extras: CheckoutExtras }) {
  const t = useT()
  const { points } = extras
  const set = (count: number) => {
    const next = Math.max(0, Math.min(points.max, count))
    points.setCount(next)
    points.setActive(next > 0)
  }
  const all = points.count >= points.max
  return (
    <div className='bg-background/10 flex items-center gap-2 rounded-2xl p-1.5'>
      <button
        type='button'
        aria-label={t('ninjaLess')}
        disabled={points.count <= 0}
        onClick={() => set(points.count - POINTS_STEP)}
        className='bg-background/15 grid size-9 shrink-0 place-items-center rounded-full disabled:opacity-30'
      >
        <Minus className='size-4' />
      </button>
      <span className='flex min-w-0 flex-1 flex-col items-center leading-tight'>
        <span className='text-note font-bold'>
          <Odometer value={String(points.count)} /> {t('pts')}
        </span>
        <span className='text-micro tabular-nums opacity-60'>
          {t('ninjaPointsOf', { balance: String(points.balance) })}
        </span>
      </span>
      <button
        type='button'
        aria-label={t('ninjaMore')}
        disabled={all}
        onClick={() => set(points.count + POINTS_STEP)}
        className='bg-background/15 grid size-9 shrink-0 place-items-center rounded-full disabled:opacity-30'
      >
        <Plus className='size-4' />
      </button>
      {/* All of them in use: the way to use none; fewer than all: the way back to all */}
      <button
        type='button'
        onClick={() => set(all ? 0 : points.max)}
        className={cn(
          'text-caption h-9 shrink-0 rounded-full px-3.5 font-bold',
          all ? 'bg-background/15' : 'bg-background text-foreground'
        )}
      >
        {t(all ? 'ninjaRemove' : 'ninjaUseAllPoints')}
      </button>
    </div>
  )
}
