import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Banknote, RefreshCw, Trash2, Undo2 } from 'lucide-react'
import { type PayslipView } from '@ninja/api/payroll'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useLocale, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EntityAvatar } from '@/components/entity-avatar'
import { EntitySheet } from '@/components/entity-sheet'
import { InfoTip } from '@/components/info-tip'
import { Money } from '@/components/money'
import { RowActions } from '@/components/row-actions'
import { MoneyInput } from '@/components/unit-input'
import { VoidDialog } from '@/components/void-dialog'
import { LEDGER_SOURCE, LEDGER_TYPE, PAY_SCHEME, payslipState, readableDay } from './format'
import { PayslipChip } from './payslips'
import { ledgerQueryOptions } from './queries'
import { usePayrollActions } from './use-payroll-actions'

/** One line of the breakdown: what it is in words, a quiet detail, the amount */
function Line({
  label,
  detail,
  value,
  children,
}: {
  label: ReactNode
  detail?: ReactNode
  /** Signed: what adds to their pay is positive, what comes off negative */
  value: number
  /** The dated entries behind it */
  children?: ReactNode
}) {
  return (
    <li className='py-2.5'>
      <div className='flex items-start justify-between gap-4'>
        <div className='min-w-0'>
          <div className='text-sm'>{label}</div>
          {detail && <div className='text-muted-foreground mt-0.5 text-xs'>{detail}</div>}
        </div>
        <Money value={value} signed className={cn('text-sm', value < 0 && 'text-muted-foreground')} />
      </div>
      {children}
    </li>
  )
}

export function PayslipSheet({
  payslip,
  job,
  monthLabel,
  busy,
  onClose,
  onPay,
  onRefresh,
  onDelete,
}: {
  payslip: PayslipView | null
  job: string | null
  monthLabel: string
  busy: boolean
  onClose: () => void
  onPay: () => void
  onRefresh: () => void
  onDelete: () => void
}) {
  const t = useT()
  const p = payslip
  const state = p ? payslipState(p) : 'nothing'
  const draft = p !== null && state !== 'paid'
  const remaining = toNumber(p?.remaining)
  const { unpayPayslip, isCorrecting } = usePayrollActions()
  const [undoing, setUndoing] = useState(false)

  return (
    <>
      <EntitySheet
        open={p !== null}
        onOpenChange={(next) => !next && onClose()}
        title={
          p ? (
            <span className='flex items-center gap-3'>
              <EntityAvatar name={p.employeeName ?? ''} />
              {p.employeeName}
            </span>
          ) : (
            '…'
          )
        }
        subtitle={job ? `${job} · ${monthLabel}` : monthLabel}
        status={p ? <PayslipChip payslip={p} /> : undefined}
        headerAction={
          draft ? (
            <RowActions
              actions={[
                {
                  label: t('refreshPayslip'),
                  icon: RefreshCw,
                  disabled: busy,
                  onSelect: onRefresh,
                },
                {
                  label: t('deletePayslip'),
                  icon: Trash2,
                  destructive: true,
                  disabled: busy,
                  onSelect: onDelete,
                },
              ]}
            />
          ) : p !== null && state === 'paid' ? (
            <RowActions
              actions={[
                {
                  label: t('undoPayment'),
                  icon: Undo2,
                  destructive: true,
                  disabled: busy,
                  onSelect: () => setUndoing(true),
                },
              ]}
            />
          ) : undefined
        }
        actions={
          draft ? (
            <Button onClick={onPay} disabled={busy}>
              <Banknote />
              {remaining > 0 ? t('payAmountAction', { amount: formatEgp(remaining) }) : t('markPaidAction')}
            </Button>
          ) : undefined
        }
      >
        {p && <PayslipBreakdown payslip={p} />}
      </EntitySheet>

      <VoidDialog
        open={undoing}
        onOpenChange={setUndoing}
        title={t('undoPaymentQuestion')}
        consequence={t('undoPaymentConsequence')}
        confirmText={t('undoPayment')}
        isLoading={isCorrecting}
        onVoid={(reason) => unpayPayslip(toNumber(p?.id), reason)}
      />
    </>
  )
}

