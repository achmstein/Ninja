import { Link } from '@tanstack/react-router'
import { formatClock } from '@/lib/clock'
import { formatMoney } from '@/lib/currency'
import { useLanguage, useT } from '@/lib/i18n'
import type { PayOrderPage } from '../use-pay-order-page'
import { Outcome } from './pay-outcome'

const PRIMARY =
  'bg-primary text-primary-foreground flex h-[52px] w-full items-center justify-center rounded-full text-body font-bold'
const SECONDARY = 'bg-muted flex h-[52px] w-full items-center justify-center rounded-full text-body font-bold'

/** Ninja's page for an order paid ahead: one outcome card, its words and buttons by where it stands */
export function PayOrderScreen({ business, order, status, secondsLeft, pay, cancel, cancelling }: PayOrderPage) {
  const t = useT()
  const language = useLanguage((s) => s.language)

  if (status === 'notFound')
    return (
      <Outcome state='muted' title={t('payAheadNotFound')}>
        <BackToMenu />
      </Outcome>
    )
  if (status === 'gettingReady' || !order) return <Outcome state='waiting' title={t('payAheadGettingReady')} />
  if (status === 'paid')
    return (
      <Outcome state='good' title={t('paymentPaid')} note={t('payAheadPaidNote', { name: business })}>
        <Link to='/' replace className={PRIMARY}>
          {t('payAheadFollow')}
        </Link>
      </Outcome>
    )
  if (status === 'cancelled')
    return (
      <Outcome state='muted' title={t('payAheadOrderCancelled')} note={t('payAheadNothingCharged')}>
        <BackToMenu />
      </Outcome>
    )
  // On its way to the checkout
  if (status === 'toCheckout') return <Outcome state='waiting' title={t('payAheadToCheckout')} />

  const outOfTime = secondsLeft <= 0
  return (
    <Outcome
      state='due'
      title={t('payAheadTitle')}
      note={
        outOfTime ? t('payAheadOutOfTime') : t('payAheadWithin', { time: formatClock(secondsLeft), name: business })
      }
      amount={formatMoney(order.charged, order.currency, language)}
      payment={order}
    >
      {order.holdsCards && (
        <p className='text-muted-foreground text-note px-2 text-center'>{t('payAheadHeld', { name: business })}</p>
      )}
      <button type='button' onClick={pay} disabled={outOfTime} className={`${PRIMARY} disabled:opacity-50`}>
        {t('payAheadPay', { amount: formatMoney(order.charged, order.currency, language) })}
      </button>
      <button type='button' onClick={cancel} disabled={cancelling} className={SECONDARY}>
        {t('payAheadCancel')}
      </button>
    </Outcome>
  )
}

function BackToMenu() {
  const t = useT()
  return (
    <Link to='/' replace className={SECONDARY}>
      {t('backToMenu')}
    </Link>
  )
}
