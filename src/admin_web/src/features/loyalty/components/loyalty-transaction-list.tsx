import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Clock, RefreshCw } from 'lucide-react'
import { type TranslationKey, useLocale, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { VoidDialog } from '@/components/void-dialog'
import { When } from '@/components/when'
import { useVoidAdjustment } from '../hooks/use-loyalty'
import type { PointsTransaction } from '../types'

interface LoyaltyTransactionListProps {
  transactions: PointsTransaction[] | undefined
  isLoading: boolean
  /** Whose card this is: given, an adjustment keyed by hand offers Void */
  userId?: string
}

function getTransactionIcon(type: string, points: number) {
  if (type === 'adjustment') {
    return <RefreshCw className='h-4 w-4 text-blue-500' />
  }
  if (points > 0) {
    return <ArrowUpRight className='h-4 w-4 text-green-500' />
  }
  return <ArrowDownRight className='h-4 w-4 text-red-500' />
}

const transactionLabelKeys: Record<string, TranslationKey> = {
  earn: 'transactionTypeEarned',
  redeem: 'transactionTypeRedemption',
  adjustment: 'transactionTypeAdjustment',
  purchase: 'transactionTypePurchase',
  bonus: 'transactionTypeBonus',
  promotion: 'transactionTypePromotion',
  referral: 'transactionTypeReferral',
}

export function LoyaltyTransactionList({ transactions, isLoading, userId }: LoyaltyTransactionListProps) {
  const t = useT()
  const locale = useLocale()
  const [voiding, setVoiding] = useState<number | null>(null)
  const voidAdjustment = useVoidAdjustment(userId ?? '')

  const getTransactionLabel = (type: string): string => {
    const key = transactionLabelKeys[type]
    return key ? t(key) : type
  }

  if (isLoading) {
    return (
      <div className='space-y-3'>
        <h4 className='text-sm font-medium'>{t('history')}</h4>
        <div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className='flex items-center gap-3 border-b py-2.5 last:border-b-0'>
              <Skeleton className='h-8 w-8 rounded-full' />
              <div className='flex-1 space-y-1'>
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-3 w-32' />
              </div>
              <Skeleton className='h-4 w-16' />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!transactions || transactions.length === 0) {
    return (
      <div className='space-y-3'>
        <h4 className='text-sm font-medium'>{t('history')}</h4>
        <div className='text-muted-foreground flex flex-col items-center gap-2 rounded-lg border border-dashed p-6'>
          <Clock className='h-8 w-8' />
          <p className='text-sm'>{t('noTransactionsYet')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-3'>
      <h4 className='text-sm font-medium'>{t('history')}</h4>
      <ScrollArea className='h-[300px]'>
        {/* One list, rows split by a hairline, as the place's past stays are */}
        <div className='pe-4'>
          {transactions.map((transaction) => {
            const voided = transaction.voidedAt != null
            const voidable = !!userId && !voided && transaction.type === 'adjustment' && !transaction.referenceId
            return (
              <div key={transaction.id} className='flex items-center gap-3 border-b py-2.5 last:border-b-0'>
                <div className='bg-muted flex h-8 w-8 items-center justify-center rounded-full'>
                  {getTransactionIcon(transaction.type, transaction.points)}
                </div>
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center gap-2'>
                    <span className={cn('text-sm font-medium', voided && 'text-muted-foreground line-through')}>
                      {getTransactionLabel(transaction.type)}
                    </span>
                  </div>
                  {transaction.description && (
                    <p className='text-muted-foreground truncate text-xs'>
                      {transaction.description}
                      {transaction.createdBy ? ` · ${transaction.createdBy}` : ''}
                    </p>
                  )}
                  {voided && (
                    <p className='text-destructive text-xs'>
                      {t('voidedBecause', { reason: transaction.voidReason ?? '' })}
                    </p>
                  )}
                </div>
                <div className='text-end'>
                  <span
                    className={cn(
                      'text-sm font-medium tabular-nums',
                      voided
                        ? 'text-muted-foreground line-through'
                        : transaction.points > 0
                          ? 'text-green-600'
                          : 'text-red-600'
                    )}
                  >
                    {transaction.points > 0 ? '+' : ''}
                    {transaction.points.toLocaleString(locale)}
                  </span>
                  <When value={transaction.createdAt} className='text-muted-foreground block text-xs' />
                </div>
                {voidable && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    className='text-muted-foreground hover:text-destructive h-7 px-2'
                    onClick={() => setVoiding(transaction.id)}
                  >
                    {t('voidAction')}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </ScrollArea>
      <VoidDialog
        open={voiding != null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidAdjustmentQuestion')}
        consequence={t('voidAdjustmentConsequence')}
        isLoading={voidAdjustment.isPending}
        onVoid={(reason) => voidAdjustment.mutateAsync({ id: voiding ?? 0, reason })}
      />
    </div>
  )
}
