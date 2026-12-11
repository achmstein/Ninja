import { useState } from 'react'
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  LogOut,
  Play,
  QrCode,
  Square,
  Star,
  TimerReset,
  User,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { type OrderSummary } from '@ninja/api/ordering'
import { type PlaceViewModel, type ReservationViewModel, type StayViewModel } from '@ninja/api/spaces'
import { Separator } from '@ninja/ui/separator'
import { formatWhen } from '@/lib/when'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PendingOrderCard, formatEgp } from '@/features/orders/public'
import {
  elapsedSeconds,
  findOption,
  formatBillingHours,
  formatClock,
  hasOptions,
  tariffLine,
  isHolding,
} from '../status'
import { NextReservation } from './next-reservation'
import { PlaceDialogs, PlaceHistory } from './place-detail-sections'
import { RateOptionToggle } from './rate-option-toggle'
import { StayCorrections } from './stay-corrections'
import { usePlaceDetailPanel } from './use-place-detail'

export interface PlaceDetailPanelProps {
  place: PlaceViewModel
  /** The running stay on the place, if any */
  stay: StayViewModel | undefined
  /** The next reservation on the place, if any; only one keeping it now shows */
  reservation: ReservationViewModel | undefined
  /** Submitted orders waiting on this place, oldest first */
  orders: OrderSummary[]
  onBack: () => void
  onHold: () => void
  onWalkIn: () => void
  /** A reservation at a timed place needs a rate picked before its clock starts */
  onStartHeld: (reservation: ReservationViewModel, mode: 'start' | 'confirm') => void
  /** Put right an open reservation: its place, time, party or customer */
  onEditReservation: (reservation: ReservationViewModel) => void
}

/**
 * Right-hand pane of the places master-detail: the place's clock (when it
 * has one) with its controls, the orders waiting on it with Confirm in
 * reach, and its past stays below.
 */
