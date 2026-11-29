import { CheckCircle2, Clock, LogOut, Play, Receipt, User, Users, Wrench } from 'lucide-react'
import type { PlaceViewModel, ReservationViewModel, StayViewModel } from '@ninja/api/spaces/types.gen'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { CustomerCard } from '@/features/customer/customer-card'
import { CustomerSearch } from '@/features/customer/customer-search'
import { HeldView, RunningView } from './place-panel-views'
import { StartStayDialog } from './start-stay-dialog'
import { placeStatusDot, tariffLine } from './status'
import { usePlacePanel } from './use-place-panel'

export type PlacePanelProps = {
  /** The place to show; null keeps the panel closed. */
  place: PlaceViewModel | null
  /** The running stay on it, if any. */
  stay: StayViewModel | undefined
  /** The next reservation on it, if any; only one keeping the place now shows. */
  reservation?: ReservationViewModel | undefined
  onOpenChange: (open: boolean) => void
  /**
   * A clock started from here. The panel closes; the floor takes the
   * till to the bill, where the running stay's card lives.
   */
  onStarted?: (placeId: number) => void
  /** A reservation at a plain table was seated, or its party's bill is asked for: the floor opens it. */
  onSeated?: (place: PlaceViewModel) => void
}

/**
 * One place's live state and every control the till has for it — the
 * admin panel's "now" section, sized for a thumb. A timed place shows its
 * clock; any place shows who reserved it. Hours here; the money is the
 * ticket's, one tap away while the clock runs.
 */
