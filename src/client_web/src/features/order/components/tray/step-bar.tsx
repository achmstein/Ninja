import { motion } from 'motion/react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { OrderStep } from '../../order-steps'

/**
 * Where the order is on its way out: a segment a step, lit up to this one, "Step N of M", and on the
 * last step what the button does, so sending never comes as a surprise.
 */
export function StepBar({
  steps,
  at,
  of,
  current,
}: {
  steps: OrderStep[]
  at: number
  of: number
  current: OrderStep
}) {
  const t = useT()
  return (
    <div className='flex flex-col gap-1.5 px-5 pb-3'>
      <div className='flex gap-1' aria-hidden>
        {steps.map((step, i) => (
          <motion.span
            key={step}
            layout
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-300',
              i < at ? 'bg-primary' : 'bg-foreground/12'
            )}
          />
        ))}
      </div>
      <p className='text-caption text-muted-foreground'>
        {t('orderStepOf', { n: at, m: of })}
        {current === 'send' && <> · {t('orderSendNote')}</>}
      </p>
    </div>
  )
}
