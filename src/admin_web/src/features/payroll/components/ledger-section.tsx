import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { type EmployeeView } from '@ninja/api/payroll'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { formatDay } from '@/lib/business-day'
import { useLocale, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { ErrorState } from '@/components/error-state'
import { Money } from '@/components/money'
import { useSummaryStep } from '@/components/summary-step'
import { MoneyInput } from '@/components/unit-input'
import { VoidDialog } from '@/components/void-dialog'
import { LEDGER_SOURCE, LEDGER_TYPE, ledgerTypeLabel, MANUAL_LEDGER_TYPES, readableDay } from '../format'
import { ledgerQueryOptions } from '../queries'
import { usePayrollActions } from '../use-payroll-actions'

/**
 * What the business owes this person, line by line, newest first, and a form
 * to key in an advance, a payment, a bonus or a deduction. Earnings only
 * ever come from a payslip. Each line says what it was, when, and why;
 * who keyed it in is not the owner's question.
 */
export function LedgerSection({
  employee,
  showBalance = true,
}: {
  employee: EmployeeView
  /** Off where the page already shows what they are owed */
  showBalance?: boolean
}) {
  const t = useT()
  const locale = useLocale()
  const employeeId = toNumber(employee.id)
  const ledger = useQuery(ledgerQueryOptions(employeeId))
  const { postLedgerEntry, voidLedgerEntry, isCorrecting, isPending } = usePayrollActions()
  const [voiding, setVoiding] = useState<number | null>(null)
  const summary = useSummaryStep()

  const [adding, setAdding] = useState(false)
  const [type, setType] = useState(String(LEDGER_TYPE.advance))
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(formatDay(new Date()))
  const [note, setNote] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    summary.ask({
      title: t('summaryLedgerTitle', { name: employee.name }),
      lines: [
        t('summaryLedgerLine', {
          what: ledgerTypeLabel(Number(type), t),
          amount: formatEgp(parseFloat(amount)),
          date: readableDay(date, locale, t),
        }),
      ],
      confirm: t('summaryLedgerConfirm'),
      run: async () => {
        await postLedgerEntry(employeeId, {
          type: Number(type),
          amount: parseFloat(amount),
          date,
          note: note.trim() || null,
        })
        setAdding(false)
        setAmount('')
        setNote('')
      },
    })
  }

  const balance = toNumber(ledger.data?.balance ?? employee.balance)

  return (
    <div className='space-y-3'>
      {summary.dialog}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        {showBalance ? (
          <div>
            <div className='text-muted-foreground text-xs'>{balance < 0 ? t('theyOwe') : t('owedToThem')}</div>
            <div className={cn('text-lg font-semibold tabular-nums', balance < 0 && 'text-destructive')}>
              {formatEgp(Math.abs(balance))}
            </div>
          </div>
        ) : (
          <span />
        )}
        {!adding && (
          <Button type='button' variant='outline' size='sm' onClick={() => setAdding(true)}>
            <Plus />
            {t('addLedgerEntry')}
          </Button>
        )}
      </div>

      {adding && (
        <form onSubmit={submit} className='bg-muted/40 space-y-3 rounded-lg border p-3'>
          <div className='grid gap-3 sm:grid-cols-3'>
            <div className='flex flex-col gap-1.5'>
              <Label>{t('type')}</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className='h-9 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_LEDGER_TYPES.map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {ledgerTypeLabel(value, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='ledger-amount'>{t('amount')}</Label>
              <MoneyInput
                id='ledger-amount'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='ledger-date'>{t('date')}</Label>
              <DatePicker id='ledger-date' value={date} onChange={setDate} disabled={(d) => d > new Date()} />
            </div>
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='ledger-note'>{t('note')}</Label>
            <Input
              id='ledger-note'
              value={note}
              placeholder={t('ledgerNoteHint')}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className='flex justify-end gap-2'>
            <Button type='button' variant='ghost' size='sm' onClick={() => setAdding(false)}>
              {t('cancel')}
            </Button>
            <Button type='submit' size='sm' disabled={isPending || !(parseFloat(amount) > 0)}>
              {isPending && <Spinner />}
              {t('post')}
            </Button>
          </div>
        </form>
      )}

      {ledger.isError ? (
        <ErrorState size='section' error={ledger.error} onRetry={ledger.refetch} />
      ) : ledger.isLoading ? (
        <Skeleton className='h-24' />
      ) : (ledger.data?.entries.length ?? 0) === 0 ? (
        <p className='text-muted-foreground text-sm'>{t('ledgerEmpty')}</p>
      ) : (
        <ul className='divide-border/60 divide-y text-sm'>
          {ledger.data!.entries.map((entry) => {
            const voided = entry.voidedAt != null
            // A voided line shows what it was, struck through; it counts for nothing
            const signed = voided
              ? toNumber(entry.amount) * (toNumber(entry.type) <= LEDGER_TYPE.bonus ? 1 : -1)
              : toNumber(entry.signed)
            const byHand = toNumber(entry.source) === LEDGER_SOURCE.manual
            return (
              <li key={String(entry.id)} className='flex items-start justify-between gap-3 py-2.5'>
                <div className='min-w-0'>
                  <div className={cn('font-medium', voided && 'text-muted-foreground line-through')}>
                    {ledgerTypeLabel(entry.type, t)}
                  </div>
                  <div className='text-muted-foreground mt-0.5 text-xs'>
                    {readableDay(entry.date, locale, t)}
                    {entry.note && ` · ${entry.note}`}
                    {toNumber(entry.source) === LEDGER_SOURCE.tillPayOut && ` · ${t('fromTill')}`}
                  </div>
                  {voided && (
                    <div className='text-destructive mt-0.5 text-xs'>
                      {t('voidedBecause', { reason: entry.voidReason ?? '' })}
                    </div>
                  )}
                </div>
                <div className='flex shrink-0 items-center gap-1'>
                  <Money
                    value={signed}
                    signed
                    className={cn((signed < 0 || voided) && 'text-muted-foreground', voided && 'line-through')}
                  />
                  {byHand && !voided && (
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='text-muted-foreground hover:text-destructive h-7 px-2'
                      onClick={() => setVoiding(toNumber(entry.id))}
                    >
                      {t('voidAction')}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <VoidDialog
        open={voiding != null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidLedgerEntryQuestion')}
        consequence={t('voidLedgerEntryConsequence')}
        confirmText={t('voidAction')}
        isLoading={isCorrecting}
        onVoid={(reason) => voidLedgerEntry(employeeId, voiding ?? 0, reason)}
      />
    </div>
  )
}
