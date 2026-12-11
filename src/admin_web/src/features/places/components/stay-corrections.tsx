import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Clock, RotateCcw, UserCog } from 'lucide-react'
import { type StayViewModel } from '@ninja/api/spaces'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { allOf } from '@ninja/web-core/query-keys'
import { useT, type TranslationKey } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Field } from '@/components/field'
import { CustomerSearchDialog, type KeycloakUser } from '@/features/accounts/public'
import { changeStayCustomerMutation, correctStayStartMutation, reopenStayMutation } from '../api/mutations'
import { getOpenStaysQueryKey, getPlaceStayHistoryQueryKey, listPlacesQueryKey } from '../api/queries'

/** A moment as the browser's date-and-time field wants it: local, to the minute. */
const toField = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Every screen that shows the stay reads it again; the server says why when it refuses. */
function useStayFix(done: TranslationKey, failed: TranslationKey, after?: () => void) {
  const t = useT()
  const queryClient = useQueryClient()
  return {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getOpenStaysQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getPlaceStayHistoryQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(listPlacesQueryKey) })
      toast.success(t(done))
      after?.()
    },
    onError: (error: unknown) => toast.error(refusalOf(error) ?? t(failed)),
  }
}

/**
 * What is put right on a running stay: when its clock really started (it
 * was tapped late or early), and who it is for when the wrong customer was
 * picked.
 */
export function StayCorrections({ stay, disabled }: { stay: StayViewModel; disabled?: boolean }) {
  const t = useT()
  const stayId = Number(stay.id)
  const [startOpen, setStartOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [startedAt, setStartedAt] = useState('')

  const correctStart = useMutation({
    ...correctStayStartMutation(),
    ...useStayFix('stayStartCorrected', 'failedToCorrectStay', () => setStartOpen(false)),
  })
  const changeCustomer = useMutation({
    ...changeStayCustomerMutation(),
    ...useStayFix('customerAssigned', 'failedToAssignCustomer'),
  })
  const nameOf = (user: KeycloakUser) => [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username

  return (
    <div className='flex flex-wrap justify-center gap-1'>
      <Button
        variant='ghost'
        size='sm'
        className='text-muted-foreground'
        disabled={disabled}
        onClick={() => {
          setStartedAt(toField(stay.startedAt))
          setStartOpen(true)
        }}
      >
        <Clock />
        {t('correctStayStart')}
      </Button>
      {stay.customerId && (
        <Button
          variant='ghost'
          size='sm'
          className='text-muted-foreground'
          disabled={disabled || changeCustomer.isPending}
          onClick={() => setPickerOpen(true)}
        >
          <UserCog />
          {t('changeStayCustomer')}
        </Button>
      )}

      <Dialog open={startOpen} onOpenChange={setStartOpen}>
        <DialogContent className='sm:max-w-sm'>
          <DialogHeader>
            <DialogTitle>{t('correctStayStart')}</DialogTitle>
            <DialogDescription>{t('correctStayStartHint')}</DialogDescription>
          </DialogHeader>
          <Field label={t('stayStartedAt')} htmlFor='stayStartedAt'>
            <Input
              id='stayStartedAt'
              type='datetime-local'
              dir='ltr'
              value={startedAt}
              onChange={(e) => setStartedAt(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type='button' variant='outline' onClick={() => setStartOpen(false)}>
              {t('cancel')}
            </Button>
            <Button
              disabled={!startedAt || correctStart.isPending}
              onClick={() =>
                correctStart.mutate({ path: { id: stayId }, body: { startedAt: new Date(startedAt).toISOString() } })
              }
            >
              {correctStart.isPending && <Spinner />}
              {t('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CustomerSearchDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelectCustomer={(picked) =>
          changeCustomer.mutate({ path: { id: stayId }, body: { customerId: picked.id, customerName: nameOf(picked) } })
        }
      />
    </div>
  )
}

/**
 * A stay ended by mistake runs again, as if it never stopped. Offered on
 * the place's last stay while nobody has paid for it and the place is free.
 */
export function ReopenStayButton({ stayId }: { stayId: number }) {
  const t = useT()
  const [asking, setAsking] = useState(false)
  const reopen = useMutation({
    ...reopenStayMutation(),
    ...useStayFix('stayReopened', 'failedToCorrectStay'),
  })
  return (
    <>
      <Button
        variant='ghost'
        size='sm'
        className='text-muted-foreground h-7 px-2'
        disabled={reopen.isPending}
        onClick={() => setAsking(true)}
      >
        <RotateCcw />
        {t('reopenStay')}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t('reopenStayQuestion')}
        desc={t('reopenStayConsequence')}
        confirmText={t('reopenStay')}
        handleConfirm={() => {
          reopen.mutate({ path: { id: stayId } })
          setAsking(false)
        }}
      />
    </>
  )
}