export function PlacePanel(props: PlacePanelProps) {
  const panel = usePlacePanel(props)
  const {
    stay,
    place,
    reservation,
    onOpenChange,
    onStarted,
    onSeated,
    t,
    features,
    localized,
    money,
    actions,
    open,
    startOpen,
    setStartOpen,
    confirmEnd,
    setConfirmEnd,
    confirmCancel,
    setConfirmCancel,
    pendingOption,
    setPendingOption,
    pickerFor,
    setPickerFor,
    cardFor,
    setCardFor,
    running,
    held,
    seated,
    timed,
    outOfService,
    stayId,
    reservationId,
    currentCode,
    billedLabel,
    optionName,
    timeOf,
    close,
  } = panel

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className='max-h-[95svh] gap-4'>
          <DialogHeader>
            <DialogTitle className='type-title flex items-center gap-2'>
              <span
                className={cn('size-3 shrink-0 rounded-full', placeStatusDot[Number(place?.status ?? 0)] ?? 'bg-muted')}
              />
              {localized(place?.name)}
            </DialogTitle>
            <DialogDescription className='type-body tabular-nums'>
              {timed
                ? `${tariffLine(place?.tariff, money, localized)} ${t('perHour')}`
                : localized(place?.description) || t('table')}
            </DialogDescription>
          </DialogHeader>

          {running && stay ? (
            <RunningView panel={panel} stay={stay} />
          ) : seated ? (
            <div className='flex flex-col items-center gap-3 py-2'>
              <div className='flex size-16 items-center justify-center rounded-full bg-sky-500/10'>
                <Users className='size-7 text-sky-500' />
              </div>
              <p className='type-heading'>{t('partySeated')}</p>
              <p className='text-muted-foreground flex items-center gap-1'>
                <User className='size-4' />
                {seated.customerName || t('table')}
                {seated.partySize ? ` · ${t('partyOf', { count: seated.partySize })}` : ''}
              </p>
              {seated.seatedAt && (
                <p className='text-muted-foreground type-detail tabular-nums'>
                  {t('seatedSince', { time: timeOf(seated.seatedAt) })}
                </p>
              )}
              <div className='mt-2 grid w-full grid-cols-2 gap-2'>
                <Button
                  variant='outline'
                  size='lg'
                  className='h-12'
                  disabled={actions.isBusy}
                  onClick={() => {
                    if (!place) return
                    close()
                    onSeated?.(place)
                  }}
                >
                  <Receipt className='size-5' />
                  {t('openTicketAction')}
                </Button>
                <Button
                  size='lg'
                  className='h-12'
                  disabled={actions.isBusy}
                  onClick={() =>
                    actions.completeReservation(toNumber(seated.reservationId), {
                      onSuccess: close,
                    })
                  }
                >
                  <LogOut className='size-5 rtl:rotate-180' />
                  {t('partyLeft')}
                </Button>
              </div>
            </div>
          ) : held && reservation ? (
            <HeldView panel={panel} reservation={reservation} />
          ) : outOfService ? (
            <div className='flex flex-col items-center gap-3 py-4'>
              <div className='bg-muted flex size-16 items-center justify-center rounded-full'>
                <Wrench className='text-muted-foreground size-7' />
              </div>
              <p className='text-muted-foreground type-heading'>{t('underMaintenance')}</p>
            </div>
          ) : (
            <div className='flex flex-col items-center gap-3 py-2'>
              <div className='flex size-16 items-center justify-center rounded-full bg-green-500/10'>
                <CheckCircle2 className='size-7 text-green-500' />
              </div>
              <p className='type-heading'>{t('statusAvailable')}</p>
              {localized(place?.description) && (
                <p className='text-muted-foreground type-detail max-w-sm text-center'>
                  {localized(place?.description)}
                </p>
              )}
              {/* Reserve only where the place takes bookings (its switch in the admin) */}
              <div
                className={cn(
                  'mt-2 grid w-full gap-2',
                  features.reservations && place?.canReserve !== false && 'grid-cols-2'
                )}
              >
                {features.reservations && place?.canReserve !== false && (
                  <Button
                    variant='outline'
                    size='lg'
                    className='h-12'
                    disabled={actions.isBusy}
                    onClick={() => actions.reserve(toNumber(place?.id), null)}
                  >
                    <Clock className='size-5' />
                    {t('reserve')}
                  </Button>
                )}
                <Button size='lg' className='h-12' disabled={actions.isBusy} onClick={() => setStartOpen(true)}>
                  <Play className='size-5 rtl:rotate-180' />
                  {t('startSession')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <StartStayDialog
        place={startOpen ? place : null}
        reservation={held ? reservation : null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setStartOpen(false)
        }}
        onStarted={() => {
          if (!place) return
          close()
          onStarted?.(toNumber(place.id))
        }}
      />

      <CustomerCard customer={cardFor} onOpenChange={(isOpen) => !isOpen && setCardFor(null)} />
      <CustomerSearch
        accountsOnly
        open={pickerFor != null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPickerFor(null)
        }}
        onPick={(picked) => {
          if (picked.id) {
            if (pickerFor === 'assign') actions.assignReservationCustomer(reservationId, picked.id, picked.name)
            else actions.addMember(stayId, picked.id, picked.name)
          }
          setPickerFor(null)
        }}
      />

      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title={t('endThisSession')}
        description={t('endSessionBilledAt', { hours: billedLabel })}
        cancelLabel={t('keepPlaying')}
        actionLabel={t('endSessionButton')}
        destructive
        onAction={() => actions.endStay(stayId)}
      />

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={running ? t('cancelThisSession') : t('cancelThisReservation')}
        description={running ? t('cancelSessionHint') : undefined}
        cancelLabel={t('keepIt')}
        actionLabel={running ? t('cancelSessionButton') : t('cancelReservation')}
        destructive
        // Close the panel once cancelled — otherwise it falls through to the
        // "available" state, re-showing the Start/Reserve options as if
        // prompting to start again.
        onAction={() =>
          running
            ? actions.cancelStay(stayId, { onSuccess: close })
            : actions.cancelReservation(reservationId, { onSuccess: close })
        }
      />

      <ConfirmDialog
        open={pendingOption != null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPendingOption(null)
        }}
        title={t('switchToModeQuestion', { mode: optionName(pendingOption) })}
        cancelLabel={t('keepCurrent', { mode: optionName(currentCode) })}
        actionLabel={t('switchMode')}
        onAction={() => {
          if (pendingOption) actions.changeOption(stayId, pendingOption)
        }}
      />
    </>
  )
}
