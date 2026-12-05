import { Loader2, Smartphone, X } from 'lucide-react'
import type { TicketLineView } from '@ninja/api/sales/types.gen'
import { Button } from '@ninja/ui/button'
import { useLocalized, useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { PAID_DIM, PaidTag } from './bill-lines'
import type { AccountHolder } from './model/settle'
import { useTenderLabel, type PendingPayment } from './settle-parts'

/** What is being paid: the lines, what guests paid online, whose rounds, and the payments taken so far */
export function WhatPaid({
  lines,
  online,
  due,
  unnamed,
  holders,
  onName,
  naming,
  payments,
  onRemove,
  busy,
}: {
  /** The bill's lines, when the page shows them (wide); null otherwise */
  lines: TicketLineView[] | null
  online: { paid: number; pending: boolean; pendingPayer: string | null }
  due: number
  /** Rounds named for nobody, asked about on a bill with more than one tab; empty otherwise */
  unnamed: TicketLineView[]
  holders: AccountHolder[]
  onName: (lineId: number, holder: AccountHolder) => void
  naming: boolean
  payments: PendingPayment[]
  onRemove: (index: number) => void
  busy: boolean
}) {
  const t = useT()
  const localized = useLocalized()
  const money = useMoney()
  const tenderLabel = useTenderLabel()
  // One count column for the whole list, as wide as its widest count: a room's hours
  // (1.25×) are wider than a whole count, and the names still start in one line
  const countWidth = `max(2.5rem, ${Math.max(...(lines ?? []).map((line) => `${toNumber(line.qty)}×`.length), 0) + 1}ch)`
  return (
    <div className='flex flex-col gap-4'>
      {lines && lines.length > 0 && (
        <div className='divide-y'>
          {lines.map((line) => (
            <div key={String(line.id)} className='flex items-start gap-3 py-2 text-base'>
              <span
                style={{ width: countWidth }}
                className={cn('text-muted-foreground shrink-0 whitespace-nowrap tabular-nums', line.paid && PAID_DIM)}
              >
                {toNumber(line.qty)}×
              </span>
              <span className={cn('min-w-0 flex-1', line.paid && PAID_DIM)}>
                <span className='line-clamp-2'>{localized(line.description)}</span>
                {line.customerName && (
                  <span className='text-muted-foreground block truncate text-sm'>{line.customerName}</span>
                )}
              </span>
              {/* Taken earlier as a part payment: on the bill, not in what is due now */}
              {line.paid && <PaidTag />}
              <span className={cn('shrink-0 tabular-nums', line.paid && PAID_DIM)}>{money(toNumber(line.total))}</span>
            </div>
          ))}
        </div>
      )}

      {/* Guests paid part of it online: the till takes only what is due */}
      {(online.paid > 0 || online.pending) && (
        <div className='grid gap-1 rounded-lg bg-emerald-500/10 p-3 text-sm'>
          {online.paid > 0 && (
            <div className='flex items-center justify-between gap-4'>
              <span className='flex items-center gap-2'>
                <Smartphone className='size-4' />
                {t('paidOnlineTotal')}
              </span>
              <span className='font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                −{money(online.paid)}
              </span>
            </div>
          )}
          <div className='flex items-center justify-between gap-4 text-base'>
            <span className='font-medium'>{t('amountDue')}</span>
            <span className='font-bold tabular-nums'>{money(due)}</span>
          </div>
          {online.pending && (
            <div className='flex items-center gap-2 rounded-md bg-amber-500/10 px-3 py-2 text-amber-700 dark:text-amber-400'>
              <Loader2 className='size-4 animate-spin' />
              {online.pendingPayer ? t('payingOnlineNamed', { name: online.pendingPayer }) : t('payingOnline')}
            </div>
          )}
        </div>
      )}

      {/* A round named for nobody: whose is it? A tap names it; ignoring it is fine */}
      {unnamed.length > 0 && (
        <div className='grid gap-2 rounded-lg border p-3'>
          <p className='text-muted-foreground text-sm'>{t('whoseRounds')}</p>
          {unnamed.map((line) => (
            <div key={String(line.id)} className='flex flex-wrap items-center gap-2'>
              <span className='min-w-0 flex-1 truncate text-sm'>
                {localized(line.description)} · {money(toNumber(line.total))}
              </span>
              {holders.map((holder) => (
                <Button
                  key={holder.id}
                  variant='outline'
                  className='h-10'
                  disabled={naming}
                  onClick={() => onName(toNumber(line.id), holder)}
                >
                  {holder.name || t('customer')}
                </Button>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className='grid gap-2'>
        <h2 className='text-muted-foreground text-sm font-semibold tracking-wide uppercase'>{t('payments')}</h2>
        {payments.length > 0 ? (
          payments.map((payment, index) => (
            <div
              key={index}
              className='bg-accent/50 flex min-h-12 items-center justify-between gap-2 rounded-lg ps-3 pe-1'
            >
              <span className='min-w-0 flex-1 truncate text-base'>
                {tenderLabel(payment.tenderName)}
                {payment.customerName && ` · ${payment.customerName}`}
              </span>
              <span className='font-semibold whitespace-nowrap tabular-nums'>{money(payment.amount)}</span>
              <Button variant='ghost' size='icon' className='size-10' disabled={busy} onClick={() => onRemove(index)}>
                <X className='size-4' />
              </Button>
            </div>
          ))
        ) : (
          <p className='text-muted-foreground py-3 text-sm'>{t('noPaymentsYet')}</p>
        )}
      </div>
    </div>
  )
}
