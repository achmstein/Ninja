import { useId, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { KnownAddressView } from '@ninja/api/ordering/types.gen'
import { useAllowedBranches } from '@ninja/web-core/branches'
import { useBranchStore } from '@/stores/branch-store'
import { useBrand } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber, useMoney } from '@/lib/money'
import { digitCount, normalizePhone } from '@/lib/phone'
import { useDebounced } from '@/lib/use-debounced'
import { useBranchName } from '@/features/branch/use-branch-name'
import { useAddressLine, useDistanceText } from '@/features/deliveries/delivery-details'
import { emptyDelivery, useSale, type PinSource, type SaleDelivery } from '@/features/sale/cart'
import { MIN_PHONE_DIGITS, toSaleZone, validatePhoneDelivery } from '@/features/sale/sale-delivery'
import { getKnownDeliveryAddressesOptions, resolveDeliveryBranchForStaffOptions } from './api/queries'
import { branchOffers, callerDelivery, chosenArea, offeredBranch, pinArea } from './call-centre'

/** The call centre's state: the caller's number and who it belongs to, their addresses and branches, the order being taken and sending it to the branch picked */
export function useCallCentre() {
  const t = useT()
  const money = useMoney()
  const localized = useLocalized()
  const line = useAddressLine()
  const distance = useDistanceText()
  const branchName = useBranchName()
  const ids = useId()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const brand = useBrand()
  const country = brand?.locale.country ?? 'EG'
  const searchOn = brand?.maps?.search === true
  const { branches: allBranches } = useAllowedBranches()
  const setBranchId = useBranchStore((s) => s.setBranchId)
  const sale = useSale()

  const [name, setName] = useState('')
  const [form, setForm] = useState<SaleDelivery>(emptyDelivery)
  const [picked, setPicked] = useState<number | null>(null)
  const [confirmingPaused, setConfirmingPaused] = useState<number | null>(null)
  // The named area the agent picked by name, and whether they took off the one the map point is in
  const [areaId, setAreaId] = useState<number | null>(null)
  const [areaOff, setAreaOff] = useState(false)
  const [tried, setTried] = useState(false)
  const set = (patch: Partial<SaleDelivery>) => setForm((f) => ({ ...f, ...patch }))

  const lookupPhone = useDebounced(
    digitCount(form.phone) >= MIN_PHONE_DIGITS ? normalizePhone(form.phone, country) : '',
    400
  )
  const known = useQuery({
    ...getKnownDeliveryAddressesOptions({
      // Any branch's deliveries: the call centre answers for all of them
      query: {
        phone: lookupPhone || undefined,
        everyBranch: true,
      },
    }),
    enabled: lookupPhone !== '',
  })

  // The point on the map, as coordinates: set by a search pick or an earlier address, never typed.
  // Asked with none too: the answer then lists every branch that delivers, for the agent to pick from
  const location = form.location.trim()
  const resolution = useQuery({
    ...resolveDeliveryBranchForStaffOptions({
      query: { location: location || undefined },
    }),
    staleTime: 60_000,
    // The named areas are the same wherever the caller is: the picker keeps them while another point is asked
    placeholderData: keepPreviousData,
  })
  const settled = !resolution.isFetching && resolution.data !== undefined
  const answer = settled ? resolution.data : undefined
  const zones = resolution.data?.zones ?? []
  const reaching = answer?.branches ?? []
  const { offers, byHand } = branchOffers(reaching, answer?.delivering ?? [])
  const offered = offeredBranch(offers, byHand, picked)
  // The area picked by name goes first, with its branch; without one, the area the map point is in
  const area = chosenArea(zones, areaId, pinArea(reaching, zones, offered), areaOff)
  const branchId = area ? toNumber(area.branchId) : offered
  const pin =
    answer?.latitude != null && answer.longitude != null
      ? {
          latitude: toNumber(answer.latitude),
          longitude: toNumber(answer.longitude),
        }
      : null

  const pickKnown = (a: KnownAddressView) => {
    setPicked(null)
    // Another address altogether: its own point says the area again
    setAreaId(null)
    setAreaOff(false)
    setForm({
      address: a.address,
      building: a.building ?? '',
      floor: a.floor ?? '',
      apartment: a.apartment ?? '',
      directions: a.directions ?? '',
      phone: form.phone || a.phone || '',
      location: a.latitude != null && a.longitude != null ? `${toNumber(a.latitude)}, ${toNumber(a.longitude)}` : '',
      latitude: null,
      longitude: null,
      // An earlier address keeps where its pin came from: the customer's own, a rider's, or a search
      pinSource: (a.pinSource as PinSource | undefined) ?? null,
    })
  }

  /** The till moves to the branch that makes the order, and the sale pad opens there with the caller on it */
  const startAt = (target: number, delivery: SaleDelivery | null) => {
    sale.setTarget(null)
    sale.clear()
    sale.setCustomer({
      id: null,
      name: name.trim(),
      phone: normalizePhone(form.phone, country),
    })
    sale.setDelivery(delivery)
    if (target !== useBranchStore.getState().branchId) {
      setBranchId(target)
      // Everything on screen is the branch's: its menu, its prices, its stock
      queryClient.resetQueries()
    }
    navigate({ to: '/sale' })
  }

  const errors = validatePhoneDelivery(form, name, true)
  const deliver = () => {
    setTried(true)
    if (Object.keys(errors).length > 0 || branchId == null || !settled) return
    startAt(
      branchId,
      callerDelivery({ ...form, zone: area ? toSaleZone(area) : null, phone: normalizePhone(form.phone, country) }, pin)
    )
  }

  const pickup = (target: number) => {
    setTried(true)
    if (!name.trim() || digitCount(form.phone) < MIN_PHONE_DIGITS) return
    startAt(target, null)
  }

  const reading = !settled && !resolution.isError
  return {
    t,
    money,
    localized,
    line,
    distance,
    branchName,
    ids,
    navigate,
    queryClient,
    brand,
    country,
    searchOn,
    allBranches,
    setBranchId,
    sale,
    name,
    setName,
    form,
    setForm,
    picked,
    setPicked,
    confirmingPaused,
    setConfirmingPaused,
    areaId,
    setAreaId,
    areaOff,
    setAreaOff,
    tried,
    setTried,
    set,
    lookupPhone,
    known,
    location,
    resolution,
    settled,
    answer,
    zones,
    reaching,
    offers,
    byHand,
    offered,
    area,
    branchId,
    pin,
    pickKnown,
    startAt,
    errors,
    deliver,
    pickup,
    reading,
  }
}
