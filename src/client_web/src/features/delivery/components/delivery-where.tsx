import { ChevronRight, Loader2, MapPin } from 'lucide-react'
import { useBranches, useSelectedBranch } from '@/lib/branch'
import { useDistance } from '@/lib/geo'
import { useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useBranchSwitch } from '@/features/places/public'
import { addressRow } from '../address-line'
import { useAddressSheet } from '../address-sheet-store'
import { type DeliveryState } from '../delivery'
import { AddressSheet } from './address-sheet'

/**
 * Where a delivery goes, as one row of the order: the address chosen (the last one used is there
 * already) with the area and about how long under it, and a tap to change it; with none chosen, the
 * row asks for one. The tap opens the address sheet: the customer's addresses to pick from, or a new
 * one on the map. Under the row, only what stands in the way: too far, an area switched off, too
 * little for the minimum. The fee is the order's receipt's to say.
 */
export function DeliveryWhere({ delivery }: { delivery: DeliveryState }) {
  const t = useT()
  const price = usePrice()
  const localized = useLocalized()
  const language = useLanguage((s) => s.language)
  const sheetOpen = useAddressSheet((s) => s.open)
  const setSheetOpen = useAddressSheet((s) => s.setOpen)
  const words = { building: t('deliveryBuilding'), floor: t('deliveryFloor'), apartment: t('deliveryApartment') }
  const chosen = delivery.address
  const row = chosen ? addressRow(chosen, words, language) : null
  const area = localized(delivery.zoneName)
  const off = delivery.problem === 'areaOff'
  // The area and about how long it takes, whichever the branch said: "Maadi Degla · about 45 min"
  const areaLine =
    delivery.quoted && delivery.inRange && !off
      ? [area, delivery.etaMinutes != null ? t('deliveryAboutMinutes', { minutes: delivery.etaMinutes }) : null]
          .filter(Boolean)
          .join(' · ')
      : ''

  return (
    <div className='flex flex-col gap-2'>
      <button
        type='button'
        onClick={() => setSheetOpen(true)}
        // With an address it is the switch's answer, drawn plain inside the switch's card
        data-where-row={row ? '' : undefined}
        className={cn(
          'flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 text-start',
          // Nothing chosen yet: the row is the next thing to do, and stands out as one
          row ? 'bg-background/10' : 'bg-background text-foreground'
        )}
      >
        <MapPin className='size-5 shrink-0' />
        <span className='min-w-0 flex-1'>
          <span className='text-note block truncate font-semibold'>{row ? row.title : t('orderStepAddress')}</span>
          {row && (row.line || areaLine) && (
            <span className='text-caption block truncate opacity-70'>
              {[row.line, areaLine].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
        {row ? (
          <span className='text-caption shrink-0 font-semibold underline underline-offset-4 opacity-80'>
            {t('deliveryChange')}
          </span>
        ) : (
          <ChevronRight className='size-4 shrink-0 rtl:rotate-180' />
        )}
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
        {delivery.problem === 'minimum' && (
          <span className='font-semibold text-amber-300'>
            {t('deliveryAddMore', { amount: price(delivery.short) })}
          </span>
        )}
      </div>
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
