import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { accountsKey } from '@/api/keys'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { VoidDialog } from '@/components/void-dialog'
import { When } from '@/components/when'
import {
  AddChargeDialog,
  RecordPaymentDialog,
  accountsService,
  type AccountTransaction,
} from '@/features/accounts/public'
import { formatEgp } from '@/features/orders/public'
import { type Customer } from '../types'
import { Pane } from './customer-panel-parts'

// The tab's latest lines shown before the rest is asked for
const LEDGER_LINES = 6

/** The tab: balance as the hero, charge or pay, then the ledger, newest first */
export function TabSection({ customer }: { customer: Customer }) {
  const t = useT()
  const [chargeOpen, setChargeOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [wholeLedger, setWholeLedger] = useState(false)
  const [voiding, setVoiding] = useState<AccountTransaction | null>(null)
  const [isVoiding, setIsVoiding] = useState(false)
  const queryClient = useQueryClient()

  // A charge or payment keyed by hand against the wrong customer, or for the wrong amount
  const voidLine = async (reason: string) => {
    if (!voiding) return
    setIsVoiding(true)
    try {
      await accountsService.voidTransaction(customer.id, voiding.id, reason)
      queryClient.invalidateQueries({ queryKey: accountsKey() })
      toast.success(t('tabLineVoided'))
    } catch (error) {
      toast.error(t('failedToVoidTabLine'))
      throw error
    } finally {
      setIsVoiding(false)
    }
  }

  // Keyed under 'accounts' so the charge/payment dialogs' invalidation hits it
  const account = useQuery({
    queryKey: accountsKey('detail', customer.id),
    queryFn: () => accountsService.getAccount(customer.id),
  })
  const balance = account.data?.balance ?? 0

  // Newest first
  const ledger = useMemo(
    () =>
      [...(account.data?.transactions ?? [])].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [account.data]
  )

  const label = (tx: AccountTransaction) => {
    if (tx.source === 'posReceipt' && tx.sourceNumber != null) return t('posReceipt', { number: tx.sourceNumber })
    if (tx.source === 'posCreditNote' && tx.sourceNumber != null) return t('posCreditNote', { number: tx.sourceNumber })
    if (tx.source === 'posTabPayment' && tx.sourceNumber != null) return t('posTabPayment', { number: tx.sourceNumber })
    return tx.description || (tx.type === 'charge' ? t('charge') : t('payment'))
  }

  return (
    <Pane
      actions={
        <>
          {account.data && (
            <Button size='sm' onClick={() => setPaymentOpen(true)}>
              {t('recordPayment')}
            </Button>
          )}
          <Button size='sm' variant='ghost' className='text-muted-foreground' onClick={() => setChargeOpen(true)}>
            {t('addCharge')}
          </Button>
        </>
      }
      standing={
        account.isLoading ? (
          <Skeleton className='h-9 w-40' />
        ) : (
          <div className='flex flex-wrap items-baseline gap-x-2'>
            <span
              className={cn(
                'text-2xl font-semibold tracking-tight tabular-nums',
                balance > 0 && 'text-destructive',
                balance < 0 && 'text-success'
              )}
            >
              {formatEgp(Math.abs(balance))}
            </span>
            <span className='text-muted-foreground text-sm'>
              {balance > 0 ? t('owedByCustomer') : balance < 0 ? t('customerCredit') : t('settled')}
            </span>
          </div>
        )
      }
    >
      {ledger.length > 0 && (
        <ul className='divide-y text-sm'>
          {(wholeLedger ? ledger : ledger.slice(0, LEDGER_LINES)).map((tx) => (
            <li key={tx.id} className='flex items-center gap-3 py-2'>
              <When value={tx.createdAt} className='text-muted-foreground w-24 shrink-0 text-xs' />
              <span className='min-w-0 flex-1'>
                <span className={cn('block truncate', tx.voidedAt && 'text-muted-foreground line-through')}>
                  {label(tx)}
                </span>
                {tx.voidedAt && (
                  <span className='text-destructive block truncate text-xs'>
                    {t('voidedBecause', { reason: tx.voidReason ?? '' })}
                  </span>
                )}
              </span>
              <span className={cn('shrink-0 tabular-nums', tx.voidedAt && 'text-muted-foreground line-through')}>
                {tx.type === 'charge' ? '+' : '−'}
                {formatEgp(tx.amount)}
              </span>
              {(tx.source ?? 'manual') === 'manual' && !tx.voidedAt && (
                <Button
                  variant='ghost'
                  size='sm'
                  className='text-muted-foreground hover:text-destructive h-7 shrink-0 px-2'
                  onClick={() => setVoiding(tx)}
                >
                  {t('voidAction')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!wholeLedger && ledger.length > LEDGER_LINES && (
        <Button variant='link' size='sm' className='h-auto p-0' onClick={() => setWholeLedger(true)}>
          {t('viewAll')}
        </Button>
      )}

      <VoidDialog
        open={voiding != null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidTabLineQuestion')}
        consequence={t('voidTabLineConsequence')}
        confirmText={t('voidAction')}
        isLoading={isVoiding}
        onVoid={voidLine}
      />

      <AddChargeDialog
        open={chargeOpen}
        onOpenChange={setChargeOpen}
        customer={{
          id: customer.id,
          username: customer.username ?? '',
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email,
          enabled: customer.enabled,
          createdTimestamp: customer.createdTimestamp ?? 0,
        }}
      />
      {account.data && (
        <RecordPaymentDialog
          open={paymentOpen}
          onOpenChange={setPaymentOpen}
          account={{
            id: account.data.id,
            customerId: account.data.customerId,
            customerName: account.data.customerName,
            balance: account.data.balance,
            updatedAt: account.data.updatedAt,
          }}
        />
      )}
    </Pane>
  )
}