export function PlaceDetailPanel(props: PlaceDetailPanelProps) {
  const { place, stay, reservation, orders, onBack, onHold, onWalkIn, onEditReservation } = props
  const f = usePlaceDetailPanel(props)
  // Worked out here, not read off f, so TypeScript narrows the reservation and the seated booking with them
  const held = !f.running && reservation != null && isHolding(reservation)
  const seated = f.seated
  // The booking ends for good when the party is marked gone: asked first
  const [leaving, setLeaving] = useState<number | null>(null)
  return (
    <div className='flex h-full flex-col'>
      {/* Header */}
      <div className='flex flex-none items-center justify-between gap-2 border-b p-4'>
        <div className='flex min-w-0 items-center gap-3'>
          <Button size='icon' variant='ghost' className='-ms-2 sm:hidden' onClick={onBack} aria-label={f.t('goBack')}>
            <ArrowLeft className='rtl:rotate-180' />
          </Button>
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${f.placeStatus?.dotClass ?? 'bg-muted'}`} />
          <div className='min-w-0'>
            <h2 className='truncate text-sm font-semibold'>{f.localized(place.name)}</h2>
            <p className='text-muted-foreground truncate text-xs tabular-nums'>{tariffLine(place, f.t, f.localized)}</p>
          </div>
        </div>
        <Button size='icon' variant='ghost' onClick={f.copyQrLink} aria-label={f.t('copyPlaceLink')}>
          <QrCode className='h-4 w-4' />
        </Button>
      </div>

      <ScrollArea className='min-h-0 flex-1'>
        {/* Now: the clock and its controls; a plain table only has a
            "now" while somebody has reserved it or sits on their reservation */}
        {(f.timed || held || seated) && (
          <div className='border-b'>
            {stay && f.running ? (
              <div className='flex flex-col items-center gap-4 px-4 py-6'>
                <span className='font-mono text-5xl font-light tracking-widest tabular-nums'>
                  {formatClock(elapsedSeconds(stay, f.now))}
                </span>
                {f.currentOption && (
                  <p className='text-muted-foreground text-sm'>
                    {f.localized(findOption(stay.tariff, f.currentOption)?.name ?? stay.currentOptionName)}
                  </p>
                )}

                <StayCorrections stay={stay} disabled={f.actions.isBusy} />
                {hasOptions(stay.tariff) && (
                  <RateOptionToggle
                    className='w-full max-w-xs'
                    options={f.options}
                    value={f.currentOption}
                    onChange={(code) => {
                      if (code !== f.currentOption) f.setPendingOption(code)
                    }}
                    disabled={f.actions.isBusy}
                  />
                )}

                {f.members.length > 0 ? (
                  <div className='flex flex-wrap items-center justify-center gap-2'>
                    {f.members.map((member) => {
                      const isOwner = member.role === 'Owner'
                      return (
                        <Badge key={member.customerId} variant='outline' className='gap-1.5 py-1'>
                          {isOwner ? (
                            <Star className='h-3 w-3 fill-amber-400 text-amber-400' />
                          ) : (
                            <User className='h-3 w-3' />
                          )}
                          {member.customerName || f.t('walkIn')}
                          {!isOwner && (
                            <button
                              type='button'
                              aria-label={f.t('memberRemove')}
                              disabled={f.actions.isBusy}
                              onClick={() => f.actions.removeMember(f.stayId, member.customerId!)}
                            >
                              <X className='text-muted-foreground hover:text-destructive h-3 w-3' />
                            </button>
                          )}
                        </Badge>
                      )
                    })}
                    {/* Compact inline add so it reads as part of the chip row */}
                    <button
                      type='button'
                      disabled={f.actions.isBusy}
                      onClick={() => f.setPickerFor('member')}
                      className='text-muted-foreground hover:text-foreground hover:border-foreground/40 inline-flex items-center gap-1 rounded-md border border-dashed px-2 py-1 text-xs font-medium transition-colors disabled:opacity-50'
                    >
                      <UserPlus className='h-3 w-3' />
                      {f.t('add')}
                    </button>
                  </div>
                ) : (
                  <>
                    {stay.customerName && (
                      <p className='text-muted-foreground flex items-center gap-1 text-sm'>
                        <User className='h-3.5 w-3.5' />
                        {stay.customerName}
                      </p>
                    )}
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={f.actions.isBusy}
                      onClick={() => f.setPickerFor(stay.customerId ? 'member' : 'assign')}
                    >
                      <UserPlus />
                      {f.t(stay.customerId ? 'addCustomer' : 'assignCustomer')}
                    </Button>
                  </>
                )}

                {/* What the bill would say if the clock stopped now: time
                    per rate, rounded the way the server rounds */}
                {f.estimate && f.estimate.hours > 0 && (
                  <div className='w-full max-w-xs space-y-1 rounded-lg border p-3 text-sm'>
                    {f.estimate.lines
                      .filter((line) => line.hours > 0)
                      .map((line) => (
                        <div key={line.code} className='flex justify-between'>
                          <span className='text-muted-foreground'>{f.localized(line.name)}</span>
                          <span className='tabular-nums'>
                            {formatBillingHours(line.hours, f.t)} · {formatEgp(line.amount)}
                          </span>
                        </div>
                      ))}
                    <Separator className='my-2' />
                    <div className='flex justify-between font-semibold'>
                      <span>{f.t('estimate')}</span>
                      <span className='tabular-nums'>{formatEgp(f.estimate.amount)}</span>
                    </div>
                  </div>
                )}

                <div className='flex gap-2'>
                  <Button variant='outline' disabled={f.actions.isBusy} onClick={() => f.setConfirmCancel(true)}>
                    <X />
                    {f.t('cancelTime')}
                  </Button>
                  <Button variant='destructive' disabled={f.actions.isBusy} onClick={() => f.setConfirmEnd(true)}>
                    <Square />
                    {f.t('end')}
                  </Button>
                </div>
              </div>
            ) : seated ? (
              <div className='flex flex-col items-center gap-3 px-4 py-8'>
                <div className='flex size-16 items-center justify-center rounded-full bg-sky-500/10'>
                  <Users className='size-7 text-sky-500' />
                </div>
                <p className='font-medium'>{f.t('seated')}</p>
                <p className='text-muted-foreground flex items-center gap-1 text-sm'>
                  <User className='size-4' />
                  {seated.customerName || f.t('walkIn')}
                  {seated.partySize ? ` · ${f.t('partyOf', { count: seated.partySize })}` : ''}
                </p>
                {seated.seatedAt && (
                  <p className='text-muted-foreground text-sm tabular-nums'>
                    {f.t('seatedSince', {
                      time: formatWhen(seated.seatedAt, 'time', f.locale, f.t),
                    })}
                  </p>
                )}
                <Button
                  className='mt-2'
                  disabled={f.actions.isBusy}
                  onClick={() => setLeaving(Number(seated.reservationId))}
                >
                  <LogOut className='me-1 h-4 w-4 rtl:rotate-180' />
                  {f.t('partyLeft')}
                </Button>
              </div>
            ) : held ? (
              <div className='flex flex-col items-center gap-3 px-4 py-8'>
                <div className='flex size-16 items-center justify-center rounded-full bg-amber-500/10'>
                  <Clock className='size-7 text-amber-500' />
                </div>
                <p className='font-medium'>
                  {reservation.customerName ? f.t('heldFor', { name: reservation.customerName }) : f.t('held')}
                </p>
                {!reservation.customerId && (
                  <Button
                    variant='outline'
                    size='sm'
                    disabled={f.actions.isBusy}
                    onClick={() => f.setPickerFor('assign')}
                  >
                    <UserPlus />
                    {f.t('assignCustomer')}
                  </Button>
                )}
                {f.expiresInSeconds != null && (
                  <p className='font-mono text-sm text-amber-600 tabular-nums dark:text-amber-500'>
                    {f.t('expiresIn', {
                      countdown: formatClock(f.expiresInSeconds).slice(3),
                    })}
                  </p>
                )}
                {reservation.startOnConfirm && (
                  <p className='text-muted-foreground flex items-center gap-1.5 text-sm'>
                    <TimerReset className='size-4' />
                    {f.t('startsOnConfirm')}
                    {/* The rate the customer asked to start at */}
                    {reservation.requestedOptionName && (
                      <Badge variant='secondary'>{f.localized(reservation.requestedOptionName)}</Badge>
                    )}
                  </p>
                )}
                <div className='mt-2 flex flex-wrap justify-center gap-2'>
                  <Button variant='outline' disabled={f.actions.isBusy} onClick={() => f.setConfirmCancel(true)}>
                    <X />
                    {f.t('cancel')}
                  </Button>
                  <Button variant='outline' disabled={f.actions.isBusy} onClick={() => onEditReservation(reservation)}>
                    {f.t('edit')}
                  </Button>
                  {f.timed && (
                    <Button
                      variant={reservation.startOnConfirm ? 'default' : 'outline'}
                      disabled={f.actions.isBusy}
                      onClick={f.confirmHold}
                    >
                      <CheckCircle2 />
                      {f.t('confirm')}
                    </Button>
                  )}
                  {!reservation.startOnConfirm && (
                    <Button disabled={f.actions.isBusy} onClick={f.startHeld}>
                      {f.timed ? <Play className='me-1 h-4 w-4 rtl:rotate-180' /> : <CheckCircle2 />}
                      {f.t(f.timed ? 'start' : 'seatParty')}
                    </Button>
                  )}
                </div>
              </div>
            ) : f.outOfService ? (
              <div className='flex flex-col items-center gap-3 px-4 py-8'>
                <div className='bg-muted flex size-16 items-center justify-center rounded-full'>
                  <Wrench className='text-muted-foreground size-7' />
                </div>
                <p className='text-muted-foreground font-medium'>{f.t('outOfService')}</p>
              </div>
            ) : (
              <div className='flex flex-col items-center gap-3 px-4 py-8'>
                <div className='flex size-16 items-center justify-center rounded-full bg-green-500/10'>
                  <CheckCircle2 className='size-7 text-green-500' />
                </div>
                <p className='font-medium'>{f.t('available')}</p>
                <NextReservation reservation={reservation} onEdit={onEditReservation} />
                {place.description && f.localized(place.description) && (
                  <p className='text-muted-foreground max-w-sm text-center text-sm'>{f.localized(place.description)}</p>
                )}
                {/* Holding needs bookings, a walk-in the clock: a place that kept a
                    tariff from a bigger plan is a plain table without them */}
                <div className='mt-2 flex gap-2'>
                  {f.features.reservations && (
                    <Button variant='outline' onClick={onHold}>
                      <CalendarClock />
                      {f.t('hold')}
                    </Button>
                  )}
                  {f.features.timeBilling && (
                    <Button onClick={onWalkIn}>
                      <Play className='me-1 h-4 w-4 rtl:rotate-180' />
                      {f.t('startWalkIn')}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders waiting on the place, with Confirm in reach */}
        {(orders.length > 0 || !f.timed) && (
          <div className='space-y-3 border-b p-4'>
            <h3 className='text-sm font-medium'>
              {f.t('pendingOrders')}
              {orders.length > 0 && (
                <span className='text-muted-foreground ms-2 font-normal tabular-nums'>{orders.length}</span>
              )}
            </h3>
            {orders.length === 0 ? (
              <p className='text-muted-foreground text-sm'>{f.t('noOrdersForTable')}</p>
            ) : (
              // The board's tickets, as many across as fit at a comfortable
              // width rather than one stretched across the panel; the place
              // is the panel's heading, so the card does not repeat it
              <div className='grid [grid-template-columns:repeat(auto-fill,minmax(22rem,1fr))] items-start gap-4'>
                {orders.map((order) => (
                  <PendingOrderCard
                    key={String(order.orderNumber)}
                    summary={order}
                    nowMs={f.now}
                    hidePlace
                    onConfirm={() => f.orderActions.confirm(Number(order.orderNumber))}
                    onCancel={() => f.setCancelOrder(Number(order.orderNumber))}
                    onRejectGuest={() => f.setRejectOrder(Number(order.orderNumber))}
                    isActing={Number(f.orderActions.actingOrderNumber) === Number(order.orderNumber)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <PlaceHistory f={f} />
      </ScrollArea>
      <PlaceDialogs f={f} />
      <ConfirmDialog
        open={leaving != null}
        onOpenChange={(open) => {
          if (!open) setLeaving(null)
        }}
        title={f.t('partyLeftQuestion')}
        desc={f.t('partyLeftConsequence')}
        confirmText={f.t('partyLeft')}
        handleConfirm={() => {
          if (leaving != null) f.actions.completeReservation(leaving)
          setLeaving(null)
        }}
      />
    </div>
  )
}
