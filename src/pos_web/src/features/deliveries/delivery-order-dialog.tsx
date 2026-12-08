import { useState } from 'react'
import { AlertTriangle, Banknote, Bike, Check, ExternalLink, Truck, Undo2, X } from 'lucide-react'
import { Button } from '@ninja/ui/button'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber, useMoney } from '@/lib/money'
import { defaultDisposition, type StockDisposition } from '@/lib/stock-disposition'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { StockDispositionChoice } from '@/components/stock-disposition-choice'
import { CourierPicker } from './courier-picker'
import { DeliveryDetails, DeliveryFeeRow } from './delivery-details'
import { cashDifference, laneOf } from './delivery-format'
import { Confirm, RiderRow } from './delivery-order-dialog-parts'
import { useDeliveryActions, useRiders, type BoardDelivery } from './use-deliveries'

/** A step that settles money or can't be undone asks once more before it goes */
type Asking = 'delivered' | 'courierDelivered' | 'cash' | 'cancel' | 'failed' | null

/**
 * One delivery: where it goes and what is in it, who has it, and what the till
 * can do next: give it to a rider or a courier company or take it back, say it
 * left or arrived for a rider whose phone can't (and always for a courier, with
 * what the courier collected), say it couldn't be delivered and then that it is
 * back (and cancel it), or take a rider's cash in, counted.
 */
