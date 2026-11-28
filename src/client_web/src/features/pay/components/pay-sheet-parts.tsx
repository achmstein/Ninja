import { Check, FlaskConical, Lock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { type PayLineView, type PayView } from '@ninja/api/sales'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { springSoft } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { num } from './pay-sheet'

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className='text-muted-foreground flex items-baseline justify-between gap-2'>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

/** The bill's lines to tick, each a card whose mark fills when picked.
 *  Lines someone else has paid for, or is paying for right now, are shown
 *  but cannot be picked. */
export function ItemsPicker({
  lines,
  picked,
  beingPaid,
  anyPaid,
  onToggle,
}: {
  lines: PayLineView[]
  picked: ReadonlySet<string>
  /** Some share is in checkout right now */
  beingPaid: boolean
  /** Some share is paid for good */
  anyPaid: boolean
  onToggle: (id: string) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  // A claimed line does not say by which share; where only one kind
  // exists, it says which, and otherwise just that it is taken
  const claimedLabel = t(beingPaid && anyPaid ? 'lineTaken' : beingPaid ? 'lineBeingPaid' : 'paid')

  return (
    <div className='flex flex-col gap-2'>
      <span className='text-caption px-1 font-semibold'>{t('pickItemsToPay')}</span>
      {lines.map((line) => {
        const id = String(line.id)
        const qty = num(line.qty)
        const on = line.claimed || picked.has(id)
        return (
          <button
            key={id}
            type='button'
            role='checkbox'
            aria-checked={on}
            disabled={line.claimed}
            onClick={() => onToggle(id)}
            className={cn(
              'flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-start transition-[background-color,border-color] duration-200',
              line.claimed ? 'opacity-60' : on ? 'border-foreground/80 bg-muted' : 'border-border'
            )}
          >
            <span
              className={cn(
                'grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200',
                on ? 'border-foreground bg-foreground text-background' : 'border-muted-foreground/40'
              )}
            >
              <AnimatePresence initial={false}>
                {on && (
                  <motion.span
                    key='tick'
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={springSoft}
                    className='grid place-items-center'
                  >
                    <Check className='size-3.5' strokeWidth={3} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className='flex min-w-0 flex-1 flex-col'>
              <span className='text-note font-medium'>
                {qty !== 1 && <span className='text-muted-foreground'>{qty}× </span>}
                {localized(line.description)}
              </span>
              {line.claimed ? (
                <span className='text-muted-foreground text-caption'>{claimedLabel}</span>
              ) : (
                localized(line.details) && (
                  <span className='text-muted-foreground text-caption truncate'>{localized(line.details)}</span>
                )
              )}
            </span>
            <span className={cn('text-note shrink-0 font-semibold tabular-nums', line.claimed && 'line-through')}>
              {price(line.share)}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Where the money is taken: the provider's secure page, whatever ways
 *  to pay the business set up there. */
export function Methods({ view }: { view: PayView }) {
  const t = useT()
  // A demo business: the next page is ours, and nothing is charged
  const Icon = view.options.simulated ? FlaskConical : Lock
  return (
    <div className='text-muted-foreground text-caption mt-2 flex items-center justify-center gap-1'>
      <Icon className='size-3' />
      {t(view.options.simulated ? 'demoPaymentsBadge' : 'paySecureNote')}
    </div>
  )
}
