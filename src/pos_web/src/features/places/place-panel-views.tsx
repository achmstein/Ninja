import { CheckCircle2, Clock, Play, Receipt, Square, TimerReset, User, UserPlus, X } from 'lucide-react'
import type { ReservationViewModel, StayViewModel } from '@ninja/api/spaces/types.gen'
import { toNumber } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { RateOptionToggle } from './rate-option-toggle'
import { formatBillingHours, formatClock, hasOptions, optionSeconds, tariffOptions } from './status'
import { StayMembers } from './stay-members'
import type { PlacePanelState } from './use-place-panel'

/** A running clock: its time, its rate and how long on each, its people, the way to its bill and to end it */
export function RunningView({ panel, stay }: { panel: PlacePanelState; stay: StayViewModel }) {
  const {
    t,
    localized,
    money,
    navigate,
    actions,
    now,
    setConfirmEnd,
    setConfirmCancel,
    setPendingOption,
    ticket,
    currentCode,
    elapsed,
    used,
    billed,
    billedLabel,
    close,
  } = panel
  return (
    <div className='flex flex-col items-center gap-4'>
      <span className='type-figure font-mono tracking-widest'>{formatClock(elapsed)}</span>
      {used.length > 0 && hasOptions(stay.tariff) && (
        <div className='text-muted-foreground type-detail flex gap-4 font-mono'>
          {used.map((o) => (
            <span key={o.code}>
              {localized(o.name)} {formatClock(optionSeconds(stay, o.code, now))}
            </span>
          ))}
        </div>
      )}

      {hasOptions(stay.tariff) && (
        <RateOptionToggle
          className='w-full'
          options={tariffOptions(stay.tariff)}
          value={currentCode}
          onChange={(code) => {
            if (code !== currentCode) setPendingOption(code)
          }}
          disabled={actions.isBusy}
        />
      )}

      <StayMembers stay={stay} />

      {/* Billed hours in rounding steps; hidden until the first step
          lands, like the admin panel */}
      {billed > 0 && (
        <div className='type-detail w-full rounded-xl border p-3'>
          {(stay.costs ?? [])
            .filter((c) => Number(c.hours ?? 0) > 0)
            .map((c) => (
              <div key={c.optionCode} className='flex justify-between'>
                <span className='text-muted-foreground'>
                  {hasOptions(stay.tariff) ? localized(c.optionName) : t('time')}
                </span>
                <span className='tabular-nums'>{formatBillingHours(c.hours, t)}</span>
              </div>
            ))}
          <Separator className='my-2' />
          <div className='flex justify-between font-semibold'>
            <span>{t('billedHours')}</span>
            <span className='tabular-nums'>{billedLabel}</span>
          </div>
        </div>
      )}

      <div className='flex w-full flex-col gap-2'>
        {ticket && (
          <Button
            variant='outline'
            size='lg'
            className='h-12'
            onClick={() => {
              close()
              // The bill opens as the sale screen, its lines beside the menu
              navigate({ to: '/order/$ticketId', params: { ticketId: String(toNumber(ticket.id)) } })
            }}
          >
            <Receipt className='size-5' />
            {t('openTicketAction')} · {money(ticket.total)}
          </Button>
        )}
        <Button
          variant='destructive'
          size='lg'
          className='h-12'
          disabled={actions.isBusy}
          onClick={() => setConfirmEnd(true)}
        >
          <Square className='size-5' />
          {t('endSessionButton')}
        </Button>
        <Button
          variant='ghost'
          className='text-muted-foreground h-11'
          disabled={actions.isBusy}
          onClick={() => setConfirmCancel(true)}
        >
          <X className='size-4' />
          {t('cancelSessionButton')}
        </Button>
      </div>
    </div>
  )
}

/** A reserved place: who holds it, until when, and seating them, naming them or letting it go */
export function HeldView({ panel, reservation }: { panel: PlacePanelState; reservation: ReservationViewModel }) {
  const {
    place,
    onStarted,
    onSeated,
    t,
    localized,
    actions,
    setStartOpen,
    setConfirmCancel,
    setPickerFor,
    timed,
    reservationId,
    expiresIn,
    close,
  } = panel
  return (
    <div className='flex flex-col items-center gap-3 py-2'>
      <div className='flex size-16 items-center justify-center rounded-full bg-amber-500/10'>
        <Clock className='size-7 text-amber-500' />
      </div>
      <p className='type-heading'>{timed ? t('readyToStart') : t('statusReserved')}</p>
      {reservation.customerName ? (
        <p className='text-muted-foreground flex items-center gap-1'>
          <User className='size-4' />
          {reservation.customerName}
          {reservation.partySize ? ` · ${t('partyOf', { count: reservation.partySize })}` : ''}
        </p>
      ) : (
        <Button variant='outline' className='h-11' disabled={actions.isBusy} onClick={() => setPickerFor('assign')}>
          <UserPlus className='size-4' />
          {t('assignCustomer')}
        </Button>
      )}
      {expiresIn != null && (
        <p className='type-detail font-mono text-amber-600 tabular-nums dark:text-amber-500'>
          {t('expiresIn', {
            countdown: formatClock(expiresIn).slice(3),
          })}
        </p>
      )}
      {/* The customer asked for the clock to start the moment the
          counter confirms the reservation, at the rate they picked:
          one tap does both */}
      {reservation.startOnConfirm && (
        <p className='text-muted-foreground type-detail flex items-center gap-1.5'>
          <TimerReset className='size-4' />
          {t('startsOnConfirm')}
          {reservation.requestedOptionName && (
            <Badge variant='secondary'>{localized(reservation.requestedOptionName)}</Badge>
          )}
        </p>
      )}
      <div className='mt-2 grid w-full grid-cols-2 gap-2'>
        <Button
          variant='outline'
          size='lg'
          className='h-12'
          disabled={actions.isBusy}
          onClick={() => setConfirmCancel(true)}
        >
          <X className='size-5' />
          {t('cancel')}
        </Button>
        {!timed ? (
          <Button
            size='lg'
            className='h-12'
            disabled={actions.isBusy}
            onClick={() =>
              actions.seat(reservationId, null, false, {
                onSuccess: () => {
                  if (!place) return
                  close()
                  onSeated?.(place)
                },
              })
            }
          >
            <CheckCircle2 className='size-5' />
            {t('seatParty')}
          </Button>
        ) : reservation.startOnConfirm ? (
          <Button
            size='lg'
            className='h-12'
            disabled={actions.isBusy}
            onClick={() =>
              actions.confirm(reservationId, true, {
                onSuccess: () => {
                  if (!place) return
                  close()
                  onStarted?.(toNumber(place.id))
                },
              })
            }
          >
            <Play className='size-5 rtl:rotate-180' />
            {t('confirmHold')}
          </Button>
        ) : (
          <Button size='lg' className='h-12' disabled={actions.isBusy} onClick={() => setStartOpen(true)}>
            <Play className='size-5 rtl:rotate-180' />
            {t('startSession')}
          </Button>
        )}
      </div>
    </div>
  )
}
