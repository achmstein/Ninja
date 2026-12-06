import { type ReactNode } from 'react'
import { Check, Loader2, MapPin, Plus } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { useDeliveryStore, type DeliveryAddress } from '@/stores/delivery-store'
import { useBranches, useSelectedBranch } from '@/lib/branch'
import { useDistance } from '@/lib/geo'
import { useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { nudgeOrder } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useBranchSwitch } from '@/features/places/public'
import { addressRow, sameAddress } from '../address-line'
import { useAddressSheet } from '../address-sheet-store'
import { fromSaved, useMyAddresses, type DeliveryState } from '../delivery'
import { AddressSheet } from './address-sheet'

/**
 * The order's "Where to?" page, in the order's own card: the customer's addresses, a tap to choose one
 * (the one chosen ticked), a new one pinned on the map (the address sheet, for the map's room), and under
 * them what the branch says of the one chosen: the fee, the area and about how long, or what stands in
 * the way. What else is decided before it goes (paying ahead) comes in as `children`.
 */
export function DeliveryAddressPage({ delivery, children }: { delivery: DeliveryState; children?: ReactNode }) {
  const t = useT()
  const price = usePrice()
  const localized = useLocalized()
  const language = useLanguage((s) => s.language)
  const auth = useAuth()
  const { address: chosen, setAddress } = useDeliveryStore()
  const { data: saved = [], isLoading } = useMyAddresses()
  const sheetOpen = useAddressSheet((s) => s.open)
  const setSheetOpen = useAddressSheet((s) => s.setOpen)
  const words = { building: t('deliveryBuilding'), floor: t('deliveryFloor'), apartment: t('deliveryApartment') }
  // A guest has only the device's one
  const list: DeliveryAddress[] = auth.isAuthenticated ? saved.map(fromSaved) : chosen ? [chosen] : []
  const area = localized(delivery.zoneName)
  const off = delivery.problem === 'areaOff'
  // The area and about how long it takes, whichever the branch said: "Maadi Degla · about 45 min"
  const areaLine = [
    area,
    delivery.etaMinutes != null ? t('deliveryAboutMinutes', { minutes: delivery.etaMinutes }) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className='flex flex-col gap-2'>
      {isLoading && auth.isAuthenticated ? (
        <div className='grid h-16 place-items-center opacity-60'>
          <Loader2 className='size-5 animate-spin' />
        </div>
      ) : (
        list.map((address) => {
          const on = chosen != null && sameAddress(chosen, address)
          const row = addressRow(address, words, language)
          return (
            <button
              key={address.id ?? `device-${address.latitude},${address.longitude}`}
              type='button'
              aria-pressed={on}
              onClick={() => {
                setAddress(address)
                nudgeOrder()
              }}
              className={cn(
                'flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 text-start',
                on ? 'bg-background/15' : 'bg-background/6'
              )}
            >
              <MapPin className='size-5 shrink-0' />
              <span className='min-w-0 flex-1'>
                <span className='text-note block truncate font-semibold'>{row.title}</span>
                {row.line && <span className='text-caption block truncate opacity-70'>{row.line}</span>}
              </span>
              {on && <Check className='size-4 shrink-0' />}
            </button>
          )
        })
      )}
      <button
        type='button'
        onClick={() => setSheetOpen(true)}
        className='text-note flex min-h-12 items-center gap-3 rounded-2xl px-3 text-start font-semibold'
      >
        <span className='bg-background text-foreground grid size-8 shrink-0 place-items-center rounded-full'>
          <Plus className='size-4' />
        </span>
        {t('deliveryNewAddress')}
      </button>

      {/* What stands in the way of the delivery is said here, as text. The order button, pressed while it
          cannot send, brings these lines into sight (showDeliveryNote) */}
      <div data-delivery-note className='text-caption flex flex-col gap-1 px-1 empty:hidden'>
        {delivery.problem === 'checking' && (
          <span className='flex items-center gap-2 opacity-70'>
            <Loader2 className='size-3.5 animate-spin' />
            {t('deliveryChecking')}
          </span>
        )}
        {delivery.problem === 'quoteFailed' && (
          <span className='flex items-center gap-3 font-semibold text-amber-300' role='status'>
            {t('deliveryQuoteFailed')}
            <button type='button' onClick={delivery.retryQuote} className='min-h-11 underline underline-offset-4'>
              {t('deliveryRetry')}
            </button>
          </span>
        )}
        {delivery.problem === 'range' && <OutOfRange delivery={delivery} />}
        {off && (
          <span className='font-semibold text-amber-300' role='status'>
            {area ? t('deliveryAreaOff', { area }) : t('problemAreaOff')}
          </span>
        )}
        {delivery.quoted && delivery.inRange && !off && (
          <>
            <span className='flex items-center justify-between opacity-80'>
              <span>{t('deliveryFee')}</span>
              <span className='font-semibold tabular-nums'>
                {delivery.fee > 0 ? price(delivery.fee) : t('deliveryFree')}
              </span>
            </span>
            {areaLine && <span className='opacity-70'>{areaLine}</span>}
          </>
        )}
        {delivery.problem === 'minimum' && (
          <span className='font-semibold text-amber-300'>
            {t('deliveryAddMore', { amount: price(delivery.short) })}
          </span>
        )}
      </div>
      {children}
      <AddressSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  )
}

/**
 * The address is not this branch's. No branch goes that far: said so.
 * Another does, but the customer is at this one (a bill, a hold, a clock),
 * so the order did not move by itself: that branch, a tap away.
 */
function OutOfRange({ delivery }: { delivery: DeliveryState }) {
  const t = useT()
  const localized = useLocalized()
  const distance = useDistance()
  const branch = useSelectedBranch()
  const { data: branches = [] } = useBranches()
  const { request } = useBranchSwitch()
  const other = delivery.servedBy
  const otherBranch = other ? branches.find((b) => Number(b.id) === other.branchId) : undefined

  if (!delivery.reached) return <span className='font-semibold text-amber-300'>{t('deliveryNoBranchReaches')}</span>
  return (
    <>
      <span className='font-semibold text-amber-300'>{t('deliveryOutOfRange', { name: localized(branch?.name) })}</span>
      {other && otherBranch && (
        <button
          type='button'
          onClick={() => request(other.branchId)}
          className='self-start font-semibold underline underline-offset-4'
        >
          {t('deliveryTryBranch', { name: localized(otherBranch.name), distance: distance(other.meters) })}
        </button>
      )}
    </>
  )
}
