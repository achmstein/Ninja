import { motion } from 'motion/react'
import { useT } from '@/lib/i18n'
import type { OrderPage } from '../../order-steps'

/**
 * Where the order is on its way out: a segment a page, lit up to this one, and "Step N of M"; on the
 * page that sends it, what its button does, so sending never comes as a surprise. On the dock's slab:
 * its ink, dimmed, for what is still to come.
 */
export function StepBar({ pages, at, sends }: { pages: OrderPage[]; at: number; sends: boolean }) {
  const t = useT()
  if (pages.length < 2 && !sends) return null
  return (
    <div className='flex flex-col gap-1.5 px-5 pb-3'>
      {pages.length > 1 && (
        <div className='flex gap-1' aria-hidden>
          {pages.map((page, i) => (
            <span key={page} className='bg-background/15 h-1 flex-1 overflow-hidden rounded-full'>
              <motion.span
                className='bg-primary block h-full rounded-full'
                initial={false}
                animate={{ width: i < at ? '100%' : '0%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              />
            </span>
          ))}
        </div>
      )}
      <p className='text-caption opacity-60'>
        {pages.length > 1 && t('orderStepOf', { n: at, m: pages.length })}
        {pages.length > 1 && sends && ' · '}
        {sends && t('orderSendNote')}
      </p>
    </div>
  )
}
