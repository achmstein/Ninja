import { useState, type ReactNode } from 'react'
import { ChevronDown, Loader2, MapPin, MapPinned, Pencil, Send, Store } from 'lucide-react'
import type { DeliveryAlternative } from '@ninja/api/ordering/types.gen'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber, useMoney } from '@/lib/money'
import { showPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useBranchName } from '@/features/branch/use-branch-name'
import { type PinSource, type SaleDelivery, type SaleRider, type SaleSendTo } from '@/features/sale/cart'
import { toSendTo } from '@/features/sale/sale-delivery'
import { useAddressLine, useDistanceText } from './delivery-details'
import { Chip, Warning } from './phone-delivery-parts'
import { PinQualityLabel } from './pin-quality'
import { useRiders } from './use-deliveries'

/** Directions and a pin on the map: for the rider, and folded away until wanted */
export function MoreForRider({
  open: startOpen,
  directions,
  map,
}: {
  open: boolean
  directions: ReactNode
  map: ReactNode
}) {
  const t = useT()
  const [open, setOpen] = useState(startOpen)
  if (!open)
    return (
      <Button variant='ghost' className='text-muted-foreground h-11 self-start' onClick={() => setOpen(true)}>
        <ChevronDown className='size-4' aria-hidden />
        {t('deliveryMoreForRider')}
      </Button>
    )
  return (
    <div className='flex flex-col gap-3 rounded-lg border border-dashed p-3'>
      {directions}
      <div className='flex flex-col gap-1.5'>
        <span className='text-muted-foreground type-detail flex items-center gap-1.5 font-medium'>
          <MapPinned className='size-4' aria-hidden />
          {t('deliveryPinLabel')}
        </span>
        {map}
      </div>
    </div>
  )
}

export function PinState({
  reading,
  failed,
  pinned,
  distance: meters,
  onRetry,
}: {
  reading: boolean
  failed: boolean
  pinned: boolean
  distance: number
  onRetry: () => void
}) {
  const t = useT()
  const distance = useDistanceText()
  if (reading)
    return (
      <span className='text-muted-foreground type-detail flex items-center gap-1.5' aria-live='polite'>
        <Loader2 className='size-3.5 animate-spin' aria-hidden />
        {t('deliveryLocationReading')}
      </span>
    )
  if (failed)
    return (
      <span className='type-detail flex items-center gap-2 text-amber-700 dark:text-amber-400'>
        {t('deliveryQuoteFailed')}
        <Button variant='outline' size='sm' className='h-8' onClick={onRetry}>
          {t('retry')}
        </Button>
      </span>
    )
  if (pinned)
    return (
      <span className='type-detail flex items-center gap-1.5' aria-live='polite'>
        <MapPin className='size-3.5' aria-hidden />
        {t('deliveryLocationFound', { distance: distance(meters) })}
      </span>
    )
  return <span className='text-muted-foreground type-detail'>{t('deliveryPinOptional')}</span>
}

/** Step three: all of it on one screen, the rider to give it to, and Send */
export function CheckStep({
  name,
  phone,
  form,
  zone,
  zonesListed,
  pinned,
  pinSource,
  sending,
  alternatives,
  onSendTo,
  warnings,
  fee,
  eta,
  rider,
  onRider,
  onEditWho,
  onEditWhere,
  reading,
  onSave,
}: {
  name: string
  phone: string
  form: SaleDelivery
  zone: { name: { en: string | null; ar: string | null } } | null
  zonesListed: boolean
  pinned: boolean
  pinSource: PinSource
  sending: SaleSendTo | null
  alternatives: DeliveryAlternative[]
  onSendTo: (to: SaleSendTo | null) => void
  warnings: ReactNode
  /** Null while the terms for the area or pin are read */
  fee: number | null
  eta: number | null
  rider: SaleRider | null
  onRider: (rider: SaleRider | null) => void
  onEditWho: () => void
  onEditWhere: () => void
  reading: boolean
  onSave: () => void
}) {
  const t = useT()
  const money = useMoney()
  const localized = useLocalized()
  const line = useAddressLine()
  const branchName = useBranchName()
  const details = line({ building: form.building, floor: form.floor, apartment: form.apartment })

  return (
    <>
      <div className='flex flex-col divide-y rounded-lg border'>
        <SummaryRow onEdit={onEditWho} editLabel={t('deliveryChange')}>
          <span className='type-heading block'>{name}</span>
          <span className='text-muted-foreground type-detail'>{showPhone(phone)}</span>
        </SummaryRow>
        <SummaryRow onEdit={onEditWhere} editLabel={t('deliveryChange')}>
          {zone && (
            <span className='text-muted-foreground type-detail block font-medium'>
              <bdi>{localized(zone.name)}</bdi>
            </span>
          )}
          <span className='type-heading block'>{form.address}</span>
          {details && <span className='text-muted-foreground type-detail block'>{details}</span>}
          {form.directions.trim() && (
            <span className='text-muted-foreground type-detail block italic'>"{form.directions.trim()}"</span>
          )}
          <PinQualityLabel source={pinSource} pinned={pinned} className='mt-1.5' />
        </SummaryRow>
      </div>

      <div className='flex flex-col gap-1.5'>
        {zonesListed && !zone && !sending && (
          <Warning>
            <span className='flex flex-1 flex-wrap items-center gap-2'>
              <span className='flex-1'>{t('deliveryNoAreaPicked')}</span>
              <Button variant='outline' size='sm' className='h-9' onClick={onEditWhere}>
                {t('deliveryPickArea')}
              </Button>
            </span>
          </Warning>
        )}
        {warnings}
        <div className='type-detail flex justify-between'>
          <span className='text-muted-foreground'>
            {t('deliveryFee')}
            {eta != null && <> · {t('deliveryAboutMinutes', { minutes: eta })}</>}
          </span>
          <span className='font-medium tabular-nums'>
            {fee == null ? (
              <Loader2 className='size-4 animate-spin' aria-hidden />
            ) : fee > 0 ? (
              money(fee)
            ) : (
              t('deliveryFree')
            )}
          </span>
        </div>
      </div>

      {alternatives.length > 0 && (
        <NearerBranches alternatives={alternatives} chosen={sending?.branchId ?? null} onChoose={onSendTo} />
      )}

      {!sending && <RiderChoice value={rider} onChange={onRider} />}

      <Button size='lg' className='h-14 text-lg' onClick={onSave} disabled={reading}>
        {reading && <Loader2 className='size-5 animate-spin' aria-hidden />}
        {sending ? t('deliverySaveSend', { branch: branchName(sending.branchId) }) : t('deliverySave')}
      </Button>
    </>
  )
}