export function DeliveryOrderDialog({
  order,
  onOpenChange,
}: {
  order: BoardDelivery | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={order != null} onOpenChange={onOpenChange}>
      {/* Two sides while there is something to do with it: the order, and the till's next step */}
      <DialogContent size={order && laneOf(order) !== 'done' ? 'xl' : 'md'} className='gap-0 p-0'>
        {/* Keyed by the order, so a confirm half-asked for one is never carried to another */}
        {order && (
          <DeliveryOrderBody key={toNumber(order.orderNumber)} order={order} close={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}

/** The riders who can take it now first, in the order they came otherwise */
const readyFirst = <T extends { signedIn?: boolean; onDuty?: boolean }>(riders: readonly T[]): T[] => [
  ...riders.filter((r) => r.signedIn && r.onDuty),
  ...riders.filter((r) => !(r.signedIn && r.onDuty)),
]

function DeliveryOrderBody({ order, close }: { order: BoardDelivery; close: () => void }) {
  const t = useT()
  const localized = useLocalized()
  const money = useMoney()
  const actions = useDeliveryActions()
  const [asking, setAsking] = useState<Asking>(null)
  const [reason, setReason] = useState('')
  // A rider who is off duty, or whose app was never opened, picked: asked once more before it is theirs
  const [unready, setUnready] = useState<{ userId: string; name: string; signedIn: boolean } | null>(null)
  const total = toNumber(order.total)
  const [cash, setCash] = useState(String(total))

  const d = order.delivery
  const lane = laneOf(order)
  const out = d.outAt != null
  const [disposition, setDisposition] = useState<StockDisposition>(defaultDisposition(out))
  const choosing = lane === 'waiting' || (lane === 'withRider' && !out)
  const riders = useRiders(choosing)
  const id = toNumber(order.orderNumber)
  const courier = d.courierProvider != null
  // A courier company is named for its steps as a rider is: the company, then who it sent
  const rider = courier ? [d.courierProvider, d.courierName].filter(Boolean).join(' · ') : (d.riderName ?? '')
  // What a courier collects: the bill, or nothing when it was paid online ahead
  const toCollect = toNumber(order.toCollect ?? order.total)
  const [courierCash, setCourierCash] = useState(String(toCollect))
  const courierCollected = Number(courierCash.replace(',', '.'))
  const courierCashOk = courierCash.trim() !== '' && Number.isFinite(courierCollected) && courierCollected >= 0
  const collected = Number(cash.replace(',', '.'))
  const difference = cashDifference(Number.isFinite(collected) ? collected : null, total)
  const go = (act: () => void, closes = false) => {
    act()
    setAsking(null)
    if (closes) close()
  }

  return (
    <>
      {/* Who it is for, first; the order's number is the small print */}
      <DialogHeader className='border-b px-6 py-4 text-start'>
        <DialogTitle className='type-title'>{order.customerName || t('customer')}</DialogTitle>
        <DialogDescription className='type-detail tabular-nums'>{t('orderNumber', { id })}</DialogDescription>
      </DialogHeader>
      <div className={cn('grid', lane !== 'done' && 'sm:grid-cols-[1.15fr_1fr]')}>
        {/* The order: where it goes, what is in it, what the rider collects */}
        <div className='flex min-w-0 flex-col gap-5 px-6 py-5'>
          <DeliveryDetails delivery={d} plain />
          <ul className='type-body flex flex-col gap-1.5'>
            {/* The count and the name apart, so an English item name in Arabic still reads count first */}
            {(order.items ?? []).map((item, i) => (
              <li key={`${localized(item.productName)}-${i}`} className='flex items-baseline gap-2'>
                <span className='text-muted-foreground w-7 shrink-0 tabular-nums'>{toNumber(item.units)}×</span>
                <span className='min-w-0 flex-1'>{localized(item.productName)}</span>
                <span className='text-muted-foreground type-detail tabular-nums'>
                  {money(toNumber(item.unitPrice) * toNumber(item.units))}
                </span>
              </li>
            ))}
            <li className='ps-9'>
              <DeliveryFeeRow delivery={d} />
            </li>
          </ul>
          {/* The one figure of the pop-up: what is collected at the door (the bill, when it was paid ahead) */}
          <div className='flex items-baseline justify-between gap-3 border-t pt-3'>
            <span className='text-muted-foreground type-detail'>
              {!courier && toCollect === total ? t('deliveryRiderCollects') : t('total')}
            </span>
            <span className='type-title tabular-nums'>{money(order.total)}</span>
          </div>
        </div>

        {/* What the till does next, on a side of its own */}
        {lane !== 'done' && (
          <div className='bg-muted/40 flex min-w-0 flex-col gap-3 px-6 py-5 max-sm:border-t sm:border-s'>
            {d.failureReason && (
              <p className='type-detail flex items-start gap-1.5 text-amber-700 dark:text-amber-400'>
                <AlertTriangle className='mt-0.5 size-4 shrink-0' aria-hidden />
                {d.failureReason}
              </p>
            )}
            {/* A connected company: its system has the job, who it sent, and where to follow the courier */}
            {courier && d.courierJobId && (
              <div className='bg-background type-detail flex flex-col gap-1.5 rounded-lg border px-3 py-2'>
                <span className='flex items-start gap-1.5'>
                  <Truck className='text-muted-foreground mt-0.5 size-4 shrink-0' aria-hidden />
                  <span>
                    {d.courierName ? (
                      <>
                        <bdi className='font-medium'>{d.courierName}</bdi>
                        {d.courierPhone && (
                          <span className='text-muted-foreground'>
                            {' · '}
                            <bdi dir='ltr'>{d.courierPhone}</bdi>
                          </span>
                        )}
                      </>
                    ) : !out ? (
                      t('deliveryCourierWaiting')
                    ) : null}
                    <span className='text-muted-foreground type-caption block'>
                      {t('deliveryCourierSystemHas', { name: d.courierProvider ?? '' })}
                    </span>
                  </span>
                </span>
                {d.courierTrackingUrl?.toLowerCase().startsWith('https://') && (
                  <a
                    href={d.courierTrackingUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-primary inline-flex items-center gap-1.5 self-start font-medium underline-offset-4 hover:underline'
                  >
                    <ExternalLink className='size-4' aria-hidden />
                    {t('deliveryCourierTrack')}
                  </a>
                )}
              </div>
            )}
            {/* For a rider whose phone cannot say it (a flat battery, no app): the
                till says it left, then that it arrived or couldn't be */}
            {lane === 'withRider' && (
              <div className='flex flex-col gap-2'>
                <span className='type-heading flex items-center gap-2'>
                  {courier ? (
                    <Truck className='size-5 shrink-0' aria-hidden />
                  ) : (
                    <Bike className='size-5 shrink-0' aria-hidden />
                  )}
                  <bdi className='min-w-0 truncate'>{t('deliveryWith', { name: rider })}</bdi>
                </span>
                <p className='text-muted-foreground type-detail'>
                  {out ? t('deliveryOnTheWay') : t('deliveryNotOutYet')}{' '}
                  {courier ? t('deliveryForCourier', { name: rider }) : t('deliveryForRider', { name: rider })}
                </p>
                {!out ? (
                  <Button className='h-12' disabled={actions.busy} onClick={() => actions.markOut(id)}>
                    <Bike className='size-4' />
                    {t('deliveryMarkOut')}
                  </Button>
                ) : asking === 'courierDelivered' ? (
                  // A courier's delivery is said with what was collected: that settles the bill to the company
                  <div className='flex flex-col gap-2'>
                    {toCollect === 0 ? (
                      <p className='text-muted-foreground type-detail'>{t('deliveryCourierPaidOnline')}</p>
                    ) : (
                      <>
                        <Label htmlFor='courier-collected'>{t('deliveryCourierCollected')}</Label>
                        <Input
                          id='courier-collected'
                          value={courierCash}
                          onChange={(e) => setCourierCash(e.target.value)}
                          inputMode='decimal'
                          dir='ltr'
                          className='bg-background h-12 text-lg tabular-nums'
                          autoComplete='off'
                        />
                      </>
                    )}
                    <Confirm
                      text={t('deliveryCourierDeliveredConfirm', {
                        name: rider,
                        amount: money(courierCashOk ? courierCollected : 0),
                      })}
                      busy={actions.busy || !courierCashOk}
                      onConfirm={() =>
                        go(() => actions.courierDelivered(id, toCollect === 0 ? 0 : courierCollected), true)
                      }
                      onCancel={() => setAsking(null)}
                    />
                  </div>
                ) : asking === 'delivered' ? (
                  <Confirm
                    text={t('deliveryDeliveredConfirm', { name: rider })}
                    busy={actions.busy}
                    onConfirm={() => go(() => actions.markDelivered(id))}
                    onCancel={() => setAsking(null)}
                  />
                ) : asking === 'failed' ? (
                  <div className='flex flex-col gap-2'>
                    <Label htmlFor='failure-reason'>{t('deliveryFailureReason')}</Label>
                    <Input
                      id='failure-reason'
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={t('deliveryFailureReasonHint')}
                      className='bg-background h-11'
                      maxLength={300}
                      autoComplete='off'
                    />
                    <Confirm
                      busy={actions.busy}
                      onConfirm={() => go(() => actions.markFailed(id, reason))}
                      onCancel={() => setAsking(null)}
                    />
                  </div>
                ) : (
                  <div className='flex flex-col gap-2'>
                    <Button
                      className='h-12'
                      disabled={actions.busy}
                      onClick={() => setAsking(courier ? 'courierDelivered' : 'delivered')}
                    >
                      <Check className='size-4' />
                      {t('deliveryMarkDelivered')}
                    </Button>
                    <Button
                      variant='outline'
                      className='h-11'
                      disabled={actions.busy}
                      onClick={() => setAsking('failed')}
                    >
                      <AlertTriangle className='size-4' />
                      {t('deliveryMarkFailed')}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {choosing && (
              <div className='flex flex-col gap-2'>
                <span className={lane === 'waiting' ? 'type-heading' : 'text-muted-foreground type-detail font-medium'}>
                  {t('deliveryGiveTo')}
                </span>
                {riders.isLoading ? (
                  <Skeleton className='h-28' />
                ) : (riders.data ?? []).length === 0 ? (
                  <p className='text-muted-foreground type-detail'>{t('deliveryNoRiders')}</p>
                ) : unready ? (
                  <Confirm
                    text={t('deliveryGiveUnready', {
                      name: unready.name,
                      why: unready.signedIn ? t('riderOffDuty') : t('riderNotSignedIn'),
                    })}
                    busy={actions.busy}
                    onConfirm={() => {
                      actions.assign(id, unready.userId)
                      setUnready(null)
                    }}
                    onCancel={() => setUnready(null)}
                  />
                ) : (
                  <div className='bg-background divide-y overflow-hidden rounded-lg border'>
                    {readyFirst(riders.data ?? []).map((r) => (
                      <RiderRow
                        key={r.userId}
                        rider={r}
                        current={d.riderUserId === r.userId}
                        disabled={actions.busy}
                        onPick={() =>
                          r.signedIn && r.onDuty
                            ? actions.assign(id, r.userId)
                            : setUnready({ userId: r.userId, name: r.name ?? '', signedIn: r.signedIn === true })
                        }
                      />
                    ))}
                  </div>
                )}
                <CourierPicker order={order} enabled={choosing} />
                {lane === 'withRider' && (
                  <Button
                    variant='outline'
                    className='h-11'
                    disabled={actions.busy}
                    onClick={() => actions.unassign(id)}
                  >
                    <X className='size-4' />
                    {courier ? t('deliveryTakeBackCourier', { name: d.courierProvider ?? '' }) : t('deliveryTakeBack')}
                  </Button>
                )}
              </div>
            )}

            {lane === 'failed' && (
              <Button
                variant='outline'
                className='h-11'
                disabled={actions.busy}
                onClick={() => actions.markReturned(id)}
              >
                <Undo2 className='size-4' />
                {t('deliveryMarkReturned')}
              </Button>
            )}

            {/* Failed or back, its cash never in: the order can go, the customer
                charged nothing; its food was made once it went out, so it is waste
                unless the cashier says it never left the bag */}
            {(lane === 'failed' || lane === 'returned') &&
              (asking === 'cancel' ? (
                <div className='flex flex-col gap-3'>
                  <StockDispositionChoice value={disposition} onChange={setDisposition} disabled={actions.busy} />
                  <Confirm
                    text={t('deliveryCancelConfirm')}
                    destructive
                    busy={actions.busy}
                    onConfirm={() => go(() => actions.cancel(id, disposition), true)}
                    onCancel={() => setAsking(null)}
                  />
                </div>
              ) : (
                <Button
                  variant='outline'
                  className='text-destructive h-11'
                  disabled={actions.busy}
                  onClick={() => setAsking('cancel')}
                >
                  <X className='size-4' />
                  {t('deliveryCancelOrder')}
                </Button>
              ))}

            {lane === 'cashDue' && (
              <div className='flex flex-col gap-2'>
                <Label htmlFor='cash-collected' className='type-heading'>
                  {t('deliveryCashAmount')}
                </Label>
                <Input
                  id='cash-collected'
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  inputMode='decimal'
                  dir='ltr'
                  className='bg-background h-14 text-center text-xl tabular-nums'
                  aria-describedby='cash-difference'
                  autoComplete='off'
                />
                <p id='cash-difference' className='type-detail' aria-live='polite'>
                  {difference != null && difference !== 0 && (
                    <span className='text-amber-700 dark:text-amber-400'>
                      {difference < 0
                        ? t('deliveryCashShort', { amount: money(-difference) })
                        : t('deliveryCashOver', { amount: money(difference) })}
                    </span>
                  )}
                </p>
                {asking === 'cash' ? (
                  <Confirm
                    text={t('deliveryCashConfirm', { amount: money(collected), name: rider })}
                    busy={actions.busy}
                    onConfirm={() => go(() => actions.cashIn(id, collected), true)}
                    onCancel={() => setAsking(null)}
                  />
                ) : (
                  <Button
                    size='lg'
                    className='h-12'
                    disabled={actions.busy || !Number.isFinite(collected) || collected < 0 || cash.trim() === ''}
                    onClick={() => setAsking('cash')}
                  >
                    <Banknote className='size-5' />
                    {t('deliveryTakeCash', {
                      amount: money(Number.isFinite(collected) ? collected : total),
                      name: rider,
                    })}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
