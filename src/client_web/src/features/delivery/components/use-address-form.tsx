import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { addressFormProfileKey } from '@/api/keys'
import { useDeliveryStore, type DeliveryAddress } from '@/stores/delivery-store'
import { useGuestStore } from '@/stores/guest-store'
import { useSelectedBranch } from '@/lib/branch'
import { useBrand, usePhoneRule } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { formatPhone, isValidPhone, normalizePhone } from '@/lib/phone'
import { problemMessage } from '@/lib/problem'
import { getMyProfile } from '@/lib/services/identity'
import { toast } from '@/lib/toast'
import { labelKind, storedLabel, type LabelKind } from '@/features/delivery/address-line'
import { addressBody, fromSaved } from '@/features/delivery/delivery'
import { pointOf, useLocationPermission, useMyLocation, type LatLng } from '@/features/delivery/geo'
import { addMyAddressMutation, deleteMyAddressMutation, updateMyAddressMutation } from '../api/mutations'
import { getMyAddressesQueryKey } from '../api/queries'
import { COUNTRY_CENTRES } from './address-sheet'

/** An address as typed: the area, the street and the door, the pin and how far it can be trusted, and saving it */
export function useAddressForm({
  initial,
  onDone,
  onCancel,
}: {
  initial: DeliveryAddress | null
  onDone: (address: DeliveryAddress | null) => void
  /** Backed out of the map before a new address's pin was confirmed */
  onCancel: () => void
}) {
  const t = useT()
  const auth = useAuth()
  const queryClient = useQueryClient()
  const branch = useSelectedBranch()
  const country = useBrand()?.locale.country ?? 'EG'
  // A mobile as the business's country writes one, to show in the field
  const phonePlaceholder = usePhoneRule((s) => s.placeholder)
  const guestPhone = useGuestStore((s) => s.contact?.phone ?? '')
  const guestName = useGuestStore((s) => s.contact?.name ?? '')
  const isGuest = !auth.isAuthenticated
  // A new address takes the GPS's own fix, not the coarse one the branch list may have had: at once where
  // the browser gives it already, else on the customer's word, once they have read why (under the map)
  const location = useMyLocation(initial == null, { precise: true, quiet: true })
  const permission = useLocationPermission()
  const explain =
    initial == null && !location.here && location.canLocate && (permission === 'prompt' || permission === null)

  const [point, setPoint] = useState<LatLng>(() =>
    initial
      ? { lat: initial.latitude, lng: initial.longitude }
      : (location.here ?? pointOf(branch) ?? COUNTRY_CENTRES[country] ?? COUNTRY_CENTRES.EG)
  )
  // The pin was put on a door: an address being changed already was; a new one once moved or located
  const [pinned, setPinned] = useState(initial != null || location.here != null)
  // The map flies to where the customer is each time a fix comes (the coarse one, then the GPS's),
  // until the customer moves it themselves; "Use my location" hands it back to the fix
  const [flyTo, setFlyTo] = useState<LatLng | null>(null)
  const [moved, setMoved] = useState(initial != null)
  const [flownTo, setFlownTo] = useState<LatLng | null>(initial == null ? location.here : null)
  if (!moved && location.here && location.here !== flownTo) {
    setFlownTo(location.here)
    setFlyTo(location.here)
    setPinned(true)
  }

  const [street, setStreet] = useState(initial?.address ?? '')
  const [building, setBuilding] = useState(initial?.building ?? '')
  const [floor, setFloor] = useState(initial?.floor ?? '')
  const [apartment, setApartment] = useState(initial?.apartment ?? '')
  const [directions, setDirections] = useState(initial?.directions ?? '')
  // What the customer typed; until then their own number (a guest's checkout one, or the account's)
  const [typedPhone, setPhone] = useState<string | null>(() => {
    const known = initial?.phone ?? (guestPhone || null)
    // Shown the local way; read however it is typed or a phone's autofill hands it over
    return known == null ? null : formatPhone(known, country)
  })
  // A guest's name, asked here beside the rider's number: the two are the
  // guest's contact for the order, so checkout need not ask for them again
  const [name, setName] = useState(guestName)
  const [kind, setKind] = useState<LabelKind>(labelKind(initial?.label))
  // A name the customer gave it before is kept; only Home and Work are offered now
  const labelText = labelKind(initial?.label) === 'other' ? (initial?.label ?? '') : ''
  const [step, setStep] = useState<'pin' | 'details'>(initial ? 'details' : 'pin')
  const [pinTried, setPinTried] = useState(false)
  const [editPhone, setEditPhone] = useState(false)
  const [tried, setTried] = useState(false)
  const [removing, setRemoving] = useState(false)

  const profile = useQuery({
    queryKey: addressFormProfileKey(),
    queryFn: getMyProfile,
    enabled: auth.isAuthenticated && typedPhone == null,
    staleTime: 5 * 60_000,
  })
  const phone = typedPhone ?? profile.data?.phoneNumber?.trim() ?? ''

  const refresh = () => queryClient.invalidateQueries({ queryKey: getMyAddressesQueryKey() })
  const add = useMutation({ ...addMyAddressMutation(), onSuccess: refresh })
  const update = useMutation({ ...updateMyAddressMutation(), onSuccess: refresh })
  const remove = useMutation({ ...deleteMyAddressMutation(), onSuccess: refresh })
  const busy = add.isPending || update.isPending

  const phoneOk = isValidPhone(phone, country)
  const streetOk = street.trim().length > 0
  const nameOk = !isGuest || name.trim().length > 0
  const problem = !pinned
    ? t('deliveryNeedPin')
    : !streetOk
      ? t('deliveryNeedStreet')
      : !nameOk
        ? t('deliveryNeedName')
        : !phoneOk
          ? t('deliveryNeedPhone')
          : null

  // The account's number is shown, not asked for; a field only for a guest, on request, or when there is none that works
  const phoneField = isGuest || editPhone || (!phoneOk && !profile.isLoading)

  const confirmPin = () => {
    if (!pinned) {
      setPinTried(true)
      return
    }
    // The map is the customer's now: coming back to it starts where they left it, not at a fix
    setMoved(true)
    setFlyTo(null)
    setConfirmed(true)
    setStep('details')
  }

  // Back from the whole map: to the words, once the pin was confirmed before; a new one goes back to where it came from
  const [confirmed, setConfirmed] = useState(initial != null)
  const leavePin = () => (confirmed ? setStep('details') : onCancel())

  const save = async () => {
    setTried(true)
    if (problem) return
    const address: DeliveryAddress = {
      id: initial?.id,
      label: storedLabel(kind, labelText),
      latitude: point.lat,
      longitude: point.lng,
      address: street.trim(),
      building: building.trim() || null,
      floor: floor.trim() || null,
      apartment: apartment.trim() || null,
      directions: directions.trim() || null,
      // In the one international form, however it was typed
      phone: normalizePhone(phone, country),
    }
    if (isGuest) {
      // The guest's contact is now known: placing the order goes straight through
      useGuestStore.getState().setContact({ name: name.trim(), phone: normalizePhone(phone, country) })
      onDone(address)
      return
    }
    try {
      const body = addressBody(address)
      const savedAddress =
        address.id != null
          ? await update.mutateAsync({ path: { addressId: address.id }, body })
          : await add.mutateAsync({ body })
      toast.success(t('deliveryAddressSaved'))
      onDone(fromSaved(savedAddress))
    } catch (error) {
      toast.error(problemMessage(error, t, 'deliveryAddressNotSaved'))
    }
  }

  const forget = async () => {
    if (initial?.id == null) return
    try {
      await remove.mutateAsync({ path: { addressId: initial.id } })
      const { address, setAddress } = useDeliveryStore.getState()
      if (address?.id === initial.id) setAddress(null)
      toast.success(t('deliveryAddressRemoved'))
      onDone(null)
    } catch (error) {
      toast.error(problemMessage(error, t, 'deliveryAddressNotRemoved'))
    } finally {
      setRemoving(false)
    }
  }
  return {
    t,
    auth,
    queryClient,
    branch,
    country,
    phonePlaceholder,
    guestPhone,
    guestName,
    isGuest,
    location,
    permission,
    explain,
    point,
    setPoint,
    pinned,
    setPinned,
    flyTo,
    setFlyTo,
    moved,
    setMoved,
    flownTo,
    setFlownTo,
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
    typedPhone,
    setPhone,
    name,
    setName,
    kind,
    setKind,
    labelText,
    step,
    setStep,
    pinTried,
    setPinTried,
    editPhone,
    setEditPhone,
    tried,
    setTried,
    removing,
    setRemoving,
    profile,
    phone,
    refresh,
    add,
    update,
    remove,
    busy,
    phoneOk,
    streetOk,
    nameOk,
    problem,
    phoneField,
    confirmPin,
    confirmed,
    setConfirmed,
    leavePin,
    save,
    forget,
  }
}
