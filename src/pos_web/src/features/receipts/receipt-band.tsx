import { ChevronDown } from 'lucide-react'
import type { TicketDetail } from '@ninja/api/sales'
import { useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { CORRECTABLE_TENDERS, type TenderFix } from '@/features/ticket/change-tender-dialog'

/**
 * The money, once: what the receipt came to and what went back of it, and how it was paid. One
 * payment says only its way; several say who and how much each. A cash, card or InstaPay payment
 * can be put right ([onFix]) until money has gone back against the bill.
 */
export function ReceiptBand({
  ticket,
  tenderLabel,
  when,
  onFix,
}: {
  ticket: TicketDetail
  tenderLabel: (tender: string | undefined) => string
  when: (iso: string | null | undefined) => string
  onFix: (fix: TenderFix) => void
}) {
  const t = useT()
  const money = useMoney()
  const total = toNumber(ticket.total)
  const payments = ticket.payments ?? []
  const paid = payments.reduce((sum, p) => sum + toNumber(p.amount), 0)
  const change = Math.max(0, paid - total)
  const refunds = ticket.refunds ?? []
  const refunded = toNumber(ticket.refundedTotal)
  const isVoided = ticket.status === 'Voided'
  const single = payments.length === 1
  return (
    <div className='bg-muted/40 flex shrink-0 items-center gap-4 border-b px-4 py-3 max-sm:flex-col max-sm:items-stretch'>
      <div className='min-w-0 flex-1'>
        <div className='text-muted-foreground type-label'>{t('total')}</div>
        <div className='type-figure'>{money(total)}</div>
        {refunded > 0 && (
          <div className='text-destructive type-detail font-semibold tabular-nums'>
            {t('refundedSoFar')} −{money(refunded)}
          </div>
        )}
      </div>
      {payments.length > 0 && (
        <div className='flex flex-col gap-1.5 sm:min-w-64'>
          {payments.map((payment, i) => {
            // A cash, card or InstaPay payment can be put right, until money has gone back against the bill
            const canFix =
              !isVoided &&
              payment.id != null &&
              refunds.length === 0 &&
              CORRECTABLE_TENDERS.includes(payment.tender ?? '')
            return (
              <div key={String(payment.id ?? i)}>
                <div className='flex items-center gap-3'>
                  <span className='text-muted-foreground type-detail min-w-0 flex-1 truncate'>
                    {single ? t('paidTag') : <bdi>{payment.customerName ?? ''}</bdi>}
                  </span>
                  {!single && <span className='type-body font-semibold tabular-nums'>{money(payment.amount)}</span>}
                  {canFix ? (
                    <Button
                      variant='outline'
                      className='h-11 gap-2 font-semibold'
                      aria-label={`${tenderLabel(payment.tender)}: ${t('changeTender')}`}
                      onClick={() =>
                        onFix({
                          paymentId: toNumber(payment.id),
                          tender: payment.tender ?? '',
                          amount: money(payment.amount),
                        })
                      }
                    >
                      {tenderLabel(payment.tender)}
                      <ChevronDown className='text-muted-foreground size-4' />
                    </Button>
                  ) : (
                    <span className='type-body font-semibold'>{tenderLabel(payment.tender)}</span>
                  )}
                </div>
                {payment.tenderChangedFrom && (
                  // Who changed it and when is the back office's to read; here, only that it was changed
                  <p
                    className='text-muted-foreground type-caption text-end'
                    title={t('tenderChangedFrom', {
                      from: tenderLabel(payment.tenderChangedFrom),
                      name: payment.tenderChangedBy ?? '',
                      time: when(payment.tenderChangedAt),
                    })}
                  >
                    {t('tenderWas', { from: tenderLabel(payment.tenderChangedFrom) })}
                  </p>
                )}
              </div>
            )
          })}
          {change > 0 && (
            <div className='text-muted-foreground type-detail flex justify-between gap-4 tabular-nums'>
              <span>{t('changeDue')}</span>
              <span>{money(change)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
