import { useState } from 'react'
import { isOwner } from '@/config/oidc-config'
import { Trash2, X } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { type EmployeeView } from '@ninja/api/payroll'
import { Label } from '@ninja/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { formatDay } from '@/lib/business-day'
import { useLocale, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DatePicker } from '@/components/date-picker'
import { SheetActions } from '@/components/entity-sheet'
import { MoneyInput } from '@/components/unit-input'
import { PAY_SCHEME, payLabel, readableDay, schemeLabel } from '../format'
import { usePayrollActions } from '../use-payroll-actions'

export function PayTermsSection({ employee }: { employee: EmployeeView }) {
  const t = useT()
  const locale = useLocale()
  const auth = useAuth()
  // Changing pay is the owner's call; a manager sees it, not the button
  const owner = isOwner(auth.user)
  const { setPayTerms, removePayTerms, isCorrecting, isPending } = usePayrollActions()
  const [editing, setEditing] = useState(false)
  const [scheme, setScheme] = useState(String(employee.currentTerms?.scheme ?? PAY_SCHEME.daily))
  const [rate, setRate] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState(formatDay(new Date()))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await setPayTerms(toNumber(employee.id), {
        scheme: Number(scheme),
        rate: parseFloat(rate),
        effectiveFrom,
      })
      setEditing(false)
      setRate('')
    } catch {
      // toasted by usePayrollActions
    }
  }

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='text-lg font-semibold tabular-nums'>{payLabel(employee.currentTerms, t)}</span>
        {!editing && owner && (
          <Button type='button' variant='outline' size='sm' onClick={() => setEditing(true)}>
            {t('changePay')}
          </Button>
        )}
      </div>

      {editing && (
        <form
          onSubmit={submit}
          className='bg-muted/40 grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end'
        >
          <div className='flex flex-col gap-1.5'>
            <Label>{t('payScheme')}</Label>
            <Select value={scheme} onValueChange={setScheme}>
              <SelectTrigger className='h-9 w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={String(PAY_SCHEME.monthly)}>{schemeLabel(PAY_SCHEME.monthly, t)}</SelectItem>
                <SelectItem value={String(PAY_SCHEME.daily)}>{schemeLabel(PAY_SCHEME.daily, t)}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='terms-rate'>
              {Number(scheme) === PAY_SCHEME.daily ? t('ratePerDay') : t('salaryPerMonth')}
            </Label>
            <MoneyInput id='terms-rate' value={rate} onChange={(e) => setRate(e.target.value)} autoFocus required />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='terms-from'>{t('effectiveFrom')}</Label>
            <DatePicker id='terms-from' value={effectiveFrom} onChange={setEffectiveFrom} />
          </div>
          <div className='flex h-9 items-center gap-2'>
            <Button type='button' variant='ghost' size='sm' onClick={() => setEditing(false)}>
              {t('cancel')}
            </Button>
            <Button type='submit' size='sm' disabled={isPending || !(parseFloat(rate) > 0)}>
              {isPending && <Spinner />}
              {t('save')}
            </Button>
          </div>
        </form>
      )}

      {employee.terms.length > 1 && (
        <ul className='text-muted-foreground divide-y text-xs'>
          {employee.terms.map((terms, index) => (
            <li key={terms.effectiveFrom} className='flex justify-between py-1 tabular-nums'>
              <span>
                {t('fromDate', {
                  date: readableDay(terms.effectiveFrom, locale, t),
                })}
              </span>
              <span className='flex items-center gap-1'>
                {payLabel(terms, t)}
                {owner && index > 0 && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='hover:text-destructive size-6'
                    aria-label={t('removePayChange')}
                    title={t('removePayChange')}
                    disabled={isCorrecting}
                    onClick={() =>
                      removePayTerms(toNumber(employee.id), terms.effectiveFrom).catch(() => {
                        // toasted by usePayrollActions: a paid payslip used it
                      })
                    }
                  >
                    <X className='size-3' />
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function EmploymentSection({
  employee,
  inSheet = false,
  showSince = true,
  onDeleted,
}: {
  employee: EmployeeView
  /** Where to go once they are deleted: their page or sheet is gone */
  onDeleted: () => void
  /** False where the dates are already on show: the button alone, at the end */
  showSince?: boolean
  /** Inside a sheet, Mark left (or Rehire) is the footer's way out */
  inSheet?: boolean
}) {
  const t = useT()
  const locale = useLocale()
  const { leave, rehire, undoLeave, deleteEmployee, isPending, isCorrecting } = usePayrollActions()
  const [leaveOpen, setLeaveOpen] = useState(false)
  // Already left: the same dialog puts a wrong last day right
  const [fixingLastDay, setFixingLastDay] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [date, setDate] = useState(formatDay(new Date()))

  const confirm = async () => {
    try {
      if (employee.isActive || fixingLastDay) await leave(toNumber(employee.id), date)
      else await rehire(toNumber(employee.id), date)
      setLeaveOpen(false)
    } catch {
      // toasted by usePayrollActions
    }
  }

  const confirmDelete = async () => {
    try {
      await deleteEmployee(toNumber(employee.id))
      setDeleteOpen(false)
      onDeleted()
    } catch {
      // toasted by usePayrollActions: the server says why they stay
    }
  }

  // Marked as left by mistake, or on the wrong day: both are one tap from here
  const leftFixes = !employee.isActive && (
    <>
      <Button
        type='button'
        variant='ghost'
        size={inSheet ? 'default' : 'sm'}
        className='text-muted-foreground'
        disabled={isCorrecting}
        onClick={() =>
          undoLeave(toNumber(employee.id)).catch(() => {
            // toasted by usePayrollActions
          })
        }
      >
        {t('undoLeaving')}
      </Button>
      <Button
        type='button'
        variant='ghost'
        size={inSheet ? 'default' : 'sm'}
        className='text-muted-foreground'
        onClick={() => {
          setFixingLastDay(true)
          setDate(employee.endedOn ?? formatDay(new Date()))
          setLeaveOpen(true)
        }}
      >
        {t('changeLastDay')}
      </Button>
    </>
  )

  // Delete sits beside the way out: for a record made by mistake
  const deleteButton = (
    <Button
      type='button'
      variant='ghost'
      size={inSheet ? 'default' : 'sm'}
      className='text-muted-foreground hover:text-destructive'
      onClick={() => setDeleteOpen(true)}
    >
      <Trash2 />
      {t('deleteEmployee')}
    </Button>
  )

  return (
    <div className={cn('flex flex-wrap items-center gap-2 text-sm', showSince ? 'justify-between' : 'justify-end')}>
      {showSince && (
        <span className='text-muted-foreground'>
          {employee.isActive
            ? t('workingSince', {
                date: readableDay(employee.startedOn, locale, t),
              })
            : t('leftOn', { date: readableDay(employee.endedOn, locale, t) })}
        </span>
      )}
      {inSheet ? (
        <SheetActions side='start'>
          {deleteButton}
          {leftFixes}
          <Button
            type='button'
            variant={employee.isActive ? 'ghost' : 'outline'}
            className={employee.isActive ? 'text-destructive hover:text-destructive' : undefined}
            onClick={() => {
              setFixingLastDay(false)
              setLeaveOpen(true)
            }}
          >
            {employee.isActive ? t('markLeft') : t('rehire')}
          </Button>
        </SheetActions>
      ) : (
        <div className='flex items-center gap-1'>
          {deleteButton}
          {leftFixes}
          <Button
            type='button'
            variant={employee.isActive ? 'ghost' : 'outline'}
            size='sm'
            className={employee.isActive ? 'text-muted-foreground' : undefined}
            onClick={() => {
              setFixingLastDay(false)
              setLeaveOpen(true)
            }}
          >
            {employee.isActive ? t('markLeft') : t('rehire')}
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        destructive
        title={t('deleteEmployeeQuestion')}
        desc={t('deleteEmployeeHint')}
        confirmText={t('deleteEmployee')}
        isLoading={isPending}
        handleConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        destructive={employee.isActive}
        title={
          fixingLastDay ? t('changeLastDayQuestion') : employee.isActive ? t('markLeftQuestion') : t('rehireQuestion')
        }
        desc={
          <div className='space-y-3'>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='employment-date'>
                {employee.isActive || fixingLastDay ? t('lastDay') : t('startedOn')}
              </Label>
              <DatePicker id='employment-date' value={date} onChange={setDate} />
            </div>
          </div>
        }
        confirmText={fixingLastDay ? t('save') : employee.isActive ? t('markLeft') : t('rehire')}
        isLoading={isPending}
        handleConfirm={confirm}
      />
    </div>
  )
}
