import { CalendarClock, Pencil } from 'lucide-react'
import { type ReservationViewModel } from '@ninja/api/spaces'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { When } from '@/components/when'

/**
 * The reservation still to come on a free place: who, when, how many, and
 * the way in to put it right. Nothing for a place nobody has booked.
 */
export function NextReservation({
  reservation,
  onEdit,
}: {
  reservation: ReservationViewModel | undefined
  onEdit: (reservation: ReservationViewModel) => void
}) {
  const t = useT()
  if (!reservation?.for) return null
  return (
    <div className='bg-muted/50 flex max-w-sm items-center gap-2 rounded-lg px-3 py-2 text-sm'>
      <CalendarClock className='text-muted-foreground size-4 shrink-0' />
      <span className='min-w-0 flex-1 truncate'>
        {reservation.customerName || t('held')} · <When value={reservation.for} />
        {reservation.partySize ? ` · ${reservation.partySize}` : ''}
      </span>
      <Button variant='ghost' size='sm' onClick={() => onEdit(reservation)}>
        <Pencil />
        {t('edit')}
      </Button>
    </div>
  )
}
