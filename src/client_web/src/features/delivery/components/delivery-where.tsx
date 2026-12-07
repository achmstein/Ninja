import { MapPin } from 'lucide-react'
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
  const distance = useDistance()
  const branch = useSelectedBranch()
  const { data: branches = [] } = useBranches()
  const { request } = useBranchSwitch()
  // The address is another branch's: that branch, a tap away (the customer is at this one, so the order did not move by itself)
  const other = delivery.servedBy
  const otherBranch = other ? branches.find((b) => Number(b.id) === other.branchId) : undefined
  // What stands in the way, in a few words, for the line under the door
  const issue =
    delivery.problem === 'checking'
      ? t('deliveryChecking')
      : delivery.problem === 'quoteFailed'
        ? t('deliveryQuoteFailed')
        : delivery.problem === 'range'
          ? delivery.reached
            ? t('deliveryOutOfRange', { name: localized(branch?.name) })
            : t('deliveryNoBranchReaches')
          : off
            ? area
              ? t('deliveryAreaOff', { area })
              : t('problemAreaOff')
            : delivery.problem === 'minimum'
              ? t('deliveryAddMore', { amount: price(delivery.short) })
              : null
  // The area and about how long it takes, whichever the branch said: "Maadi Degla · about 45 min"
  const areaLine =
    delivery.quoted && delivery.inRange && !off
      ? [area, delivery.etaMinutes != null ? t('deliveryAboutMinutes', { minutes: delivery.etaMinutes }) : null]
          .filter(Boolean)
          .join(' · ')
      : ''

  return (
    <div className='flex flex-col gap-2'>
      {/* One plain line under the switch, as the branch is when it is collected: the door and what the
          branch says of it, or, with none chosen, the question, and at its end the button that answers it
          (in the brand's colour while it is the thing left to do) */}
      <button
        type='button'
        data-where-row
        onClick={() => setSheetOpen(true)}
        className='bg-background/10 flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2.5 text-start'
      >
        <MapPin className='size-5 shrink-0' />
        <span className='min-w-0 flex-1'>
          <span className='text-body block truncate font-bold'>{row ? row.title : t('deliveryWhereAsk')}</span>
          {/* Under the door, what the branch says of it: what stands in the way, in the warning colour, where
              the branch's line is for a collected order; otherwise the rest of the address, the area and how
              long. The order button, pressed while it cannot send, brings this line into sight */}
          <span
            data-delivery-note
            role={issue ? 'status' : undefined}
            className={cn(
              'text-caption block truncate',
              issue && delivery.problem !== 'checking' ? 'font-semibold text-amber-300' : 'opacity-70'
            )}
          >
            {row ? (issue ?? [row.line, areaLine].filter(Boolean).join(' · ')) : t('deliveryWhereHint')}
          </span>
        </span>
        <span
          className={cn(
            'text-note grid h-9 shrink-0 place-items-center rounded-full px-4 font-semibold',
            row ? 'bg-background/15' : 'bg-primary text-primary-foreground font-bold'
          )}
        >
          {t(row ? 'deliveryChange' : 'deliveryWhereSet')}
        </span>
      </button>

      {/* Only what has something to press comes under the row: asking the branch again, or the branch
          that does reach the door */}
      {delivery.problem === 'quoteFailed' && (
        <button
          type='button'
          onClick={delivery.retryQuote}
          className='text-caption min-h-9 self-start px-3 font-semibold underline underline-offset-4'
        >
          {t('deliveryRetry')}
        </button>
      )}
      {delivery.problem === 'range' && other && otherBranch && (
        <button
          type='button'
          onClick={() => request(other.branchId)}
          className='text-caption min-h-9 self-start px-3 text-start font-semibold underline underline-offset-4'
        >
          {t('deliveryTryBranch', { name: localized(otherBranch.name), distance: distance(other.meters) })}
        </button>
      )}
      <AddressSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  )
}
