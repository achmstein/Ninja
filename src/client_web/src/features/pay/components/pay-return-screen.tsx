import { Link } from '@tanstack/react-router'
import { markAfterPayment } from '@/lib/back-to'
import { formatMoney } from '@/lib/currency'
import { useLanguage, useT } from '@/lib/i18n'
import type { PayReturnPage } from '../use-pay-return-page'
import { DemoCheckout } from './demo-checkout'
import { Outcome } from './pay-outcome'

/** Ninja's page for coming back from a checkout: one outcome card, by how the payment went */
export function PayReturnScreen({ business, payment, orderId, stage }: PayReturnPage) {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const back = orderId != null ? <BackToMenu /> : <BackToBills />

  if (stage === 'notFound') {
    return (
      <Outcome state='muted' title={t('paymentNotFound')}>
        <BackToBills />
      </Outcome>
    )
  }

  // A demo business takes pretend payments: the guest says how the payment went
  if (stage === 'demo' && payment) {
    return <DemoCheckout payment={payment} />
  }

  if (stage === 'confirming' || stage === 'stillConfirming' || !payment) {
    return stage === 'stillConfirming' ? (
      <Outcome state='waited' title={t('paymentStillConfirming')}>
        {back}
      </Outcome>
    ) : (
      <Outcome state='waiting' title={t('confirmingPayment')} />
    )
  }

  // Held (a card, charged once the branch accepts) or taken: the order is with the business now
  const status = payment.status
  if (stage === 'paid') {
    return (
      <Outcome
        state='good'
        title={t('paymentPaid')}
        note={
          orderId != null
            ? t(status === 'Authorized' ? 'payAheadHeldNote' : 'payAheadPaidNote', { name: business })
            : t('paymentPaidThanks')
        }
        amount={formatMoney(payment.charged, payment.currency, language)}
        payment={payment}
      >
        {orderId == null && payment.billClosed && (
          <p className='text-muted-foreground text-note px-2 text-center'>{t('billClosedNote')}</p>
        )}
        {orderId != null ? <FollowOrder /> : <BackToBills />}
      </Outcome>
    )
  }

  return (
    <Outcome state='bad' title={t(failedTitle(status))} note={payment.failureReason ?? undefined}>
      {orderId != null
        ? // The order still waits for its payment, until its time runs out: pay it again from its page
          status !== 'Refunded' &&
          status !== 'Voided' && (
            <Link
              to='/pay/order/$orderId'
              params={{ orderId: String(orderId) }}
              replace
              className='bg-primary text-primary-foreground text-body flex h-[52px] w-full items-center justify-center rounded-full font-bold'
            >
              {t('tryAgain')}
            </Link>
          )
        : status !== 'Refunded' &&
          !payment.billClosed && (
            <Link
              to='/bills'
              search={{ pay: Number(payment.ticketId) }}
              replace
              className='bg-primary text-primary-foreground text-body flex h-[52px] w-full items-center justify-center rounded-full font-bold'
            >
              {t('tryAgain')}
            </Link>
          )}
      {back}
    </Outcome>
  )
}

function failedTitle(status: string | undefined) {
  switch (status) {
    case 'Expired':
      return 'paymentExpired' as const
    case 'Refunded':
      return 'paymentRefunded' as const
    case 'Voided':
      return 'paymentReleased' as const
    default:
      return 'paymentFailed' as const
  }
}

const SECONDARY = 'bg-muted flex h-[52px] w-full items-center justify-center rounded-full text-body font-bold'

/**
 * To the bills, in this page's place: back from the bills then goes to the menu (useBackTo), not to this page
 * again and not to the provider's checkout behind it.
 */
function BackToBills() {
  const t = useT()
  return (
    <Link to='/bills' replace onClick={markAfterPayment} className={SECONDARY}>
      {t('backToBills')}
    </Link>
  )
}

/** To the menu, where the dock follows the order from here */
function FollowOrder() {
  const t = useT()
  return (
    <Link
      to='/'
      replace
      className='bg-primary text-primary-foreground text-body flex h-[52px] w-full items-center justify-center rounded-full font-bold'
    >
      {t('payAheadFollow')}
    </Link>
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
