import { ArrowRight, Check, History, MapPin, Plus, UserRound } from 'lucide-react'
import type { KnownAddressView } from '@ninja/api/ordering/types.gen'
import { useT } from '@/lib/i18n'
import { digitCount, showPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { type SaleCustomer } from '@/features/sale/cart'
import { MIN_PHONE_DIGITS } from '@/features/sale/sale-delivery'
import { useAddressLine } from './delivery-details'
import { Field } from './phone-delivery-parts'
import { useKnownAddresses } from './use-phone-lookup'

/** A customer's earlier addresses, one tap each: the same address again is the commonest delivery there is */
export function KnownAddressList({
  addresses,
  onPick,
}: {
  addresses: KnownAddressView[]
  onPick: (address: KnownAddressView) => void
}) {
  const t = useT()
  const line = useAddressLine()
  if (addresses.length === 0) return null
  return (
    <div className='flex flex-col gap-2'>
      <span className='text-muted-foreground type-detail flex items-center gap-1.5 font-medium'>
        <History className='size-4' aria-hidden />
        {t('deliveryKnownAddresses')}
      </span>
      {addresses.map((a) => (
        <button
          key={[a.address, a.building, a.floor, a.apartment, a.latitude, a.longitude].join('|')}
          type='button'
          onClick={() => onPick(a)}
          className='hover:bg-muted flex min-h-16 items-center gap-3 rounded-lg border p-3 text-start'
        >
          <MapPin className='text-muted-foreground size-5 shrink-0' aria-hidden />
          <span className='min-w-0 flex-1'>
            <span className='block font-medium'>
              {a.label && <>{a.label} · </>}
              {line(a)}
            </span>
            {a.directions && (
              <span className='text-muted-foreground type-detail block truncate italic'>"{a.directions}"</span>
            )}
          </span>
          <span className='text-primary type-detail flex shrink-0 items-center gap-1 font-semibold'>
            <Check className='size-4' aria-hidden />
            {t('deliverySameAddress')}
          </span>
        </button>
      ))}
    </div>
  )
}

/** Step one: the number first, as the call starts; a caller who had deliveries before is one tap away */
export function WhoStep({
  ids,
  phone,
  onPhone,
  phoneError,
  onPhoneLeft,
  name,
  onName,
  nameError,
  account,
  suggestions,
  searching,
  onSuggestion,
  customerId,
  country,
  onKnown,
  onNext,
}: {
  ids: string
  phone: string
  onPhone: (phone: string) => void
  phoneError: boolean
  onPhoneLeft: () => void
  name: string
  onName: (name: string) => void
  nameError: boolean
  account: SaleCustomer | null
  /** Customers whose numbers hold the digits typed so far */
  suggestions: SaleCustomer[]
  searching: boolean
  onSuggestion: (customer: SaleCustomer) => void
  customerId: string | null
  country: string
  onKnown: (address: KnownAddressView) => void
  onNext: () => void
}) {
  const t = useT()
  const { known, addresses, lookupPhone } = useKnownAddresses(customerId ?? account?.id ?? null, phone, country)
  const whole = digitCount(phone) >= MIN_PHONE_DIGITS
  // Who the number is, said under it: a customer, someone delivered to before, or a new caller
  const settled = whole && !searching && !known.isFetching && lookupPhone !== ''

  return (
    <>
      <Field id={`${ids}-phone`} label={t('deliveryPhoneLabel')} error={phoneError ? t('deliveryPhoneInvalid') : null}>
        {(a) => (
          <Input
            {...a}
            value={phone}
            onChange={(e) => onPhone(e.target.value)}
            onBlur={onPhoneLeft}
            onKeyDown={(e) => e.key === 'Enter' && onNext()}
            className='h-12 text-base tabular-nums'
            inputMode='tel'
            dir='ltr'
            autoComplete='off'
            autoFocus
          />
        )}
      </Field>

      <div aria-live='polite' className='-mt-2 flex flex-col gap-2 empty:hidden'>
        {account ? (
          <p className='type-detail flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 font-medium text-emerald-700 dark:text-emerald-400'>
            <UserRound className='size-4 shrink-0' aria-hidden />
            <span className='min-w-0 truncate'>
              <bdi>{account.name}</bdi> · {t('deliveryKnownCustomer')}
            </span>
          </p>
        ) : suggestions.length > 0 ? (
          <div className='flex flex-col overflow-hidden rounded-lg border'>
            {suggestions.map((c) => (
              <button
                key={c.id}
                type='button'
                onClick={() => onSuggestion(c)}
                className='hover:bg-muted flex min-h-12 items-center gap-2 border-b px-3 py-2 text-start last:border-b-0'
              >
                <UserRound className='text-muted-foreground size-4 shrink-0' aria-hidden />
                <bdi className='min-w-0 flex-1 truncate font-medium'>{c.name}</bdi>
                <span dir='ltr' className='text-muted-foreground type-detail shrink-0 tabular-nums'>
                  {showPhone(c.phone ?? '')}
                </span>
              </button>
            ))}
          </div>
        ) : settled && addresses.length > 0 ? (
          <p className='bg-muted type-detail flex items-center gap-2 rounded-lg px-3 py-2 font-medium'>
            <History className='size-4 shrink-0' aria-hidden />
            {t('deliveryCalledBefore')}
          </p>
        ) : settled ? (
          <p className='bg-muted text-muted-foreground type-detail flex items-center gap-2 rounded-lg px-3 py-2'>
            <Plus className='size-4 shrink-0' aria-hidden />
            {t('deliveryNewCaller')}
          </p>
        ) : null}
      </div>

      <Field id={`${ids}-name`} label={t('deliveryCustomerName')} error={nameError ? t('deliveryNeedsName') : null}>
        {(a) => (
          <div className='relative'>
            <Input
              {...a}
              value={name}
              onChange={(e) => onName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onNext()}
              className={cn('h-12 text-base', account && 'pe-10')}
              autoComplete='off'
            />
            {account && (
              <UserRound
                className='text-primary absolute end-3 top-1/2 size-5 -translate-y-1/2'
                aria-label={t('deliveryKnownCustomer')}
              />
            )}
          </div>
        )}
      </Field>

      {known.isFetching && addresses.length === 0 && <Skeleton className='h-16' />}

      <KnownAddressList addresses={addresses} onPick={onKnown} />

      <Button
        size='lg'
        variant={addresses.length > 0 ? 'outline' : 'default'}
        className='h-14 text-lg'
        onClick={onNext}
      >
        {addresses.length > 0 ? (
          <>
            <Plus className='size-5' aria-hidden />
            {t('deliveryNewAddress')}
          </>
        ) : (
          <>
            {t('deliveryNextTo', { step: t('deliveryStepWhere') })}
            <ArrowRight className='size-5 rtl:rotate-180' aria-hidden />
          </>
        )}
      </Button>
    </>
  )
}