function PayslipBreakdown({ payslip: p }: { payslip: PayslipView }) {
  const t = useT()
  const locale = useLocale()
  const state = payslipState(p)
  const n = (value: number | string | null | undefined) => toNumber(value)

  // The dated advances, payments, bonuses and deductions behind the month's
  // totals, read from the person's account
  const ledger = useQuery(ledgerQueryOptions(n(p.employeeId)))
  const inMonth = (ledger.data?.entries ?? []).filter(
    (e) => e.date >= p.periodStart && e.date <= p.periodEnd && n(e.source) !== LEDGER_SOURCE.payslip
  )
  /** The entries of a kind, shown only when they add up to the payslip's figure */
  const entriesOf = (type: number, total: number | string) => {
    const entries = inMonth.filter((e) => n(e.type) === type)
    const sum = entries.reduce((s, e) => s + n(e.amount), 0)
    if (entries.length === 0 || Math.abs(sum - n(total)) > 0.005) return null
    return (
      <ul className='text-muted-foreground mt-1.5 space-y-1 border-s ps-3 text-xs'>
        {entries.map((e) => (
          <li key={String(e.id)} className='flex justify-between gap-4'>
            <span className='min-w-0 truncate'>
              {readableDay(e.date, locale, t)}
              {e.note && ` · ${e.note}`}
              {n(e.source) === LEDGER_SOURCE.tillPayOut && ` · ${t('fromTill')}`}
            </span>
            <span className='shrink-0 tabular-nums'>{formatEgp(e.amount)}</span>
          </li>
        ))}
      </ul>
    )
  }

  const daily = n(p.scheme) === PAY_SCHEME.daily
  const paidDays = n(p.daysWorked) + n(p.paidOffDays)
  const baseLabel = p.termsChangedOn
    ? t('basePayChanged', { date: readableDay(p.termsChangedOn, locale, t) })
    : daily
      ? t('basePayDays', { count: paidDays, rate: formatEgp(p.rate) })
      : t('basePayMonthly')

  const headline =
    state === 'paid'
      ? t('payslipPaidLine', {
          date: p.paidAt ? readableDay(p.paidAt, locale, t) : '',
        })
      : state === 'owes'
        ? t('theyOwe')
        : t('payslipTotalLine')
  const headlineAmount = state === 'paid' ? n(p.paidAmount ?? p.remaining) : Math.abs(n(p.remaining))

  return (
    <>
      <div>
        <div className='text-muted-foreground text-sm'>{headline}</div>
        <div
          className={cn(
            'mt-1 text-3xl font-semibold tracking-tight tabular-nums',
            state === 'owes' && 'text-destructive'
          )}
        >
          {formatEgp(headlineAmount)}
        </div>
        {state === 'paid' && p.note && <div className='text-muted-foreground mt-1 text-sm'>{p.note}</div>}
      </div>

      <section>
        <h3 className='text-muted-foreground mb-1 text-xs font-medium'>{t('howCostAddsUp')}</h3>
        <ul className='divide-border/60 divide-y'>
          {n(p.carriedOver) !== 0 && (
            <Line
              label={n(p.carriedOver) > 0 ? t('owedFromBefore') : t('owedByThemFromBefore')}
              value={n(p.carriedOver)}
            />
          )}
          <Line
            label={
              <span className='inline-flex items-center gap-1'>
                {baseLabel}
                {p.termsChangedOn && <InfoTip>{t('payChangedHint')}</InfoTip>}
              </span>
            }
            detail={daily && n(p.paidOffDays) > 0 ? t('inclPaidDaysOff', { count: n(p.paidOffDays) }) : undefined}
            value={n(p.earned)}
          />
          {n(p.overtimePay) > 0 && (
            <Line label={t('overtimeHoursLine', { hours: n(p.overtimeHours) })} value={n(p.overtimePay)} />
          )}
          {n(p.absenceDeduction) > 0 && (
            <Line label={t('absentDaysLine', { count: n(p.absentDays) })} value={-n(p.absenceDeduction)} />
          )}
          {n(p.bonuses) > 0 && (
            <Line label={t('bonusesLine')} value={n(p.bonuses)}>
              {entriesOf(LEDGER_TYPE.bonus, p.bonuses)}
            </Line>
          )}
          {n(p.deductions) > 0 && (
            <Line label={t('deductionsLine')} value={-n(p.deductions)}>
              {entriesOf(LEDGER_TYPE.deduction, p.deductions)}
            </Line>
          )}
          {n(p.advances) > 0 && (
            <Line label={t('advancesTaken')} value={-n(p.advances)}>
              {entriesOf(LEDGER_TYPE.advance, p.advances)}
            </Line>
          )}
          {n(p.payments) > 0 && (
            <Line label={t('paidInPeriod')} value={-n(p.payments)}>
              {entriesOf(LEDGER_TYPE.payment, p.payments)}
            </Line>
          )}
          <li className='flex items-center justify-between gap-4 py-3 font-semibold'>
            <span>{t('payslipTotalLine')}</span>
            <Money value={p.amountDue} strong />
          </li>
          {state !== 'paid' && n(p.remaining) !== n(p.amountDue) && (
            <li className='flex items-center justify-between gap-4 py-3 font-semibold'>
              <span>{t('owedNowLine')}</span>
              <Money value={p.remaining} strong />
            </li>
          )}
        </ul>
      </section>

      {/* The month's days off: taken, allowed (with any carried in), and
          what carries on */}
      {n(p.daysOffAllowance) > 0 && (
        <p className='text-muted-foreground text-xs'>
          {t('daysOffBalance', {
            // Daily workers spend the allowance on paid days off, monthly
            // staff on days away
            used: String(Math.min(n(p.daysOffAllowance), n(p.paidOffDays) + n(p.absentDays))),
            allowance: String(n(p.daysOffAllowance)),
            unused: String(n(p.daysOffUnused)),
          })}
          {n(p.daysOffCarriedIn) > 0 && ` (${t('daysOffCarriedIn', { days: String(n(p.daysOffCarriedIn)) })})`}
        </p>
      )}
    </>
  )
}

