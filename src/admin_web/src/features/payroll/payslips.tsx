import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { CheckCircle2, FileText, RefreshCw } from 'lucide-react'
import { type PayslipView } from '@ninja/api/payroll'
import { formatDay } from '@/lib/business-day'
import { downloadCsv } from '@/lib/csv'
import { useLocale, useT, type Translate } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { EntityAvatar } from '@/components/entity-avatar'
import { ErrorState } from '@/components/error-state'
import { ExportButton } from '@/components/export-button'
import { AttentionBanner, MetricStrip, MetricTile } from '@/components/kit'
import { Main } from '@/components/layout/main'
import { Dot, ListRow } from '@/components/list-row'
import { Money } from '@/components/money'
import { MonthSwitcher } from '@/components/month-switcher'
import { CountUp } from '@/components/motion'
import { PageHeader } from '@/components/page-header'
import { StatusChip } from '@/components/status-chip'
import {
  monthName,
  monthPaid,
  monthPay,
  monthRange,
  PAY_SCHEME,
  payLabel,
  PAYSLIP_STATUS,
  payslipState,
  readableDay,
  schemeLabel,
  type PayslipState,
} from './format'
import { PayrollTabs } from './payroll-tabs'
import { PayDialog, PayslipSheet } from './payslips-parts'
import { employeesQueryOptions, payslipsQueryOptions } from './queries'
import { usePayrollActions } from './use-payroll-actions'

const route = getRouteApi('/_authenticated/payroll/payslips')

// Who to deal with first: those still to be paid, then the rest, the paid last
const stateOrder: Record<PayslipState, number> = {
  toPay: 0,
  owes: 1,
  nothing: 2,
  paid: 3,
}

/**
 * How the month was paid, in a few words for a row: "26 days × EGP 230",
 * "EGP 6,000 a month", or "pay changed 13 Sep" when the month straddles a
 * change and no single rate describes it.
 */
function payShort(p: PayslipView, t: Translate, locale: string): string {
  if (p.termsChangedOn) {
    return t('payChangedOn', {
      date: readableDay(p.termsChangedOn, locale, t),
    })
  }
  if (toNumber(p.scheme) !== PAY_SCHEME.daily) return payLabel(p, t)
  return t('daysAtRate', {
    days: String(toNumber(p.daysWorked) + toNumber(p.paidOffDays)),
    rate: formatEgp(p.rate),
  })
}

/** The payslip's state as a chip: To pay, Paid 3 Oct, Nothing to pay, Owes */
export function PayslipChip({ payslip }: { payslip: PayslipView }) {
  const t = useT()
  const locale = useLocale()
  switch (payslipState(payslip)) {
    case 'paid':
      return (
        <StatusChip tone='success'>
          {payslip.paidAt ? t('paidOn', { date: readableDay(payslip.paidAt, locale, t) }) : t('paidStatus')}
        </StatusChip>
      )
    case 'toPay':
      return <StatusChip tone='warning'>{t('payslipToPay')}</StatusChip>
    case 'owes':
      return <StatusChip tone='danger'>{t('payslipOwesBack')}</StatusChip>
    default:
      return <StatusChip tone='muted'>{t('payslipNothingToPay')}</StatusChip>
  }
}

/** The figure a payslip ends on: what was handed over, or what is still owed */
function payslipAmount(p: PayslipView): number {
  return payslipState(p) === 'paid' ? toNumber(p.paidAmount ?? p.remaining) : toNumber(p.remaining)
}

/**
 * A month's pay, one person a row: what they are owed, what was paid, and
 * what to do next. A row opens the breakdown in words, with Pay at the
 * bottom. Payslips are made for everyone at once; a draft can be refreshed
 * after attendance is corrected, or dropped; a paid one is history.
 */
