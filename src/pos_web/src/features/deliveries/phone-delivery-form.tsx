import { useId } from 'react'
import { ArrowLeft, ArrowRight, Bike } from 'lucide-react'
import { useBrand, useFeatures } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber, useMoney } from '@/lib/money'
import { digitCount, editablePhone, normalizePhone, showPhone } from '@/lib/phone'
import { isModuleOff } from '@/lib/problem'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { type SaleCustomer, type SaleDelivery } from '@/features/sale/cart'
import { DELIVERY_LIMITS, toSaleZone } from '@/features/sale/sale-delivery'
import { AddressSearchField } from './address-search-field'
import { AreaChoice } from './area-picker'
import { outOfRangeKey } from './delivery-format'
import { LocationLink } from './location-link'
import { CheckStep, MoreForRider, PinState } from './phone-delivery-check'
import { Field, Stepper, Warning } from './phone-delivery-parts'
import { KnownAddressList, WhoStep } from './phone-delivery-who'
import { usePhoneDelivery } from './use-phone-delivery'

type PhoneDeliveryFormProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The delivery already on the sale, to change; null to start one */
  initial: SaleDelivery | null
  /** Whoever the sale is for already: their name and number start the form */
  customer: SaleCustomer | null
  /** What the items come to, held against the branch's minimum (a warning only) */
  itemsTotal: number
  onSave: (delivery: SaleDelivery, customer: SaleCustomer) => void
}

/** The three steps of a phone call: who is calling, where it goes, then a look over it and send */
export type Step = 'who' | 'where' | 'check'

/**
 * A delivery the till takes over the phone, in the order the call goes.
 * First the number: a caller who had deliveries before is found by it, with
 * their name when they have an account, and their earlier address is one tap
 * to the last step. Then, for a new address, where it goes: the branch's
 * named area (which sets the fee) and the street, building, floor and flat as
 * the caller says them, whatever Google knows. A pin on the map is an extra
 * for the rider, tucked away with the directions, and never changes the area.
 * Last, everything on one screen: the fee, anything to watch out for, a
 * nearer branch that could make it, and the rider to give it to.
 */
export function PhoneDeliveryForm({ open, onOpenChange, ...rest }: PhoneDeliveryFormProps) {
  const t = useT()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size='lg'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Bike className='size-5' aria-hidden />
            {t('deliveryFormTitle')}
          </DialogTitle>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts from the sale as it is now */}
        {open && <PhoneDeliveryBody {...rest} />}
      </DialogContent>
    </Dialog>
  )
}

/** Digits enough to start offering the customers whose number holds them */
export const SUGGEST_PHONE_DIGITS = 5

