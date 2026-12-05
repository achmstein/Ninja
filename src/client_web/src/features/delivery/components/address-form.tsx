import * as SheetPrimitive from '@radix-ui/react-dialog'
import { ArrowLeft, Check, Loader2, LocateFixed, MapPin, Phone, Trash2 } from 'lucide-react'
import { type DeliveryAddress } from '@/stores/delivery-store'
import { showPhone } from '@/lib/brand'
import { pointOf } from '@/lib/geo'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { pillAction } from '@/components/ui/ninja-sheet'
import { AddressSearch } from './address-search'
import { DetailChips } from './detail-chips'
import { MapPicker } from './map-pin'
import { useAddressForm } from './use-address-form'

/**
 * One address, in two steps the way delivery apps ask: the map alone first
 * (move it until the pin is on the door, then confirm), then the few words
 * a rider needs. Only the area and street (or a landmark, where streets have
 * no names) is asked for; building, floor and apartment are for those who
 * have them. A new one is confirmed only once its pin was put somewhere
 * (moved, or found by "use my location"): the map's starting point is the
 * branch, and a rider sent there finds nobody. A signed-in customer's number
 * is their account's, shown and changed only if they ask; theirs is saved on
 * their account, a guest's stays on the device. An address being changed
 * opens on its words, the map one tap away. Removing one is at the foot of
 * its form, asked once more.
 */
