import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { type PlaceViewModel, type ReservationViewModel } from '@ninja/api/spaces'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/field'
import { CustomerSearchDialog, type KeycloakUser } from '@/features/accounts/public'
import { changeReservationMutation } from '../api/mutations'
import { getOpenReservationsQueryKey } from '../api/queries'

/** A moment as the browser's date-and-time field wants it: local, to the minute. */
const toField = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const nameOf = (user: KeycloakUser) => [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username

interface EditReservationDialogProps {
  reservation: ReservationViewModel | null
  /** The branch's places; the reservation can move to any that takes reservations */
  places: PlaceViewModel[]
  onOpenChange: (open: boolean) => void
}

/**
 * Put right an open reservation that was taken down wrong: another place,
 * another time, the party's size, the note, or who it is for. Only while
 * nobody has sat down; after that it is the floor's.
 */
export function EditReservationDialog({ reservation, places, onOpenChange }: EditReservationDialogProps) {
  const t = useT()
  return (
    <Dialog open={reservation != null} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('editReservation')}</DialogTitle>
          <DialogDescription>{t('editReservationHint')}</DialogDescription>
        </DialogHeader>
        {reservation && (
          <ReservationForm
            key={String(reservation.id)}
            reservation={reservation}
            places={places}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ReservationForm({
  reservation,
  places,
  onClose,
}: {
  reservation: ReservationViewModel
  places: PlaceViewModel[]
  onClose: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const [placeId, setPlaceId] = useState(String(reservation.placeId))
  const whenNow = toField(reservation.for)
  const [when, setWhen] = useState(whenNow)
  const [partySize, setPartySize] = useState(reservation.partySize == null ? '' : String(reservation.partySize))
  const [notes, setNotes] = useState(reservation.notes ?? '')
  const [guestName, setGuestName] = useState(reservation.customerId ? '' : (reservation.customerName ?? ''))
  const [customer, setCustomer] = useState<KeycloakUser | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [error, setError] = useState('')

  // Where it can go: this one, and every other place that takes reservations
  const choices = places.filter((p) => String(p.id) === String(reservation.placeId) || (p.reservable && p.isActive))

  const save = useMutation({
    ...changeReservationMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getOpenReservationsQueryKey) })
      toast.success(t('reservationChanged'))
      onClose()
    },
    onError: (e) => setError(refusalOf(e) ?? t('failedToChangeReservation')),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const size = partySize.trim() === '' ? null : Number(partySize)
    if (size !== null && (!Number.isInteger(size) || size < 1)) {
      setError(t('partySizeAtLeastOne'))
      return
    }
    setError('')
    save.mutate({
      path: { id: Number(reservation.id) },
      body: {
        placeId: Number(placeId),
        // Untouched, the time is left out and the reservation keeps the one it has
        for: when && when !== whenNow ? new Date(when).toISOString() : null,
        partySize: size,
        notes: notes.trim() || null,
        customerId: customer?.id ?? null,
        customerName: customer ? nameOf(customer) : reservation.customerId ? null : guestName.trim(),
      },
    })
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      <Field label={t('customer')}>
        <div className='flex items-center gap-2'>
          {customer || reservation.customerId ? (
            <span className='min-w-0 flex-1 truncate text-sm font-medium'>
              {customer ? nameOf(customer) : reservation.customerName}
            </span>
          ) : (
            <Input
              className='flex-1'
              placeholder={t('holdNamePlaceholder')}
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
          )}
          <Button type='button' variant='outline' size='sm' onClick={() => setPickerOpen(true)}>
            <Search />
            {t('changeCustomer')}
          </Button>
        </div>
      </Field>
      <Field label={t('place')} htmlFor='reservationPlace'>
        <Select value={placeId} onValueChange={setPlaceId}>
          <SelectTrigger id='reservationPlace' className='w-full'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {choices.map((p) => (
              <SelectItem key={String(p.id)} value={String(p.id)}>
                {localized(p.name)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <div className='grid grid-cols-2 gap-3'>
        {/* A reservation for now has no time to move */}
        {reservation.for && (
          <Field label={t('reservationTime')} htmlFor='reservationWhen'>
            <Input
              id='reservationWhen'
              type='datetime-local'
              dir='ltr'
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </Field>
        )}
        <Field label={t('partySize')} htmlFor='reservationParty'>
          <Input
            id='reservationParty'
            type='number'
            min={1}
            inputMode='numeric'
            value={partySize}
            onChange={(e) => setPartySize(e.target.value)}
          />
        </Field>
      </div>
      <Field label={t('notesOptional')} htmlFor='reservationNotes'>
        <Textarea id='reservationNotes' rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      {error && (
        <p role='alert' className='text-destructive text-sm'>
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button type='submit' disabled={save.isPending}>
          {save.isPending && <Spinner />}
          {t('save')}
        </Button>
      </DialogFooter>
      <CustomerSearchDialog open={pickerOpen} onOpenChange={setPickerOpen} onSelectCustomer={setCustomer} />
    </form>
  )
}
