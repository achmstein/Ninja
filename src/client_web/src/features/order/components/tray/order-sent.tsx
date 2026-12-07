import { Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useBrandName } from '@/lib/brand'
import { useT } from '@/lib/i18n'

/**
 * The order just sent, said in its own sheet for a moment before the dock takes it from there: a tick,
 * its number, and who has it now. Nothing to press: it shuts by itself.
 */
export function OrderSent({ orderId }: { orderId: number | null }) {
  const t = useT()
  const brand = useBrandName()
  const reduced = useReducedMotion()
  return (
    <div className='flex flex-col items-center gap-2 px-6 pt-4 pb-10 text-center' role='status'>
      <motion.span
        className='grid size-16 place-items-center rounded-full bg-emerald-500 text-white'
        initial={reduced ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      >
        <Check className='size-8' strokeWidth={3} />
      </motion.span>
      <span className='heading text-title mt-2 font-bold'>{t('orderSentTitle')}</span>
      {orderId != null && (
        <span className='text-body font-semibold tabular-nums'>{t('orderSentNumber', { n: orderId })}</span>
      )}
      <span className='text-muted-foreground text-note'>{t('orderSentGot', { brand })}</span>
    </div>
  )
}