function SummaryRow({ children, onEdit, editLabel }: { children: ReactNode; onEdit: () => void; editLabel: string }) {
  return (
    <div className='flex items-start gap-2 p-3'>
      <div className='min-w-0 flex-1'>{children}</div>
      <Button variant='ghost' size='sm' className='h-9 shrink-0 gap-1.5' onClick={onEdit}>
        <Pencil className='size-3.5' aria-hidden />
        {editLabel}
      </Button>
    </div>
  )
}

/**
 * Who takes it, picked while the call is still on: the branch's riders, free
 * ones first, or Later to give it from Deliveries once it is ready.
 */
function RiderChoice({ value, onChange }: { value: SaleRider | null; onChange: (rider: SaleRider | null) => void }) {
  const t = useT()
  const riders = useRiders(true)
  const list = [...(riders.data ?? [])].sort((a, b) => rank(a) - rank(b))
  if (riders.isLoading) return <Skeleton className='h-14' />
  if (list.length === 0) return null
  return (
    <div className='flex flex-col gap-1.5'>
      <span className='text-muted-foreground type-detail font-medium'>{t('deliveryGiveTo')}</span>
      <div className='flex flex-wrap gap-2' role='radiogroup' aria-label={t('deliveryGiveTo')}>
        <Chip chosen={value == null} onClick={() => onChange(null)} title={t('deliveryRiderLater')} />
        {list.map((r) => {
          const out = toNumber(r.out)
          const status = !r.signedIn
            ? t('riderNotSignedIn')
            : !r.onDuty
              ? t('riderOffDuty')
              : out > 0
                ? t('riderOut', { count: out })
                : t('riderFree')
          return (
            <Chip
              key={r.userId}
              chosen={value?.userId === r.userId}
              onClick={() => onChange({ userId: r.userId, name: r.name ?? '' })}
              title={r.name ?? ''}
              status={status}
              free={!!r.onDuty && out === 0}
            />
          )
        })}
      </div>
    </div>
  )
}

/** Free and on duty first, then on duty and out, then the rest */
function rank(r: { onDuty?: boolean; signedIn?: boolean; out?: number | string }) {
  if (!r.onDuty || !r.signedIn) return 2
  return toNumber(r.out) > 0 ? 1 : 0
}

/**
 * The branches nearer the caller that deliver there, nearest first: how far
 * and for what fee, with Send. A paused branch says so and takes a second tap.
 * The one chosen says the order goes there, with the way back.
 */
function NearerBranches({
  alternatives,
  chosen,
  onChoose,
}: {
  alternatives: DeliveryAlternative[]
  chosen: number | null
  onChoose: (sendTo: SaleSendTo | null) => void
}) {
  const t = useT()
  const money = useMoney()
  const distance = useDistanceText()
  const branchName = useBranchName()
  const [confirming, setConfirming] = useState<number | null>(null)
  return (
    <div className='flex flex-col gap-2' aria-live='polite'>
      {alternatives.map((a) => {
        const id = toNumber(a.branchId)
        const branch = branchName(id)
        const fee = toNumber(a.fee)
        const isChosen = chosen === id
        if (chosen != null && !isChosen) return null
        return (
          <div
            key={id}
            className={cn(
              'type-detail flex flex-col gap-2 rounded-lg border p-3',
              isChosen ? 'border-primary bg-primary/5' : 'bg-background'
            )}
          >
            <p className='flex items-start gap-2'>
              <Store className='text-muted-foreground mt-0.5 size-4 shrink-0' aria-hidden />
              <span className='min-w-0 flex-1'>
                {isChosen
                  ? t('deliveryWillSend', { branch })
                  : t('deliveryNearerBranch', {
                      branch,
                      distance: distance(toNumber(a.distanceMeters)),
                      fee: fee > 0 ? money(fee) : t('deliveryFree'),
                    })}
                {a.paused && (
                  <span className='ms-1.5 font-medium text-amber-700 dark:text-amber-400'>
                    · {t('deliveryBranchPaused')}
                  </span>
                )}
              </span>
            </p>
            {isChosen ? (
              <Button variant='outline' className='h-11 self-start' onClick={() => onChoose(null)}>
                {t('deliveryKeepHere')}
              </Button>
            ) : (
              <Button
                variant={confirming === id ? 'default' : 'secondary'}
                className='h-11 self-start'
                onClick={() => {
                  // A paused branch stopped its customers' orders: the cashier is asked once more
                  if (a.paused && confirming !== id) {
                    setConfirming(id)
                    return
                  }
                  setConfirming(null)
                  onChoose(toSendTo(a))
                }}
              >
                <Send className='size-4' aria-hidden />
                {a.paused && confirming === id
                  ? t('deliverySendToPaused', { branch })
                  : t('deliverySendTo', { branch })}
              </Button>
            )}
          </div>
        )
      })}
    </div>
  )
}
