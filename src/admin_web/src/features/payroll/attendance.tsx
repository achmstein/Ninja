import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { CalendarCheck, Clock } from 'lucide-react'
import { type AttendanceView, type EmployeeView } from '@ninja/api/payroll'
import { formatDay } from '@/lib/business-day'
import { useLocale, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { InfoTip } from '@/components/info-tip'
import { Main } from '@/components/layout/main'
import { MonthSwitcher } from '@/components/month-switcher'
import { PageHeader } from '@/components/page-header'
import { countAttendance } from './attendance-count'
import { DayCell, OvertimePopover } from './attendance-parts'
import { ATTENDANCE, monthRange, PAY_SCHEME, schemeLabel } from './format'
import { PayrollTabs } from './payroll-tabs'
import { attendanceQueryOptions, employeesQueryOptions, payslipsQueryOptions } from './queries'
import { usePayrollActions } from './use-payroll-actions'

const route = getRouteApi('/_authenticated/payroll/attendance')

// A tap cycles a day: unmarked → present → half day → day off → absent → unmarked
const CYCLE: (number | null)[] = [null, ATTENDANCE.present, ATTENDANCE.halfDay, ATTENDANCE.dayOff, ATTENDANCE.absent]

/**
 * The month, one row per person, one cell per day. Tapping a cell marks
 * it; "everyone present today" fills the column. Days before someone
 * started, after they left, or still to come cannot be marked. With the
 * overtime toggle on, tapping a worked day asks for the extra hours
 * instead of cycling it.
 */
export function Attendance() {
  const t = useT()
  const locale = useLocale()
  const navigate = route.useNavigate()
  const search = route.useSearch()
  const queryClient = useQueryClient()
  const { markAttendance } = usePayrollActions()

  const today = formatDay(new Date())
  const [year, month] = (search.month ?? today.slice(0, 7)).split('-').map(Number)
  const range = monthRange(year, month - 1)
  const monthKey = `${year}-${String(month).padStart(2, '0')}`

  const employees = useQuery(employeesQueryOptions(true))
  const attendanceOptions = attendanceQueryOptions(range.from, range.to)
  const attendance = useQuery(attendanceOptions)
  // A day inside a paid payslip is settled: the server refuses to change
  // it, so the grid shows it locked rather than letting a tap fail
  const payslips = useQuery(payslipsQueryOptions(range.from, range.to))
  const [overtimeMode, setOvertimeMode] = useState(false)

  // Everyone employed on any day of the month, leavers included. The
  // compiler memoizes these; a manual useMemo over a query result trips
  // the query lint rule
  const rows = (employees.data ?? []).filter((e) => e.startedOn <= range.to && (!e.endedOn || e.endedOn >= range.from))

  const marks = new Map<string, AttendanceView>()
  for (const row of attendance.data ?? []) {
    marks.set(`${row.employeeId}/${row.date}`, row)
  }

  const days = Array.from({ length: range.days }, (_, i) => {
    const date = new Date(year, month - 1, i + 1)
    return { iso: formatDay(date), day: i + 1, date }
  })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })

  const paid = (payslips.data ?? []).filter((p) => p.paidAt != null)
  const isPaid = (employee: EmployeeView, iso: string) =>
    paid.some(
      (p) =>
        toNumber(p.employeeId) === toNumber(employee.id) &&
        iso >= p.periodStart.slice(0, 10) &&
        iso <= p.periodEnd.slice(0, 10)
    )

  const canMark = (employee: EmployeeView, iso: string) =>
    iso <= today &&
    iso >= employee.startedOn &&
    (!employee.endedOn || iso <= employee.endedOn) &&
    !isPaid(employee, iso)

  const mark = async (
    date: string,
    changes: {
      employee: EmployeeView
      status: number | null
      overtimeHours?: number
    }[]
  ) => {
    // Paint first, then post; the refetch on success settles it
    queryClient.setQueryData(attendanceOptions.queryKey, (prev: AttendanceView[] | undefined) => {
      const kept = (prev ?? []).filter(
        (row) => !(row.date === date && changes.some((c) => toNumber(c.employee.id) === toNumber(row.employeeId)))
      )
      const added = changes
        .filter((c) => c.status !== null)
        .map<AttendanceView>((c) => ({
          employeeId: c.employee.id,
          date,
          branchId: c.employee.branchId,
          status: c.status!,
          overtimeHours:
            c.overtimeHours ??
            // Untouched hours stay; a day away has none
            (c.status === ATTENDANCE.present || c.status === ATTENDANCE.halfDay
              ? toNumber(marks.get(`${c.employee.id}/${date}`)?.overtimeHours ?? 0)
              : 0),
          note: null,
          markedBy: '',
          markedAt: new Date().toISOString(),
        }))
      return [...kept, ...added]
    })
    try {
      await markAttendance(date, {
        marks: changes.map((c) => ({
          employeeId: c.employee.id,
          status: c.status,
          overtimeHours: c.overtimeHours ?? null,
        })),
      })
    } catch {
      // toasted; the invalidation on settle restores the truth
      queryClient.invalidateQueries({ queryKey: attendanceOptions.queryKey })
    }
  }

  const cycle = (employee: EmployeeView, iso: string) => {
    const current = marks.get(`${employee.id}/${iso}`)?.status ?? null
    const next = CYCLE[(CYCLE.indexOf(current === null ? null : toNumber(current)) + 1) % CYCLE.length]
    void mark(iso, [{ employee, status: next }])
  }

  const setOvertime = (employee: EmployeeView, iso: string, hours: number) => {
    const current = marks.get(`${employee.id}/${iso}`)
    if (!current) return
    void mark(iso, [{ employee, status: toNumber(current.status), overtimeHours: hours }])
  }

  const everyoneToday = () => {
    const unmarked = rows.filter((e) => canMark(e, today) && !marks.has(`${e.id}/${today}`))
    if (unmarked.length === 0) return
    void mark(
      today,
      unmarked.map((employee) => ({ employee, status: ATTENDANCE.present }))
    )
  }

  const todayInMonth = today >= range.from && today <= range.to

  return (
    <Main>
      <PageHeader
        title={t('navPayrollEmployees')}
        badge={
          <InfoTip>
            <p>{t('attendanceLegend')}</p>
            <p className='mt-2'>{t('monthlyGridHint')}</p>
            <p className='mt-2'>{t('overtimeModeHint')}</p>
          </InfoTip>
        }
        actions={
          rows.length > 0 && todayInMonth ? (
            <Button size='sm' variant='outline' onClick={everyoneToday}>
              <CalendarCheck />
              {t('everyonePresentToday')}
            </Button>
          ) : null
        }
      >
        <PayrollTabs value='attendance' />
        {/* Which month, and whether the grid takes overtime hours or marks */}
        <div className='flex flex-wrap items-center gap-2'>
          <MonthSwitcher
            monthKey={monthKey}
            onChange={(next) => navigate({ search: (prev) => ({ ...prev, month: next }) })}
          />
          {rows.length > 0 && (
            <Toggle
              variant='outline'
              size='sm'
              className='ms-auto'
              pressed={overtimeMode}
              onPressedChange={setOvertimeMode}
              aria-label={t('overtimeMode')}
              title={t('overtimeModeHint')}
            >
              <Clock className='me-2 h-4 w-4' />
              {t('overtime')}
            </Toggle>
          )}
        </div>
      </PageHeader>

      {employees.isError ? (
        <ErrorState error={employees.error} onRetry={employees.refetch} />
      ) : !employees.isLoading && rows.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={t('noEmployees')}
          action={
            <Button asChild>
              <Link to='/payroll/employees' search={{ new: true }}>
                {t('addEmployee')}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className='overflow-x-auto rounded-lg border'>
          <table className='w-full border-collapse text-sm'>
            <thead>
              <tr className='bg-muted/40'>
                <th className='bg-muted/40 sticky start-0 z-10 min-w-40 border-e px-3 py-2 text-start font-medium'>
                  {t('employee')}
                </th>
                {days.map((d) => (
                  <th
                    key={d.iso}
                    className={cn(
                      'w-9 min-w-9 px-0 py-1 text-center font-normal',
                      d.iso === today && 'text-primary font-semibold'
                    )}
                  >
                    <div className='text-muted-foreground text-[10px] leading-none'>{weekday.format(d.date)}</div>
                    <div className='tabular-nums'>{d.day}</div>
                  </th>
                ))}
                <th className='min-w-14 px-2 py-2 text-end font-medium tabular-nums'>{t('daysShort')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((employee) => {
                // Daily workers are paid per day marked worked; monthly staff
                // are marked when absent, so their number is the absences
                const monthly = toNumber(employee.currentTerms?.scheme ?? PAY_SCHEME.daily) === PAY_SCHEME.monthly
                // A day off is a rest day, not an absence
                const { worked, absent, offDays } = countAttendance(
                  days.flatMap((d) => {
                    const status = marks.get(`${employee.id}/${d.iso}`)?.status
                    return status === undefined ? [] : [toNumber(status)]
                  })
                )
                const overtime = days.reduce(
                  (sum, d) => sum + toNumber(marks.get(`${employee.id}/${d.iso}`)?.overtimeHours ?? 0),
                  0
                )
                return (
                  <tr key={String(employee.id)} className='border-t'>
                    <td className='bg-background sticky start-0 z-10 border-e px-3 py-1'>
                      <div className='truncate font-medium'>{employee.name}</div>
                      <div className='text-muted-foreground truncate text-xs'>
                        {employee.jobTitle || ''}
                        {monthly && <span> · {schemeLabel(PAY_SCHEME.monthly, t)}</span>}
                      </div>
                    </td>
                    {days.map((d) => {
                      const row = marks.get(`${employee.id}/${d.iso}`)
                      const status = row === undefined ? null : toNumber(row.status)
                      const hours = toNumber(row?.overtimeHours ?? 0)
                      const enabled = canMark(employee, d.iso)
                      const locked = isPaid(employee, d.iso)
                      const worked = status === ATTENDANCE.present || status === ATTENDANCE.halfDay
                      return (
                        <td key={d.iso} className='p-0.5 text-center'>
                          {overtimeMode && worked ? (
                            <OvertimePopover hours={hours} onSave={(h) => setOvertime(employee, d.iso, h)}>
                              <DayCell
                                status={status}
                                hours={hours}
                                disabled={!enabled}
                                locked={locked}
                                today={d.iso === today}
                              />
                            </OvertimePopover>
                          ) : (
                            <DayCell
                              status={status}
                              hours={hours}
                              disabled={!enabled || (overtimeMode && !worked)}
                              locked={locked}
                              today={d.iso === today}
                              onClick={() => cycle(employee, d.iso)}
                            />
                          )}
                        </td>
                      )
                    })}
                    <td
                      className={cn(
                        'px-2 py-1 text-end font-medium whitespace-nowrap tabular-nums',
                        monthly && absent > 0 && 'text-destructive'
                      )}
                    >
                      {monthly ? (
                        absent > 0 ? (
                          t('absentDaysCount', { days: String(absent) })
                        ) : (
                          '—'
                        )
                      ) : (
                        <>
                          {worked}
                          {offDays > 0 && (
                            <span className='text-muted-foreground font-normal'>
                              {' '}
                              +{offDays} {t('dayOffShort')}
                            </span>
                          )}
                        </>
                      )}
                      {overtime > 0 && (
                        <span className='text-muted-foreground block text-xs font-normal'>
                          +{overtime}
                          {t('hoursAbbr')} {t('overtimeShort')}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Main>
  )
}
