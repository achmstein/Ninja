import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type CourierProviderView, type CourierTestJobView } from '@ninja/api/ordering/types.gen'
import { type CourierBalanceView } from '@ninja/api/sales/types.gen'
import { Input } from '@ninja/ui/input'
import { allOf } from '@ninja/web-core/query-keys'
import { useT, type TranslationKey } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ErrorState } from '@/components/error-state'
import { When } from '@/components/when'
import { sendCourierTestJobMutation, addCourierPayoutMutation } from './api/mutations'
import {
  getCourierBalancesQueryKey,
  getCourierCallsOptions,
  getCourierJobsOptions,
  getCourierPayoutsOptions,
  getCourierPayoutsQueryKey,
} from './api/queries'
import { BalanceWords, outcomeKey, refusal } from './index'

/**
 * Trying a connection: a test job sent to the company's system (marked test,
 * nothing to deliver) and what it answered, then the company's recent status
 * calls and how each was answered. A wrong secret or a clock off shows as 401.
 */
export function CourierTestKit({ providerId }: { providerId: number }) {
  const t = useT()
  const path = { providerId }
  const calls = useQuery(getCourierCallsOptions({ path }))
  const [result, setResult] = useState<CourierTestJobView | null>(null)
  const test = useMutation({
    ...sendCourierTestJobMutation(),
    onSuccess: setResult,
    onError: (e) => toast.error(refusal(e) ?? t('somethingWentWrong')),
  })
  const rows = calls.data ?? []

  return (
    <div className='space-y-3 border-t pt-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='text-sm font-medium'>{t('courierTestTitle')}</span>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={test.isPending}
          onClick={() => test.mutate({ path })}
        >
          {test.isPending && <Spinner />}
          {t('courierTestSend')}
        </Button>
      </div>
      <p className='text-muted-foreground text-sm'>{t('courierTestHint')}</p>
      {result && (
        <div
          className={cn(
            'rounded-md border px-3 py-2 text-sm',
            result.taken ? 'border-success/40' : 'border-destructive/40'
          )}
        >
          <p className='font-medium'>
            {result.taken
              ? t('courierTestTaken', {
                  job: result.jobId ?? '',
                  ms: toNumber(result.elapsedMs),
                })
              : result.statusCode != null
                ? t('courierTestRefused', {
                    code: toNumber(result.statusCode),
                  })
                : t('courierTestNoAnswer')}
          </p>
          {result.taken && (
            <p className='text-muted-foreground text-xs'>
              {t(result.cancelled ? 'courierTestCancelled' : 'courierTestNotCancelled')}
            </p>
          )}
          {result.detail && (
            <pre dir='ltr' className='text-muted-foreground mt-1 text-xs break-all whitespace-pre-wrap'>
              {result.detail}
            </pre>
          )}
        </div>
      )}

      <div className='flex items-center justify-between gap-2 pt-1'>
        <span className='text-sm font-medium'>{t('courierCallsTitle')}</span>
        <Button type='button' variant='ghost' size='sm' disabled={calls.isFetching} onClick={() => calls.refetch()}>
          {calls.isFetching && <Spinner />}
          {t('courierCallsRefresh')}
        </Button>
      </div>
      {calls.isError ? (
        <ErrorState error={calls.error} onRetry={calls.refetch} />
      ) : rows.length === 0 ? (
        <p className='text-muted-foreground text-sm'>{t('courierCallsNone')}</p>
      ) : (
        <ul className='divide-y rounded-md border text-sm'>
          {rows.map((call, i) => {
            const result = toNumber(call.result)
            return (
              <li key={i} className='flex items-start gap-3 px-3 py-2'>
                <span
                  className={cn(
                    'w-10 shrink-0 font-mono text-xs tabular-nums',
                    result < 300 ? 'text-success' : 'text-destructive'
                  )}
                >
                  {result}
                </span>
                <span className='min-w-0 flex-1'>
                  <span className='block truncate' dir='ltr'>
                    {[
                      call.status,
                      call.orderId != null ? `#${toNumber(call.orderId)}` : null,
                      call.sequence != null ? `seq ${toNumber(call.sequence)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </span>
                  {call.detail && <span className='text-muted-foreground block text-xs break-all'>{call.detail}</span>}
                </span>
                <When value={call.receivedAt} className='text-muted-foreground shrink-0 text-xs' />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** The money with one company: the figures, money settled either way, its deliveries and payments */
export function CourierAccount({
  provider,
  balance,
}: {
  provider: CourierProviderView
  balance: CourierBalanceView | undefined
}) {
  const t = useT()
  const queryClient = useQueryClient()
  const providerId = toNumber(provider.id)
  const jobs = useQuery(
    getCourierJobsOptions({
      path: { providerId },
      query: { pageSize: 25 },
    })
  )
  const payouts = useQuery(getCourierPayoutsOptions({ path: { providerId } }))
  const [direction, setDirection] = useState<'in' | 'out'>('in')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const pay = useMutation({
    ...addCourierPayoutMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: getCourierBalancesQueryKey(),
      })
      queryClient.invalidateQueries({
        queryKey: allOf(getCourierPayoutsQueryKey),
      })
      setAmount('')
      setNote('')
      toast.success(t('courierPaymentRecorded'))
    },
    onError: () => toast.error(t('somethingWentWrong')),
  })
  const value = Number(amount.replace(',', '.'))
  const valueOk = amount.trim() !== '' && Number.isFinite(value) && value > 0
  const owed = toNumber(balance?.balance)

  const figures: [TranslationKey, number][] = [
    ['courierCollected', toNumber(balance?.collected)],
    ['courierFees', toNumber(balance?.fees)],
    ['courierSettled', toNumber(balance?.settled)],
  ]

  return (
    <div className='space-y-5'>
      <dl className='grid grid-cols-3 gap-3'>
        {figures.map(([label, figure]) => (
          <div key={label} className='rounded-lg border p-3'>
            <dt className='text-muted-foreground text-xs'>{t(label)}</dt>
            <dd className='font-semibold tabular-nums'>{formatEgp(figure)}</dd>
          </div>
        ))}
      </dl>
      <div className='flex items-center justify-between rounded-lg border p-3'>
        <BalanceWords balance={owed} />
        <span className='text-lg font-semibold tabular-nums'>{formatEgp(Math.abs(owed))}</span>
      </div>
      {toNumber(balance?.shortDeliveries) > 0 && (
        <p className='text-warning text-sm'>
          {t('courierShortDeliveries', {
            count: toNumber(balance?.shortDeliveries),
          })}
        </p>
      )}

      {/* Money settled with the company: what it paid the business, or what the business paid it */}
      <form
        className='space-y-3 rounded-lg border p-3'
        onSubmit={(e) => {
          e.preventDefault()
          if (!valueOk) return
          pay.mutate({
            path: { providerId },
            body: {
              amount: direction === 'in' ? value : -value,
              provider: provider.name ?? '',
              note: note.trim() || null,
            },
          })
        }}
      >
        <span className='text-sm font-medium'>{t('courierRecordPayment')}</span>
        <div className='grid grid-cols-2 gap-2'>
          <Button type='button' variant={direction === 'in' ? 'default' : 'outline'} onClick={() => setDirection('in')}>
            {t('courierPaidUs')}
          </Button>
          <Button
            type='button'
            variant={direction === 'out' ? 'default' : 'outline'}
            onClick={() => setDirection('out')}
          >
            {t('wePaidCourier')}
          </Button>
        </div>
        <div className='grid gap-2 sm:grid-cols-2'>
          <Input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode='decimal'
            dir='ltr'
            placeholder={t('amount')}
            aria-label={t('amount')}
            className='tabular-nums'
          />
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder={t('note')}
            aria-label={t('note')}
          />
        </div>
        <Button type='submit' disabled={!valueOk || pay.isPending}>
          {pay.isPending && <Spinner />}
          {t('courierRecordPayment')}
        </Button>
      </form>

      <div className='space-y-2'>
        <h3 className='text-sm font-medium'>{t('courierRecentDeliveries')}</h3>
        {jobs.isLoading ? (
          <Skeleton className='h-24' />
        ) : (jobs.data?.items ?? []).length === 0 ? (
          <p className='text-muted-foreground text-sm'>{t('courierNoDeliveries')}</p>
        ) : (
          <ul className='divide-y rounded-lg border text-sm'>
            {(jobs.data?.items ?? []).map((job) => (
              <li key={String(job.orderId)} className='flex items-center gap-3 px-3 py-2'>
                <span className='min-w-0 flex-1'>
                  <span className='block font-medium tabular-nums'>
                    {t('orderNumber', { id: toNumber(job.orderId) })}
                  </span>
                  <span className='text-muted-foreground block text-xs'>
                    {job.outcome && outcomeKey[job.outcome] ? t(outcomeKey[job.outcome]) : job.outcome}
                    {' · '}
                    <When value={job.at} />
                  </span>
                </span>
                <span className='text-end tabular-nums'>
                  <span className='block'>{formatEgp(toNumber(job.collected))}</span>
                  <span className='text-muted-foreground block text-xs'>
                    {t('courierFeeShort', {
                      amount: formatEgp(toNumber(job.fee)),
                    })}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {(payouts.data ?? []).length > 0 && (
        <div className='space-y-2'>
          <h3 className='text-sm font-medium'>{t('courierPayments')}</h3>
          <ul className='divide-y rounded-lg border text-sm'>
            {(payouts.data ?? []).map((p) => {
              const paid = toNumber(p.amount)
              return (
                <li key={String(p.id)} className='flex items-center gap-3 px-3 py-2'>
                  <span className='min-w-0 flex-1'>
                    <span className='block'>{paid > 0 ? t('courierPaidUs') : t('wePaidCourier')}</span>
                    <span className='text-muted-foreground block truncate text-xs'>
                      {p.paidOn}
                      {p.note ? ` · ${p.note}` : ''}
                    </span>
                  </span>
                  <span className='tabular-nums'>{formatEgp(Math.abs(paid))}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