export function Payslips() {
  const t = useT()
  const locale = useLocale()
  const navigate = route.useNavigate()
  const search = route.useSearch()
  const { generatePayslips, deletePayslip, isPending } = usePayrollActions()

  const today = formatDay(new Date())
  const [year, month] = (search.month ?? today.slice(0, 7)).split('-').map(Number)
  const range = monthRange(year, month - 1)
  const monthKey = `${year}-${String(month).padStart(2, '0')}`
  const monthLabel = monthName(year, month, locale)

  const payslips = useQuery(payslipsQueryOptions(range.from, range.to))
  // For each person's job under their name; people who left still have payslips
  const employees = useQuery(employeesQueryOptions(true))
  const jobOf = (employeeId: PayslipView['employeeId']) =>
    employees.data?.find((e) => toNumber(e.id) === toNumber(employeeId))?.jobTitle ?? null

  const [openId, setOpenId] = useState<string | null>(null)
  const [paying, setPaying] = useState<PayslipView | null>(null)
  const [deleting, setDeleting] = useState<PayslipView | null>(null)

  const generate = (employeeId?: number) =>
    generatePayslips({
      employeeId: employeeId ?? null,
      periodStart: range.from,
      periodEnd: range.to,
    }).catch(() => {
      // toasted by usePayrollActions
    })

  const rows = [...(payslips.data ?? [])].sort((a, b) => stateOrder[payslipState(a)] - stateOrder[payslipState(b)])
  const opened = rows.find((p) => String(p.id) === openId) ?? null

  const toPay = rows.filter((p) => payslipState(p) === 'toPay')
  const stillOwed = toPay.reduce((sum, p) => sum + toNumber(p.remaining), 0)
  const totalPay = rows.reduce((sum, p) => sum + monthPay(p), 0)
  const totalPaid = rows.reduce((sum, p) => sum + monthPaid(p), 0)

  // The month's payslips as a spreadsheet, one row per person
  const exportCsv = () =>
    downloadCsv(
      `payslips-${monthKey}`,
      [
        t('employee'),
        t('payScheme'),
        t('payRate'),
        t('daysShort'),
        t('paidDaysOff'),
        t('absentDays'),
        t('overtimeHours'),
        t('ledgerEarned'),
        t('overtimePay'),
        t('absenceDeduction'),
        t('ledgerBonus'),
        t('ledgerDeduction'),
        t('advancesTaken'),
        t('paidInPeriod'),
        t('carriedOver'),
        t('amountDue'),
        t('remainingToPay'),
        t('status'),
        t('amountPaid'),
      ],
      rows.map((p) => [
        p.employeeName,
        schemeLabel(p.scheme, t),
        toNumber(p.rate),
        toNumber(p.daysWorked),
        toNumber(p.paidOffDays),
        toNumber(p.absentDays),
        toNumber(p.overtimeHours),
        toNumber(p.earned),
        toNumber(p.overtimePay),
        toNumber(p.absenceDeduction),
        toNumber(p.bonuses),
        toNumber(p.deductions),
        toNumber(p.advances),
        toNumber(p.payments),
        toNumber(p.carriedOver),
        toNumber(p.amountDue),
        toNumber(p.remaining),
        toNumber(p.status) === PAYSLIP_STATUS.paid ? t('paidStatus') : t('draft'),
        p.paidAmount == null ? '' : toNumber(p.paidAmount),
      ])
    )

  return (
    <>
      <Main>
        <PageHeader
          title={t('navPayrollEmployees')}
          actions={
            <div className='flex gap-2'>
              <ExportButton onExport={exportCsv} disabled={rows.length === 0} />
              {rows.length > 0 && (
                <Button size='sm' variant='outline' onClick={() => generate()} disabled={isPending}>
                  {isPending ? <Spinner /> : <RefreshCw />}
                  {t('refreshPayslips')}
                </Button>
              )}
            </div>
          }
        >
          <PayrollTabs value='payslips' />
          <MonthSwitcher
            monthKey={monthKey}
            onChange={(next) => navigate({ search: (prev) => ({ ...prev, month: next }) })}
          />
        </PageHeader>

        {payslips.isError ? (
          <ErrorState error={payslips.error} onRetry={payslips.refetch} />
        ) : payslips.isLoading ? (
          <div className='grid gap-4'>
            <Skeleton className='h-24 rounded-xl' />
            <Skeleton className='h-64 rounded-xl' />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={t('noPayslips')}
            description={t('noPayslipsHint')}
            action={
              <Button onClick={() => generate()} disabled={isPending}>
                {isPending ? <Spinner /> : <FileText />}
                {t('generatePayslips')}
              </Button>
            }
          />
        ) : (
          <>
            {/* The month in one sentence: who is still to be paid, and how much */}
            {toPay.length > 0 ? (
              <AttentionBanner tone='info'>
                {t('payRunLine', {
                  count: toPay.length,
                  amount: formatEgp(stillOwed),
                })}
              </AttentionBanner>
            ) : (
              <p className='text-success flex items-center gap-2 text-sm font-medium'>
                <CheckCircle2 className='size-4' />
                {t('everyonePaidLine')}
              </p>
            )}

            <MetricStrip>
              <MetricTile label={t('monthPayTotal')} value={<CountUp value={totalPay} format={formatEgp} />} />
              <MetricTile label={t('paidSoFar')} value={<CountUp value={totalPaid} format={formatEgp} />} />
              <MetricTile
                label={t('dueTotal')}
                value={
                  <span className={stillOwed > 0 ? 'text-warning-foreground dark:text-warning' : undefined}>
                    <CountUp value={stillOwed} format={formatEgp} />
                  </span>
                }
              />
            </MetricStrip>

            <ul className='bg-card divide-border/60 divide-y overflow-hidden rounded-xl shadow-sm'>
              {rows.map((p) => {
                const job = jobOf(p.employeeId)
                const state = payslipState(p)
                return (
                  <li key={String(p.id)}>
                    <button
                      type='button'
                      onClick={() => setOpenId(String(p.id))}
                      className='hover:bg-muted/40 active:bg-muted w-full px-4 py-3 text-start transition-colors'
                    >
                      <ListRow
                        leading={<EntityAvatar name={p.employeeName ?? ''} />}
                        title={p.employeeName}
                        meta={
                          <>
                            {job && (
                              <>
                                <span>{job}</span>
                                <Dot />
                              </>
                            )}
                            <span className='tabular-nums'>{payShort(p, t, locale)}</span>
                            {toNumber(p.overtimeHours) > 0 && (
                              <>
                                <Dot />
                                <span className='tabular-nums'>
                                  +{toNumber(p.overtimeHours)}
                                  {t('hoursAbbr')} {t('overtimeShort')}
                                </span>
                              </>
                            )}
                            {toNumber(p.absentDays) > 0 && (
                              <>
                                <Dot />
                                <span>
                                  {t('absentDaysShort', {
                                    count: toNumber(p.absentDays),
                                  })}
                                </span>
                              </>
                            )}
                          </>
                        }
                        trailing={
                          <Money
                            value={payslipAmount(p)}
                            strong={state === 'toPay' || state === 'paid'}
                            tone={state === 'owes' ? 'negative' : 'none'}
                            dashZero
                          />
                        }
                        trailingMeta={<PayslipChip payslip={p} />}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Main>

      <PayslipSheet
        payslip={opened}
        job={opened ? jobOf(opened.employeeId) : null}
        monthLabel={monthLabel}
        busy={isPending}
        onClose={() => setOpenId(null)}
        onPay={() => opened && setPaying(opened)}
        onRefresh={() => opened && generate(toNumber(opened.employeeId))}
        onDelete={() => opened && setDeleting(opened)}
      />

      <PayDialog payslip={paying} monthLabel={monthLabel} onClose={() => setPaying(null)} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        destructive
        title={t('deletePayslipQuestion')}
        desc={t('deletePayslipDescription')}
        confirmText={t('deletePayslip')}
        isLoading={isPending}
        handleConfirm={async () => {
          if (!deleting) return
          try {
            await deletePayslip(toNumber(deleting.id))
            setDeleting(null)
            setOpenId(null)
          } catch {
            // toasted by usePayrollActions
          }
        }}
      />
    </>
  )
}