function PhoneDeliveryBody({
  initial,
  customer,
  itemsTotal,
  onSave,
}: Omit<PhoneDeliveryFormProps, 'open' | 'onOpenChange'>) {
  const t = useT()
  const ids = useId()
  const localizedName = useLocalized()
  const moneyText = useMoney()
  const country = useBrand()?.locale.country ?? 'EG'
  // With a call centre the calls come through the hotline: a branch till keeps what it is rung for
  const callCentre = useFeatures().callCentre === true

  const {
    step,
    setStep,
    form,
    setName,
    cameWithCustomer,
    theirAddresses,
    setSendTo,
    rider,
    setRider,
    setAreaOff,
    triedWho,
    triedWhere,
    phoneLeft,
    setPhoneLeft,
    lookup,
    account,
    shownName,
    base,
    areas,
    zones,
    quote,
    terms,
    pasted,
    pinned,
    reading,
    pinArea,
    alternatives,
    sending,
    zone,
    minimum,
    fee,
    onShared,
    pinSource,
    whoErrors,
    whereErrors,
    toWhere,
    toCheck,
    pickKnown,
    save,
    set,
  } = usePhoneDelivery({ initial, customer, onSave, country, callCentre })

  // The branch's own terms say whether it delivers at all; the ones for the area or pin follow as they change
  if (areas && !areas.delivers) return <p className='text-muted-foreground py-6 text-center'>{t('deliveryNotHere')}</p>
  if (base.isError && isModuleOff(base.error))
    return <p className='text-muted-foreground py-6 text-center'>{t('problemModuleOff')}</p>
  if (!areas && base.isError)
    return (
      <div className='flex flex-col items-center gap-3 py-6 text-center'>
        <p className='text-muted-foreground'>{t('deliveryTermsFailed')}</p>
        <Button variant='outline' className='h-11' onClick={() => base.refetch()}>
          {t('retry')}
        </Button>
      </div>
    )
  if (!areas)
    return (
      <div className='flex flex-col gap-3'>
        <Skeleton className='h-12' />
        <Skeleton className='h-12' />
      </div>
    )

  return (
    <div className='flex flex-col gap-4'>
      <Stepper
        step={step}
        done={{
          who: shownName.trim() || showPhone(normalizePhone(form.phone, country)),
          where: [zone ? localizedName(zone.name) : null, form.address.trim() || null].filter(Boolean).join(' · '),
        }}
        onGo={setStep}
      />

      {step === 'who' && (
        <WhoStep
          ids={ids}
          phone={form.phone}
          onPhone={(phone) => set({ phone })}
          phoneError={(triedWho || phoneLeft) && !!whoErrors.phone}
          onPhoneLeft={() => setPhoneLeft(digitCount(form.phone) > 0)}
          name={shownName}
          onName={setName}
          nameError={triedWho && !!whoErrors.name}
          account={account}
          suggestions={lookup.suggestions}
          searching={lookup.searching}
          onSuggestion={(c) => {
            set({ phone: editablePhone(c.phone) })
            setName(c.name)
          }}
          customerId={customer?.id ?? null}
          country={country}
          onKnown={pickKnown}
          onNext={toWhere}
        />
      )}

      {step === 'where' && (
        <>
          {/* The sale already said who it is for, so the first step was passed over: their addresses are offered here */}
          {cameWithCustomer && <KnownAddressList addresses={theirAddresses.addresses} onPick={pickKnown} />}
          {zones.length > 0 && (
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor={`${ids}-area`}>{t('deliveryAreaLabel')}</Label>
              <AreaChoice
                id={`${ids}-area`}
                zones={zones}
                value={zone}
                onPick={(picked) => {
                  setSendTo(null)
                  setAreaOff(false)
                  set({ zone: toSaleZone(picked) })
                }}
                onClear={() => {
                  setAreaOff(true)
                  set({ zone: null })
                }}
              />
            </div>
          )}

          {/* The caller's own location, the way to the very door: asked for on WhatsApp while they are on the phone */}
          {(form.pinSource !== 'Customer' && form.pinSource !== 'Rider') || !pasted ? (
            <LocationLink
              phone={form.phone}
              token={form.locationShareToken ?? null}
              onToken={(token) => set({ locationShareToken: token })}
              onShared={onShared}
            />
          ) : null}

          <Field
            id={`${ids}-street`}
            label={t('deliveryStreetLabel')}
            error={triedWhere && whereErrors.address ? t('deliveryNeedsStreet') : null}
          >
            {(a) => (
              <Input
                {...a}
                value={form.address}
                onChange={(e) => set({ address: e.target.value })}
                maxLength={DELIVERY_LIMITS.address}
                className='h-12 text-base'
                autoComplete='off'
                autoFocus={zones.length === 0}
              />
            )}
          </Field>

          <div className='grid grid-cols-3 gap-2'>
            {(
              [
                ['building', 'deliveryBuildingLabel'],
                ['floor', 'deliveryFloorLabel'],
                ['apartment', 'deliveryApartmentLabel'],
              ] as const
            ).map(([field, label]) => (
              <Field key={field} id={`${ids}-${field}`} label={t(label)}>
                {(a) => (
                  <Input
                    {...a}
                    value={form[field]}
                    onChange={(e) => set({ [field]: e.target.value })}
                    maxLength={DELIVERY_LIMITS[field]}
                    className='h-12 text-base'
                    autoComplete='off'
                  />
                )}
              </Field>
            ))}
          </div>

          <MoreForRider
            open={form.directions.trim() !== '' || pasted !== ''}
            directions={
              <Field
                id={`${ids}-directions`}
                label={t('deliveryDirectionsLabel')}
                error={triedWhere && whereErrors.tooLong ? t('problemTooLong') : null}
              >
                {(a) => (
                  <Input
                    {...a}
                    value={form.directions}
                    onChange={(e) => set({ directions: e.target.value })}
                    placeholder={t('deliveryDirectionsHint')}
                    maxLength={DELIVERY_LIMITS.directions}
                    className='h-12 text-base'
                    autoComplete='off'
                  />
                )}
              </Field>
            }
            map={
              <>
                {/* A pin for the rider: it never fills in the area, and the street only when it is empty */}
                <AddressSearchField
                  onPick={(place) => {
                    setAreaOff(false)
                    set({
                      location: `${place.lat.toFixed(6)}, ${place.lng.toFixed(6)}`,
                      address: form.address.trim()
                        ? form.address
                        : (place.address ?? '').slice(0, DELIVERY_LIMITS.address),
                      // Found on the map: near the door, not the door
                      pinSource: 'Search',
                    })
                  }}
                />
                <PinState
                  reading={reading}
                  failed={quote.isError}
                  pinned={pinned}
                  distance={toNumber(terms?.distanceMeters)}
                  onRetry={() => quote.refetch()}
                />
                {pinned && (
                  <Button variant='ghost' size='sm' className='h-9 self-start' onClick={() => set({ location: '' })}>
                    {t('deliveryPinRemove')}
                  </Button>
                )}
              </>
            }
          />

          {pinArea && (
            <Warning>
              <span className='flex flex-1 flex-wrap items-center gap-2'>
                <span className='flex-1'>{t('deliveryPinInOtherArea', { area: localizedName(pinArea.name) })}</span>
                <Button variant='outline' size='sm' className='h-9' onClick={() => set({ zone: pinArea })}>
                  {t('deliveryUseArea', { area: localizedName(pinArea.name) })}
                </Button>
              </span>
            </Warning>
          )}

          <div className='grid grid-cols-[auto_1fr] gap-2'>
            <Button
              variant='outline'
              size='lg'
              className='h-14'
              onClick={() => setStep('who')}
              aria-label={t('goBack')}
            >
              <ArrowLeft className='size-5 rtl:rotate-180' aria-hidden />
            </Button>
            <Button size='lg' className='h-14 text-lg' onClick={toCheck}>
              {t('deliveryNextTo', { step: t('deliveryStepCheck') })}
              <ArrowRight className='size-5 rtl:rotate-180' aria-hidden />
            </Button>
          </div>
        </>
      )}

      {step === 'check' && (
        <CheckStep
          name={shownName}
          phone={normalizePhone(form.phone, country)}
          form={form}
          zone={zone}
          zonesListed={zones.length > 0}
          pinned={pinned}
          pinSource={pinSource}
          sending={sending}
          alternatives={reading ? [] : alternatives}
          onSendTo={(to) => {
            setSendTo(to)
            // Areas belong to a branch: the one picked here does not follow the order to another
            if (to) set({ zone: null })
          }}
          warnings={
            terms && (
              <>
                {pinned && !terms.inRange && !sending && (
                  <Warning>{t(outOfRangeKey(terms), { km: toNumber(terms.radiusKm) })}</Warning>
                )}
                {!sending && terms.zoneOff && terms.zoneName && (
                  <Warning>
                    <span>
                      <bdi>{localizedName(terms.zoneName)}</bdi> · {t('deliveryAreaOff')}
                    </span>
                  </Warning>
                )}
                {minimum > 0 && itemsTotal < minimum && (
                  <Warning>{t('deliveryUnderMinimum', { amount: moneyText(minimum) })}</Warning>
                )}
              </>
            )
          }
          fee={sending || terms ? fee : null}
          eta={!sending && terms?.etaMinutes != null ? toNumber(terms.etaMinutes) : null}
          rider={rider}
          onRider={setRider}
          onEditWho={() => setStep('who')}
          onEditWhere={() => setStep('where')}
          reading={reading}
          onSave={save}
        />
      )}
    </div>
  )
}
