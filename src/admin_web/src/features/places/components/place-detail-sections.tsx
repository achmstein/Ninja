import { useState } from 'react'
import { dayHeading, dayKey } from '@/lib/when'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { When } from '@/components/when'
import { CustomerSearchDialog } from '@/features/accounts/public'
import { formatEgp } from '@/features/orders/public'
import { ReservationOutcome } from '../reservations-history'
import {
  findOption,
  formatBillingHours,
  formatDuration,
  RESERVATION_COMPLETED,
  STAY_CANCELLED,
  stayBilledHours,
} from '../status'
import { displayName, HISTORY_PAGE } from './place-detail-panel-model'
import { ReopenStayButton } from './stay-corrections'
import type { usePlaceDetailPanel } from './use-place-detail'

type F = { f: Omit<ReturnType<typeof usePlaceDetailPanel>, `${string}Ref`> }

/** The customer picker and the confirms the panel's actions open */
export function PlaceDialogs({ f }: F) {
  return (
    <>
      <CustomerSearchDialog
        open={f.pickerFor != null}
        onOpenChange={(open) => {
          if (!open) f.setPickerFor(null)
        }}
        onSelectCustomer={(picked) => {
          const name = displayName(picked)
          if (f.pickerFor === 'assign') {
            f.actions.assignReservationCustomer(f.reservationId, picked.id, name)
          } else {
            f.actions.addMember(f.stayId, picked.id, name)
          }
          f.setPickerFor(null)
        }}
      />

      <ConfirmDialog
        open={f.confirmEnd}
        onOpenChange={f.setConfirmEnd}
        title={f.t('endTimeQuestion')}
        desc={f.estimate ? f.t('endTimeEstimate', { amount: formatEgp(f.estimate.amount) }) : undefined}
        cancelBtnText={f.t('keepGoing')}
        confirmText={f.t('end')}
        destructive
        isLoading={f.actions.isBusy}
        handleConfirm={() => f.actions.endStay(f.stayId, { onSuccess: () => f.setConfirmEnd(false) })}
      />

      <ConfirmDialog
        open={f.confirmCancel}
        onOpenChange={f.setConfirmCancel}
        title={f.t(f.held ? 'cancelHoldQuestion' : 'cancelTimeQuestion')}
        cancelBtnText={f.t('keepIt')}
        confirmText={f.t(f.held ? 'cancelHold' : 'cancelTime')}
        destructive
        isLoading={f.actions.isBusy}
        handleConfirm={() =>
          f.held
            ? f.actions.cancelReservation(f.reservationId, {
                onSuccess: () => f.setConfirmCancel(false),
              })
            : f.actions.cancelStay(f.stayId, {
                onSuccess: () => f.setConfirmCancel(false),
              })
        }
      />

      <ConfirmDialog
        open={f.pendingOption != null}
        onOpenChange={(open) => {
          if (!open) f.setPendingOption(null)
        }}
        title={f.t('switchToRateQuestion', {
          option: f.localized(findOption(f.stay?.tariff, f.pendingOption)?.name),
        })}
        cancelBtnText={f.t('keepRate', {
          option: f.localized(findOption(f.stay?.tariff, f.currentOption)?.name),
        })}
        confirmText={f.t('switchRate')}
        isLoading={f.actions.isBusy}
        handleConfirm={() => {
          if (f.pendingOption) {
            f.actions.changeOption(f.stayId, f.pendingOption, {
              onSuccess: () => f.setPendingOption(null),
            })
          }
        }}
      />

      <ConfirmDialog
        open={f.cancelOrder != null}
        onOpenChange={(open) => {
          if (!open) f.setCancelOrder(null)
        }}
        title={f.t('cancelOrderQuestion')}
        cancelBtnText={f.t('keepOrder')}
        confirmText={f.t('cancelOrderButton')}
        destructive
        handleConfirm={() => {
          if (f.cancelOrder != null) f.orderActions.cancel(f.cancelOrder)
          f.setCancelOrder(null)
        }}
      />

      <ConfirmDialog
        open={f.rejectOrder != null}
        onOpenChange={(open) => {
          if (!open) f.setRejectOrder(null)
        }}
        title={f.t('nobodyAtTheTableQuestion')}
        desc={f.t('nobodyAtTheTableDesc')}
        cancelBtnText={f.t('keepOrder')}
        confirmText={f.t('nobodyAtTheTable')}
        destructive
        handleConfirm={() => {
          if (f.rejectOrder != null) f.orderActions.rejectGuest(f.rejectOrder)
          f.setRejectOrder(null)
        }}
      />
    </>
  )
}

