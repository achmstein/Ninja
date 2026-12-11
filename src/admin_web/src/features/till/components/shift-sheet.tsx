import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LockOpen, Pencil } from 'lucide-react'
import { type ShiftView } from '@ninja/api/sales'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocale, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { formatWhen } from '@/lib/when'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EntitySheet } from '@/components/entity-sheet'
import { RowActions } from '@/components/row-actions'
import { StatusChip } from '@/components/status-chip'
import { MoneyInput } from '@/components/unit-input'
import { VoidDialog } from '@/components/void-dialog'
import { correctShiftMutation, reopenShiftMutation, voidCashMovementMutation } from '../api/mutations'
import { getClosedShiftsQueryKey, getCurrentShiftQueryKey, getRangeReportQueryKey } from '../api/queries'
import { ShiftReport } from './shift-report'

type ShiftSheetProps = {
  shift: ShiftView | null
  onOpenChange: (open: boolean) => void
}

/** Why the server refused, when it said so in words */
const refusal = (error: unknown) => (typeof error === 'string' && error.length < 300 ? error : null)

/**
 * One shift's X or Z report, as the till prints it, in a side sheet. A
 * mistake on it is put right here, always with a reason: a pay-in or
 * pay-out voided, the float or the count corrected, a shift closed too
 * early opened again.
 */
export function ShiftSheet({ shift: listed, onOpenChange }: ShiftSheetProps) {
  const t = useT()
  const locale = useLocale()
  const queryClient = useQueryClient()
  // A correction answers with the shift as it now stands
  const [fresh, setFresh] = useState<ShiftView | null>(null)
  const shift = fresh && listed && toNumber(fresh.id) === toNumber(listed.id) ? fresh : listed
  const closed = shift?.status === 'Closed'
  const id = toNumber(shift?.id)

  const [voiding, setVoiding] = useState<number | null>(null)
  const [reopening, setReopening] = useState(false)
  const [correcting, setCorrecting] = useState(false)
  const [float, setFloat] = useState('')
  const [count, setCount] = useState('')
  const [reason, setReason] = useState('')

  const settled = (messageKey: 'cashMovementVoided' | 'shiftCorrected' | 'shiftReopened') => ({
    onSuccess: (next: ShiftView) => {
      setFresh(next)
      queryClient.invalidateQueries({ queryKey: allOf(getClosedShiftsQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getCurrentShiftQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getRangeReportQueryKey) })
      toast.success(t(messageKey))
    },
    onError: (e: unknown) => {
      toast.error(refusal(e) ?? t('somethingWentWrong'))
    },
  })
  const voidMovement = useMutation({ ...voidCashMovementMutation(), ...settled('cashMovementVoided') })
  const correct = useMutation({ ...correctShiftMutation(), ...settled('shiftCorrected') })
  const reopen = useMutation({ ...reopenShiftMutation(), ...settled('shiftReopened') })

  const floatValue = parseFloat(float)
  const countValue = parseFloat(count)
  const floatChanged = float.trim() !== '' && floatValue >= 0 && floatValue !== toNumber(shift?.openingFloat)
  const countChanged = closed && count.trim() !== '' && countValue >= 0 && countValue !== toNumber(shift?.closingCount)

  return (
    <>
      <EntitySheet
        open={shift != null}
        onOpenChange={onOpenChange}
        title={t('shiftNumber', { id })}
        status={
          shift && (
            <StatusChip tone={closed ? 'muted' : 'success'}>
              {t(closed ? 'shiftClosedBadge' : 'shiftOpenBadge')}
            </StatusChip>
          )
        }
        subtitle={
          shift?.openedAt
            ? `${t('openedAt')} ${formatWhen(shift.openedAt, 'dateTime', locale, t)}${shift.openedBy ? ` · ${shift.openedBy}` : ''}`
            : undefined
        }
        headerAction={
          shift && (
            <RowActions
              actions={[
                {
                  label: t('correctShift'),
                  icon: Pencil,
                  onSelect: () => {
                    setFloat(String(toNumber(shift.openingFloat)))
                    setCount(closed ? String(toNumber(shift.closingCount)) : '')
                    setReason('')
                    setCorrecting(true)
                  },
                },
                {
                  label: t('reopenShift'),
                  icon: LockOpen,
                  hidden: !closed,
                  onSelect: () => setReopening(true),
                },
              ]}
            />
          )
        }
      >
        {shift && <ShiftReport shift={shift} onVoidMovement={setVoiding} />}
      </EntitySheet>

      <VoidDialog
        open={voiding != null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidCashMovementQuestion')}
        consequence={t('voidCashMovementConsequence')}
        isLoading={voidMovement.isPending}
        onVoid={(why) => voidMovement.mutateAsync({ path: { id, movementId: voiding ?? 0 }, body: { reason: why } })}
      />

      <VoidDialog
        open={reopening}
        onOpenChange={setReopening}
        title={t('reopenShiftQuestion')}
        consequence={t('reopenShiftConsequence')}
        confirmText={t('reopenShift')}
        isLoading={reopen.isPending}
        onVoid={(why) => reopen.mutateAsync({ path: { id }, body: { reason: why } })}
      />

      <ConfirmDialog
        open={correcting}
        onOpenChange={setCorrecting}
        title={t('correctShift')}
        desc={
          <div className='space-y-3'>
            <p>{t('correctShiftConsequence')}</p>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='shift-correct-float'>{t('openingFloat')}</Label>
              <MoneyInput id='shift-correct-float' value={float} onChange={(e) => setFloat(e.target.value)} />
            </div>
            {closed && (
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='shift-correct-count'>{t('counted')}</Label>
                <MoneyInput id='shift-correct-count' value={count} onChange={(e) => setCount(e.target.value)} />
              </div>
            )}
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='shift-correct-reason'>{t('reason')}</Label>
              <Input
                id='shift-correct-reason'
                value={reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>
        }
        confirmText={t('save')}
        disabled={reason.trim() === '' || !(floatChanged || countChanged)}
        isLoading={correct.isPending}
        handleConfirm={async () => {
          try {
            await correct.mutateAsync({
              path: { id },
              body: {
                reason: reason.trim(),
                openingFloat: floatChanged ? floatValue : null,
                closingCount: countChanged ? countValue : null,
              },
            })
            setCorrecting(false)
          } catch {
            // toasted above; the dialog stays for another try
          }
        }}
      />
    </>
  )
}
