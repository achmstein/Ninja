import { Banknote, CreditCard } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useBrandName } from '@/lib/brand'
import { usePrice, useT } from '@/lib/i18n'
import { blurSwap } from '@/lib/motion'
import type { PayAhead } from '../pay-ahead'

/**
 * In the open order, where the business takes payment ahead and the order goes to a door or the counter:
 * how it is paid, as one quiet row. It says the way chosen (the last one used), and a tap changes it to
 * the other: online now, or in cash (to the rider, or at the counter). Most customers never touch it, so
 * it does not stand as a choice to make. Online, one line under it says what matters: the fee the
 * customer carries, where there is one and the receipt does not say it, and that a card is only charged
 * once the branch accepts the order, where it is held.
 */
export function PayChoice({ payAhead, delivering, fee }: { payAhead: PayAhead; delivering: boolean; fee: number }) {
  const t = useT()
  const price = usePrice()
  const business = useBrandName()
  const swap = blurSwap(useReducedMotion())
  const online = payAhead.online
  const Icon = online ? CreditCard : Banknote
  const label = t(online ? 'payAheadOnline' : delivering ? 'payAheadCashDelivery' : 'payAheadCashPickup')
  const under = online
    ? [
        fee > 0 ? `${t('payAheadFee')} ${price(fee)}` : null,
        payAhead.holdsCards ? t('payAheadHeld', { name: business }) : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  return (
    <button
      type='button'
      onClick={() => payAhead.setMethod(online ? 'cash' : 'online')}
      aria-label={`${t('payAheadLabel')}: ${label}. ${t('deliveryChange')}`}
      className='bg-background/10 flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 text-start'
    >
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.span key={online ? 'online' : 'cash'} {...swap} className='flex min-w-0 flex-1 items-center gap-3'>
          <Icon className='size-5 shrink-0' />
          <span className='min-w-0 flex-1'>
            <span className='text-note block truncate font-semibold'>{label}</span>
            {under && <span className='text-caption block opacity-70'>{under}</span>}
          </span>
        </motion.span>
      </AnimatePresence>
      <span className='text-caption shrink-0 font-semibold underline underline-offset-4 opacity-80'>
        {t('deliveryChange')}
      </span>
    </button>
  )
}
