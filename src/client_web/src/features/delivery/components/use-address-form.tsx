import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { addressFormProfileKey } from '@/api/keys'
import { useDeliveryStore, type DeliveryAddress } from '@/stores/delivery-store'
import { useSelectedBranch } from '@/lib/branch'
import { useBrand, usePhoneRule } from '@/lib/brand'
import { pointOf, useLocationPermission, useMyLocation, type LatLng } from '@/lib/geo'
import { useT } from '@/lib/i18n'
import { formatPhone, isValidPhone, normalizePhone } from '@/lib/phone'
import { problemMessage } from '@/lib/problem'
import { getMyProfile } from '@/lib/services/identity'
import { toast } from '@/lib/toast'
import { addMyAddressMutation, deleteMyAddressMutation, updateMyAddressMutation } from '../api/mutations'
import { getMyAddressesQueryKey, resolveDeliveryBranchOptions } from '../api/queries'
import { addressBody, fromSaved } from '../delivery'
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
  const phonePlaceholder = usePhoneRule().placeholder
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
    const known = initial?.phone ?? null
    // Shown the local way; read however it is typed or a phone's autofill hands it over
    return known == null ? null : formatPhone(known, country)
  })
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
  const problem = !pinned
    ? t('deliveryNeedPin')
    : !streetOk
      ? t('deliveryNeedStreet')
      : !phoneOk
        ? t('deliveryNeedPhone')
        : null

  // The account's number is shown, not asked for; a field on request, or when there is none that works
  const phoneField = editPhone || (!phoneOk && !profile.isLoading)

  // Whether any branch brings an order to the pin, asked while it is still on the map (a moment after
  // it comes to rest): a door nobody delivers to is said there, not after its street, building and
  // phone have been typed for nothing
  const [asked, setAsked] = useState<LatLng | null>(null)
  useEffect(() => {
    if (step !== 'pin' || !pinned) return
    const timer = setTimeout(() => setAsked({ lat: point.lat, lng: point.lng }), 500)
    return () => clearTimeout(timer)
  }, [step, pinned, point.lat, point.lng])
  const reach = useQuery({
    ...resolveDeliveryBranchOptions({ query: { latitude: asked?.lat ?? 0, longitude: asked?.lng ?? 0 } }),
    enabled: asked != null,
    staleTime: 60_000,
  })
  const settled = asked != null && asked.lat === point.lat && asked.lng === point.lng
  const unreached = pinned && settled && reach.data != null && (reach.data.branches ?? []).length === 0

  // The press can come before that answer (a pin dropped and confirmed in one go): then it is asked
  // for now, and the press waits for it. An answer that never comes lets the pin through: the order's
  // own quote is the last word either way
  const [checking, setChecking] = useState(false)
  const confirmPin = async () => {
    if (checking) return
    if (!pinned || unreached) {
      setPinTried(true)
      return
    }
    if (!settled || reach.data == null) {
      const at = { lat: point.lat, lng: point.lng }
      setChecking(true)
      const answer = await queryClient
        .fetchQuery({
          ...resolveDeliveryBranchOptions({ query: { latitude: at.lat, longitude: at.lng } }),
          staleTime: 60_000,
        })
        .catch(() => null)
      setChecking(false)
      setAsked(at)
      if (answer != null && (answer.branches ?? []).length === 0) {
        setPinTried(true)
        return
      }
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
    // A guest has no account to save it to: it is kept on this device, and goes with their order once
    // they sign in to send it
    if (!auth.isAuthenticated) {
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
    step,
    setStep,
    pinTried,
    unreached,
    checking,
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
