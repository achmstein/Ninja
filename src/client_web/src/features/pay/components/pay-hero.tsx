import { motion } from 'motion/react'
import { type PayView } from '@ninja/api/sales'
import { usePrice, useT } from '@/lib/i18n'
import { springSoft } from '@/lib/motion'
import { Odometer } from '@/components/ninja/odometer'

const num = (value: number | string | null | undefined) => Number(value ?? 0) || 0

/**
 * The pay sheet's top: what this customer pays, big and rolling as they choose, the bill and what is
 * paid already across from it, and one bar of the bill: paid in green, someone's checkout right now in
 * amber, then this customer's part in the brand's colour.
 */
export function PayHero({ view, share }: { view: PayView; share: number }) {
  const t = useT()
  const price = usePrice()
  const total = num(view.total)
  const paid = num(view.paid)
  const held = num(view.held)
  const part = (v: number) => (total > 0 ? Math.min(1, Math.max(0, v / total)) : 0)

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex items-end justify-between gap-3 tabular-nums'>
        <div className='flex min-w-0 flex-col'>
          <span className='text-muted-foreground text-caption font-semibold'>{t('youPay')}</span>
          <Odometer value={price(share)} className='text-display font-extrabold' />
        </div>
        <div className='flex flex-col items-end gap-0.5'>
          <span className='text-muted-foreground text-caption'>{t('payBillTotal', { amount: price(total) })}</span>
          {paid > 0 && (
            <span className='text-caption font-semibold text-emerald-500'>
              {t('payPaidAlready', { amount: price(paid) })}
            </span>
          )}
        </div>
      </div>
      <div className='bg-muted relative h-3 overflow-hidden rounded-full'>
        {/* Scaled, never resized: each part fills with a transform from the start edge, the later ones over it */}
        <motion.div
          className='bg-primary absolute inset-0 origin-left rtl:origin-right'
          initial={{ scaleX: 0 }}
          animate={{ scaleX: part(paid + held + share) }}
          transition={springSoft}
        />
        <motion.div
          className='absolute inset-0 origin-left bg-amber-400 rtl:origin-right'
          initial={{ scaleX: 0 }}
          animate={{ scaleX: part(paid + held) }}
          transition={springSoft}
        />
        <motion.div
          className='absolute inset-0 origin-left bg-emerald-500 rtl:origin-right'
          initial={{ scaleX: 0 }}
          animate={{ scaleX: part(paid) }}
          transition={springSoft}
        />
      </div>
    </div>
  )
}
