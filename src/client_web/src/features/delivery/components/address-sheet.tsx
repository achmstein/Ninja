import { useState, type ReactNode } from 'react'
import { Check, ChevronRight, Loader2, MapPin, Plus } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { useDeliveryStore, type DeliveryAddress } from '@/stores/delivery-store'
import { type LatLng } from '@/lib/geo'
import { useLanguage, useT } from '@/lib/i18n'
import { nudgeOrder } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { addressRow, sameAddress } from '../address-line'
import { fromSaved, useMyAddresses } from '../delivery'
import { AddressForm } from './address-form'

/** Where the map opens when neither the customer nor the branch is placed: the middle of the business's country */
export const COUNTRY_CENTRES: Record<string, LatLng> = {
  EG: { lat: 30.0444, lng: 31.2357 },
  SA: { lat: 24.7136, lng: 46.6753 },
  AE: { lat: 25.2048, lng: 55.2708 },
}

/**
 * Where the order is brought: the customer's addresses (saved on their
 * account, or the last one on this device for a guest), one tap to pick,
 * and a new one pinned on the map with the words that find the door. The
 * content only, with no sheet of its own: it is the body of the address
 * sheet (AddressSheet, opened from the profile's "My addresses", `manage`:
 * picking one there edits it rather than choosing it) and a page inside the
 * order's sheet, which must not have another sheet opened over it. `header`
 * draws the title where the place it is shown in has its own.
 */
export function AddressPicker({
  open,
  onClose,
  manage = false,
  header,
}: {
  /** Shown now: closed, it starts on the list again next time */
  open: boolean
  onClose: () => void
  manage?: boolean
  header: (title: string) => ReactNode
}) {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const auth = useAuth()
  const { address: chosen, setAddress } = useDeliveryStore()
  const { data: saved = [], isLoading } = useMyAddresses()
  // The form, for a new address or one being changed; null shows the list
  const [editing, setEditing] = useState<DeliveryAddress | 'new' | null>(null)
  const words = { building: t('deliveryBuilding'), floor: t('deliveryFloor'), apartment: t('deliveryApartment') }

  // A guest has only the device's one; a customer with none goes straight to adding one
  const list: DeliveryAddress[] = auth.isAuthenticated ? saved.map(fromSaved) : chosen ? [chosen] : []
  const empty = !isLoading && list.length === 0

  // Closed, it opens next time on the list again
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) setEditing(null)
  }

  const form = editing ?? (open && empty && !manage ? 'new' : null)

  const title =
    form === 'new'
      ? t('deliveryNewAddress')
      : form
        ? t('deliveryEditAddress')
        : manage
          ? t('myAddresses')
          : t('deliveryAddressTitle')

  return (
    <>
      {header(title)}
      {form ? (
        <AddressForm
          key={form === 'new' ? 'new' : (form.id ?? 'device')}
          initial={form === 'new' ? null : form}
          // Backed out of a new address's map: to the list, or shut when there is nothing on it to pick
          onCancel={() => (editing != null && (!empty || manage) ? setEditing(null) : onClose())}
          onDone={(address) => {
            if (!manage) {
              if (address) {
                setAddress(address)
                nudgeOrder()
              }
              onClose()
            } else {
              setEditing(null)
            }
          }}
        />
      ) : (
        <div className='flex flex-col gap-1.5'>
          {isLoading && auth.isAuthenticated ? (
            <div className='text-muted-foreground grid h-24 place-items-center'>
              <Loader2 className='size-5 animate-spin' />
            </div>
          ) : (
            list.map((address) => {
              const on = !manage && chosen != null && sameAddress(chosen, address)
              const row = addressRow(address, words, language)
              return (
                <button
                  key={address.id ?? `device-${address.latitude},${address.longitude}`}
                  type='button'
                  onClick={() => {
                    if (manage) {
                      setEditing(address)
                      return
                    }
                    setAddress(address)
                    onClose()
                    nudgeOrder()
                  }}
                  aria-pressed={on}
                  className={cn(
                    'flex min-h-16 items-center gap-3 rounded-[1.25rem] px-4 py-3 text-start',
                    on && 'bg-muted'
                  )}
                >
                  <span className='bg-muted grid size-10 shrink-0 place-items-center rounded-full'>
                    <MapPin className='size-5' />
                  </span>
                  <span className='flex min-w-0 flex-1 flex-col'>
                    <span className='text-body truncate font-semibold'>{row.title}</span>
                    {/* Only when there is more to say than the line above already does */}
                    {row.line && <span className='text-muted-foreground text-caption line-clamp-2'>{row.line}</span>}
                  </span>
                  {on ? (
                    <Check className='size-5 shrink-0' />
                  ) : (
                    manage && <ChevronRight className='text-muted-foreground size-4 shrink-0 rtl:rotate-180' />
                  )}
                </button>
              )
            })
          )}
          {manage && empty && <p className='text-muted-foreground text-note px-1 py-4'>{t('myAddressesEmpty')}</p>}
          <button
            type='button'
            onClick={() => setEditing('new')}
            className='text-body flex min-h-14 items-center gap-3 rounded-[1.25rem] px-4 text-start font-semibold'
          >
            <span className='bg-primary text-primary-foreground grid size-10 shrink-0 place-items-center rounded-full'>
              <Plus className='size-5' />
            </span>
            {t('deliveryNewAddress')}
          </button>
        </div>
      )}
    </>
  )
}

/** The addresses as a sheet of their own: from the profile's "My addresses", and wherever no sheet is open yet */
export function AddressSheet({
  open,
  onOpenChange,
  manage = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  manage?: boolean
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <AddressPicker
          open={open}
          onClose={() => onOpenChange(false)}
          manage={manage}
          header={(title) => (
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
            </SheetHeader>
          )}
        />
      </SheetContent>
    </Sheet>
  )
}
