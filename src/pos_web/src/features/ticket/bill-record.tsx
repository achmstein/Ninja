import { Ban } from 'lucide-react'
import type { TicketDetail } from '@ninja/api/sales'
import { useLocale, useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { CORRECTABLE_TENDERS, type TenderFix } from './change-tender-dialog'
import { tenderLabelKey } from './tenders'

/** The bill's record once it is done with: why it was voided, how it was paid, what went back */

const when = (locale: string, iso: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

/** A voided ticket keeps its lines for the record but loses every action: what remains is the audit trail */
export function VoidedRecord({ ticket }: { ticket: TicketDetail }) {
  const t = useT()
  const locale = useLocale()
  return (
    <div className='type-body mt-4 divide-y rounded-lg border'>
      <div className='text-destructive flex items-center gap-2 px-3 py-2 font-semibold'>
        <Ban className='size-5' />
        {t('voidedBadge')}
      </div>
      {ticket.voidReason && (
        <div className='flex items-baseline justify-between gap-4 px-3 py-2'>
          <span className='text-muted-foreground'>{t('reason')}</span>
          <span className='text-end'>{ticket.voidReason}</span>
        </div>
      )}
      {(ticket.voidedBy || ticket.voidedAt) && (
        <div className='flex items-baseline justify-between gap-4 px-3 py-2'>
          <span className='text-muted-foreground'>{t('voidedBy')}</span>
          <span className='text-end tabular-nums'>
            {[ticket.voidedBy, ticket.voidedAt && when(locale, ticket.voidedAt)].filter(Boolean).join(' · ')}
          </span>
        </div>
      )}
    </div>
  )
}

/**
 * How a paid bill was paid; a cash, card or InstaPay payment can be put right while the
 * shift is open (Cash pressed, InstaPay sent), as long as nothing went back yet
 */
export function PaidPayments({ ticket, onFix }: { ticket: TicketDetail; onFix: (fix: TenderFix) => void }) {
  const t = useT()
  const money = useMoney()
  const locale = useLocale()
  return (
    <div className='mt-4 flex flex-col gap-2'>
      <h2 className='text-muted-foreground type-label'>{t('paymentsTitle')}</h2>
      <div className='divide-y rounded-lg border'>
        {(ticket.payments ?? []).map((payment, i) => (
          <div key={String(payment.id ?? i)} className='flex flex-col gap-0.5 px-3 py-2'>
            <div className='flex items-center justify-between gap-4'>
              <span className='font-medium'>
                {[t(tenderLabelKey[payment.tender ?? ''] ?? 'cash'), payment.customerName].filter(Boolean).join(' · ')}
              </span>
              <div className='flex items-center gap-2'>
                <span className='font-semibold tabular-nums'>{money(payment.amount)}</span>
                {payment.id != null &&
                  (ticket.refunds?.length ?? 0) === 0 &&
                  CORRECTABLE_TENDERS.includes(payment.tender ?? '') && (
                    <Button
                      size='sm'
                      variant='ghost'
                      onClick={() =>
                        onFix({
                          paymentId: toNumber(payment.id),
                          tender: payment.tender ?? '',
                          amount: money(payment.amount),
                        })
                      }
                    >
                      {t('changeTender')}
                    </Button>
                  )}
              </div>
            </div>
            {payment.tenderChangedFrom && (
              <p className='text-muted-foreground type-caption tabular-nums'>
                {t('tenderChangedFrom', {
                  from: t(tenderLabelKey[payment.tenderChangedFrom] ?? 'cash'),
                  name: payment.tenderChangedBy ?? '',
                  time: payment.tenderChangedAt ? when(locale, payment.tenderChangedAt) : '',
                })}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Credit notes: money that went back, each with its reason */
export function CreditNotes({ ticket }: { ticket: TicketDetail }) {
  const t = useT()
  const money = useMoney()
  const locale = useLocale()
  return (
    <div className='mt-4 flex flex-col gap-2'>
      <h2 className='text-muted-foreground type-label'>{t('refundsTitle')}</h2>
      <div className='divide-y rounded-lg border'>
        {(ticket.refunds ?? []).map((refund) => (
          <div key={String(refund.id)} className='flex flex-col gap-0.5 px-3 py-2'>
            <div className='flex items-baseline justify-between gap-4'>
              <span className='font-medium'>{t('creditNote', { number: toNumber(refund.number) })}</span>
              <span className='text-destructive font-semibold tabular-nums'>−{money(refund.amount)}</span>
            </div>
            <p className='type-detail'>{refund.reason}</p>
            <p className='text-muted-foreground type-caption tabular-nums'>
              {[
                refund.tender === 'Account' ? t('account') : t('cash'),
                refund.customerName,
                refund.refundedBy,
                refund.refundedAt && when(locale, refund.refundedAt),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