/** The f.place's past stays and past reservations, a page at a time */
export function PlaceHistory({ f }: F) {
  // The party put back at its table, once the question is answered
  const [reseating, setReseating] = useState<number | null>(null)
  return (
    <>
      {/* Past stays */}
      {f.timed && (
        <div className='p-4'>
          <h3 className='pb-1 text-sm font-medium'>{f.t('history')}</h3>
          {f.historyQuery.isLoading ? (
            <p className='text-muted-foreground py-4 text-sm'>{f.t('loading')}</p>
          ) : f.history.length === 0 ? (
            <p className='text-muted-foreground py-4 text-sm'>{f.t('noTimeYet')}</p>
          ) : (
            <>
              {f.history.map((item, index) => {
                const start = item.startedAt ?? item.createdAt
                const cancelled = Number(item.status) === STAY_CANCELLED
                // Ended by mistake: the last stay, unpaid, while nobody else has the place
                const reopenable = index === 0 && !cancelled && !item.paidAt && !f.running && !f.held && !f.seated
                const billed = stayBilledHours(item)
                return (
                  <div
                    key={String(item.id)}
                    className='flex items-center gap-3 border-b py-2.5 text-sm last:border-b-0'
                  >
                    <div className='w-20 shrink-0'>
                      <div className='font-medium'>{start && dayHeading(dayKey(start), f.locale, f.t)}</div>
                      {start && <When value={start} mode='time' className='text-muted-foreground block text-xs' />}
                    </div>
                    <span className={`min-w-0 flex-1 truncate ${item.customerName ? '' : 'text-muted-foreground'}`}>
                      {item.customerName || f.t('walkIn')}
                    </span>
                    {reopenable && <ReopenStayButton stayId={Number(item.id)} />}
                    {cancelled ? (
                      <span className='text-destructive text-xs'>{f.t('cancelled')}</span>
                    ) : (
                      <div className='text-end'>
                        <div className='font-mono font-medium tabular-nums'>
                          {item.startedAt && item.endedAt ? formatDuration(item.startedAt, item.endedAt) : '—'}
                        </div>
                        {billed > 0 && (
                          <div className='text-muted-foreground text-xs tabular-nums'>
                            {formatBillingHours(billed, f.t)} · {formatEgp(item.totalCost)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              {f.history.length >= f.historyLimit && (
                <Button
                  variant='ghost'
                  size='sm'
                  className='mt-2 w-full'
                  disabled={f.historyQuery.isFetching}
                  onClick={() => f.setHistoryLimit((limit) => limit + HISTORY_PAGE)}
                >
                  {f.t('loadMore')}
                </Button>
              )}
            </>
          )}
        </div>
      )}
      {/* Past reservations */}
      {f.features.reservations && (f.place.reservable || f.pastReservations.length > 0) && (
        <div className='border-t p-4'>
          <h3 className='pb-1 text-sm font-medium'>{f.t('reservationHistory')}</h3>
          {f.reservationsQuery.isLoading ? (
            <p className='text-muted-foreground py-4 text-sm'>{f.t('loading')}</p>
          ) : f.pastReservations.length === 0 ? (
            <p className='text-muted-foreground py-4 text-sm'>{f.t('noReservationsYet')}</p>
          ) : (
            <>
              {f.pastReservations.map((item, index) => {
                const when = item.for ?? item.createdAt
                // "Party left" pressed by mistake: the last party at a plain table, while it is still free
                const reseatable =
                  index === 0 &&
                  Number(item.status) === RESERVATION_COMPLETED &&
                  item.stayId == null &&
                  !f.running &&
                  !f.held &&
                  !f.seated
                return (
                  <div
                    key={String(item.id)}
                    className='flex items-center gap-3 border-b py-2.5 text-sm last:border-b-0'
                  >
                    <div className='w-20 shrink-0'>
                      <div className='font-medium'>{when && dayHeading(dayKey(when), f.locale, f.t)}</div>
                      {when && <When value={when} mode='time' className='text-muted-foreground block text-xs' />}
                    </div>
                    <span className={`min-w-0 flex-1 truncate ${item.customerName ? '' : 'text-muted-foreground'}`}>
                      {item.customerName || f.t('walkIn')}
                      {item.partySize ? (
                        <span className='text-muted-foreground'> · {f.t('partyOf', { count: item.partySize })}</span>
                      ) : null}
                    </span>
                    {reseatable && (
                      <Button
                        variant='ghost'
                        size='sm'
                        className='h-7 px-2'
                        onClick={() => setReseating(Number(item.id))}
                      >
                        {f.t('putPartyBack')}
                      </Button>
                    )}
                    <ReservationOutcome reservation={item} />
                  </div>
                )
              })}
              {f.pastReservations.length >= f.reservationLimit && (
                <Button
                  variant='ghost'
                  size='sm'
                  className='mt-2 w-full'
                  disabled={f.reservationsQuery.isFetching}
                  onClick={() => f.setReservationLimit((limit) => limit + HISTORY_PAGE)}
                >
                  {f.t('loadMore')}
                </Button>
              )}
            </>
          )}
        </div>
      )}
      <ConfirmDialog
        open={reseating != null}
        onOpenChange={(open) => !open && setReseating(null)}
        title={f.t('putPartyBackQuestion')}
        desc={f.t('putPartyBackConsequence')}
        confirmText={f.t('putPartyBack')}
        handleConfirm={() => {
          if (reseating != null) f.actions.reseatReservation(reseating)
          setReseating(null)
        }}
      />
    </>
  )
}