export function AddressForm(props: {
  initial: DeliveryAddress | null
  onDone: (address: DeliveryAddress | null) => void
  /** Backed out of the map before a new address's pin was confirmed */
  onCancel: () => void
}) {
  const { initial } = props
  const {
    t,
    auth,
    branch,
    phonePlaceholder,
    isGuest,
    location,
    explain,
    point,
    setPoint,
    pinned,
    setPinned,
    flyTo,
    setFlyTo,
    moved,
    setMoved,
    street,
    setStreet,
    building,
    setBuilding,
    floor,
    setFloor,
    apartment,
    setApartment,
    directions,
    setDirections,
    setPhone,
    name,
    setName,
    kind,
    setKind,
    step,
    setStep,
    pinTried,
    setEditPhone,
    tried,
    removing,
    setRemoving,
    phone,
    remove,
    busy,
    phoneOk,
    streetOk,
    nameOk,
    problem,
    phoneField,
    confirmPin,
    leavePin,
    save,
    forget,
  } = useAddressForm(props)
  return (
    <form
      className='flex flex-col gap-3'
      onSubmit={(e) => {
        e.preventDefault()
        if (step === 'pin') confirmPin()
        else void save()
      }}
    >
      {step === 'pin' ? (
        // The map alone, the whole screen: the one thing to do is put the pin on the door. Its own
        // layer over the sheet, so nothing of the sheet's slide holds it in
        <SheetPrimitive.Root open onOpenChange={(open) => !open && leavePin()}>
          <SheetPrimitive.Portal>
            <SheetPrimitive.Content
              aria-describedby={undefined}
              className='bg-background fixed inset-0 z-[100] flex flex-col outline-none'
            >
              <SheetPrimitive.Title className='sr-only'>{t('deliveryConfirmPin')}</SheetPrimitive.Title>
              <div className='relative min-h-0 flex-1'>
                <MapPicker
                  start={point}
                  to={flyTo}
                  onSettle={(settled, byUser) => {
                    setPoint(settled)
                    if (byUser) {
                      setPinned(true)
                      setMoved(true)
                    }
                  }}
                  className='absolute inset-0 h-full rounded-none'
                />
                {/* Back, and a street named rather than found, on the map itself: the map flies there, and the pin is then put on the door */}
                <div className='absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex items-start gap-2'>
                  <button
                    type='button'
                    onClick={leavePin}
                    aria-label={t('back')}
                    className='bg-background text-foreground grid size-11 shrink-0 place-items-center rounded-full shadow-md'
                  >
                    <ArrowLeft className='size-5 rtl:rotate-180' />
                  </button>
                  <div className='min-w-0 flex-1'>
                    <AddressSearch
                      near={pointOf(branch)}
                      onPick={(place) => {
                        setFlyTo({ lat: place.lat, lng: place.lng })
                        setPinned(true)
                        setMoved(true)
                        if (!street.trim() && place.address) setStreet(place.address)
                      }}
                    />
                  </div>
                </div>
                {location.canLocate && (
                  <button
                    type='button'
                    onClick={() => {
                      setMoved(false)
                      // Back to the fix there is at once; a fresher one follows it
                      if (location.here) setFlyTo({ ...location.here })
                      location.locate()
                    }}
                    disabled={location.locating}
                    className='bg-primary text-primary-foreground text-note absolute end-3 bottom-3 isolate flex h-12 items-center gap-2 rounded-full ps-4 pe-5 font-bold shadow-lg transition-transform active:scale-95'
                  >
                    {/* Until the phone has said where it is, or the map was moved by hand, it calls for the tap */}
                    {!pinned && !location.here && !location.locating && (
                      <span
                        aria-hidden
                        className='bg-primary absolute inset-0 -z-10 rounded-full opacity-50 motion-safe:animate-ping'
                      />
                    )}
                    {location.locating ? (
                      <Loader2 className='size-5 animate-spin' />
                    ) : (
                      <LocateFixed className='size-5' />
                    )}
                    {location.locating ? t('locating') : t('locateMe')}
                  </button>
                )}
              </div>
              <div className='flex flex-col gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]'>
                {explain && !moved ? (
                  // Why the app would like the position, before the browser asks for it
                  <button
                    type='button'
                    onClick={() => location.locate()}
                    disabled={location.locating}
                    className='bg-primary/10 text-foreground text-caption -mt-1 flex items-center gap-3 rounded-2xl p-3 text-start'
                  >
                    {location.locating ? (
                      <Loader2 className='text-primary size-5 shrink-0 animate-spin' />
                    ) : (
                      <LocateFixed className='text-primary size-5 shrink-0' />
                    )}
                    <span className='flex flex-col gap-0.5'>
                      <span className='font-semibold'>{t('useMyLocation')}</span>
                      <span className='text-muted-foreground'>{t('deliveryPinWhy')}</span>
                    </span>
                  </button>
                ) : (
                  <p
                    role={pinTried && !pinned ? 'alert' : undefined}
                    className={cn(
                      'text-caption -mt-1 px-1',
                      pinTried && !pinned ? 'text-destructive' : 'text-muted-foreground'
                    )}
                  >
                    {pinTried && !pinned ? t('deliveryNeedPin') : t('deliveryMovePin')}
                  </p>
                )}
                {/* Outside the form in the page (a layer of its own), so it confirms by its own tap */}
                <button type='button' onClick={confirmPin} className={cn(pillAction, 'text-body h-14')}>
                  <Check className='size-4' strokeWidth={3} />
                  {t('deliveryConfirmPin')}
                </button>
              </div>
            </SheetPrimitive.Content>
          </SheetPrimitive.Portal>
        </SheetPrimitive.Root>
      ) : (
        <>
          {/* Where the pin is, as a small map that stays still; a tap opens the whole map to move it */}
          <button
            type='button'
            onClick={() => setStep('pin')}
            aria-label={t('deliveryAdjustPin')}
            className='relative block h-32 overflow-hidden rounded-[1.25rem] text-start'
          >
            <div className='pointer-events-none absolute inset-0' aria-hidden>
              <MapPicker start={point} onSettle={() => {}} className='h-full' />
            </div>
            <span className='bg-background text-foreground text-caption absolute end-2 bottom-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold shadow-md'>
              <MapPin className='size-3.5' />
              {t('deliveryAdjustPin')}
            </span>
          </button>

          <Input
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            placeholder={t('deliveryStreet')}
            aria-label={t('deliveryStreet')}
            aria-invalid={tried && !streetOk}
            aria-describedby={tried && problem ? 'address-problem' : undefined}
            maxLength={300}
            autoComplete='street-address'
          />
          {/* The building, floor and apartment as chips, each added only if wanted, and a note for the rider under them */}
          <DetailChips
            title={t('deliveryDetails')}
            optional={t('optional')}
            details={[
              { key: 'building', label: t('deliveryBuilding'), value: building, onChange: setBuilding, maxLength: 100 },
              {
                key: 'floor',
                label: t('deliveryFloor'),
                value: floor,
                onChange: setFloor,
                numeric: true,
                maxLength: 50,
              },
              {
                key: 'apartment',
                label: t('deliveryApartment'),
                value: apartment,
                onChange: setApartment,
                maxLength: 50,
              },
            ]}
            note={{ label: t('deliveryRiderNote'), value: directions, onChange: setDirections, maxLength: 500 }}
          />
          {isGuest && (
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('deliveryYourName')}
              aria-label={t('deliveryYourName')}
              aria-invalid={tried && !nameOk}
              aria-describedby={tried && problem ? 'address-problem' : undefined}
              maxLength={100}
              autoComplete='name'
            />
          )}
          {phoneField ? (
            <Input
              value={phone}
              onChange={(e) => {
                // Typing keeps the field: a number that turns valid mid-way does not fold it away
                setEditPhone(true)
                setPhone(e.target.value)
              }}
              placeholder={phonePlaceholder || t('deliveryPhone')}
              aria-label={t('deliveryPhone')}
              aria-invalid={tried && !phoneOk}
              aria-describedby={tried && problem ? 'address-problem' : undefined}
              type='tel'
              inputMode='tel'
              autoComplete='tel'
              // The digits read left to right, but the field sits with the others: on the right in Arabic
              dir='ltr'
              className='rtl:text-right'
            />
          ) : (
            phoneOk && (
              <div className='flex min-h-11 items-center gap-3 px-1'>
                <Phone className='text-muted-foreground size-4 shrink-0' />
                <span className='flex min-w-0 flex-1 flex-col'>
                  <span className='text-muted-foreground text-caption'>{t('deliveryPhone')}</span>
                  <bdi dir='ltr' className='text-note font-semibold'>
                    {showPhone(phone)}
                  </bdi>
                </span>
                <button
                  type='button'
                  onClick={() => setEditPhone(true)}
                  className='text-note min-h-11 px-2 font-semibold underline underline-offset-4'
                >
                  {t('deliveryChange')}
                </button>
              </div>
            )
          )}
          {tried && problem && (
            <p id='address-problem' role='alert' className='text-destructive text-caption px-1'>
              {problem}
            </p>
          )}

          {auth.isAuthenticated && (
            <div className='flex flex-wrap items-center gap-2' role='group' aria-label={t('deliveryLabel')}>
              {(['home', 'work'] as const).map((k) => (
                <button
                  key={k}
                  type='button'
                  aria-pressed={kind === k}
                  onClick={() => setKind(kind === k ? 'other' : k)}
                  className={cn(
                    'text-note h-11 rounded-full px-4 font-semibold',
                    kind === k ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  )}
                >
                  {k === 'home' ? t('deliveryLabelHome') : t('deliveryLabelWork')}
                </button>
              ))}
            </div>
          )}

          <button type='submit' disabled={busy} className={cn(pillAction, 'mt-1')}>
            {busy ? <Loader2 className='size-4 animate-spin' /> : <Check className='size-4' strokeWidth={3} />}
            {t('deliverySaveAddress')}
          </button>
          {initial?.id != null &&
            (removing ? (
              <div className='flex flex-col gap-2' role='group' aria-label={t('deliveryRemoveConfirm')}>
                <p className='text-note text-center font-semibold'>{t('deliveryRemoveConfirm')}</p>
                <div className='grid grid-cols-2 gap-2'>
                  <button
                    type='button'
                    onClick={() => setRemoving(false)}
                    className='bg-muted text-note h-11 rounded-full font-semibold'
                  >
                    {t('deliveryKeep')}
                  </button>
                  <button
                    type='button'
                    onClick={() => void forget()}
                    disabled={remove.isPending}
                    className='bg-destructive text-note h-11 rounded-full font-semibold text-white'
                  >
                    {t('deliveryRemoveYes')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type='button'
                onClick={() => setRemoving(true)}
                className='text-destructive text-note flex h-11 items-center justify-center gap-2 font-semibold'
              >
                <Trash2 className='size-4' />
                {t('deliveryRemoveAddress')}
              </button>
            ))}
        </>
      )}
    </form>
  )
}
