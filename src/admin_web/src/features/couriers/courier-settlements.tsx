import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type CourierPayoutView } from '@ninja/api/sales/types.gen'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { VoidDialog } from '@/components/void-dialog'
import { voidCourierPayoutMutation } from './api/mutations'
import { getCourierBalancesQueryKey, getCourierPayoutsQueryKey } from './api/queries'
import { refusal } from './index'

/**
 * The money settled with a courier company, newest first. A line keyed
 * wrong is voided with a reason: it stays, struck through, and no longer
 * counts in what is owed.
 */
export function CourierSettlements({ providerId, payouts }: { providerId: number; payouts: CourierPayoutView[] }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [voiding, setVoiding] = useState<number | null>(null)
  const voidPayout = useMutation({
    ...voidCourierPayoutMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getCourierBalancesQueryKey() })
      queryClient.invalidateQueries({ queryKey: allOf(getCourierPayoutsQueryKey) })
      toast.success(t('courierPaymentVoided'))
    },
    onError: (e) => toast.error(refusal(e) ?? t('somethingWentWrong')),
  })

  if (payouts.length === 0) return null

  return (
    <div className='space-y-2'>
      <h3 className='text-sm font-medium'>{t('courierPayments')}</h3>
      <ul className='divide-y rounded-lg border text-sm'>
        {payouts.map((p) => {
          const paid = toNumber(p.amount)
          const voided = p.voidedAt != null
          return (
            <li key={String(p.id)} className='flex items-center gap-3 px-3 py-2'>
              <span className='min-w-0 flex-1'>
                <span className={cn('block', voided && 'text-muted-foreground line-through')}>
                  {paid > 0 ? t('courierPaidUs') : t('wePaidCourier')}
                </span>
                <span className='text-muted-foreground block truncate text-xs'>
                  {p.paidOn}
                  {p.note ? ` · ${p.note}` : ''}
                </span>
                {voided && (
                  <span className='text-destructive block text-xs'>
                    {t('voidedBecause', { reason: p.voidReason ?? '' })}
                  </span>
                )}
              </span>
              <span className={cn('tabular-nums', voided && 'text-muted-foreground line-through')}>
                {formatEgp(Math.abs(paid))}
              </span>
              {!voided && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='text-muted-foreground hover:text-destructive h-7 px-2'
                  onClick={() => setVoiding(toNumber(p.id))}
                >
                  {t('voidAction')}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
      <VoidDialog
        open={voiding != null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidCourierPaymentQuestion')}
        consequence={t('voidCourierPaymentConsequence')}
        confirmText={t('voidAction')}
        isLoading={voidPayout.isPending}
        onVoid={(reason) => voidPayout.mutateAsync({ path: { providerId, payoutId: voiding ?? 0 }, body: { reason } })}
      />
    </div>
  )
}