export function PayDialog({
  payslip,
  monthLabel,
  onClose,
}: {
  payslip: PayslipView | null
  monthLabel: string
  onClose: () => void
}) {
  return (
    <Dialog open={payslip !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        {/* Keyed so each payslip opens with its own fresh form */}
        {payslip && <PayForm key={String(payslip.id)} payslip={payslip} monthLabel={monthLabel} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function PayForm({ payslip, monthLabel, onClose }: { payslip: PayslipView; monthLabel: string; onClose: () => void }) {
  const t = useT()
  const { payPayslip, isPending } = usePayrollActions()
  const owed = Math.max(0, toNumber(payslip.remaining))
  const [amount, setAmount] = useState(String(owed))
  const [note, setNote] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await payPayslip(toNumber(payslip.id), {
        amount: parseFloat(amount),
        note: note.trim() || null,
      })
      onClose()
    } catch {
      // toasted by usePayrollActions
    }
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      <DialogHeader>
        <DialogTitle>{t('payEmployee', { name: payslip.employeeName })}</DialogTitle>
        <DialogDescription>{t('payDialogLine', { month: monthLabel, amount: formatEgp(owed) })}</DialogDescription>
      </DialogHeader>

      <div className='grid gap-3 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='pay-amount'>{t('amountPaid')}</Label>
          <MoneyInput id='pay-amount' value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus required />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='pay-note'>{t('note')}</Label>
          <Input id='pay-note' value={note} placeholder={t('payNoteHint')} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>

      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button type='submit' disabled={isPending || !(parseFloat(amount) >= 0)}>
          {isPending && <Spinner />}
          {t('confirmPayment')}
        </Button>
      </DialogFooter>
    </form>
  )
}
