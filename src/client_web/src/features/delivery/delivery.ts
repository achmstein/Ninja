import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import type { CustomerAddressView, DeliveringBranch, LocalizedText } from '@ninja/api/ordering'
import type { BranchResponse } from '@ninja/api/tenant'
import { GUEST_OWNER, useDeliveryStore, type DeliveryAddress } from '@/stores/delivery-store'
import { useBranches, useSelectedBranch } from '@/lib/branch'
import { useFeatures } from '@/lib/brand'
import { useAtBranch } from '@/features/places/public'
import { getDeliveryQuoteOptions, getMyAddressesOptions, resolveDeliveryBranchOptions } from './api/queries'
import { useKeepGuestAddress } from './keep-guest-address'
import type { OrderDestination } from './order-destination'

/** What stands in the way of a delivery, for the tray to say */
export type DeliveryProblem = 'signIn' | 'address' | 'checking' | 'quoteFailed' | 'range' | 'areaOff' | 'minimum' | null

/**
 * Where the order is going when it is brought: what the tray shows and
 * checkout sends. Offered when the branch delivers and the customer is not
 * ordering to a table or a room; then the address is quoted by the branch
 * (in range, the fee, the minimum) and the order can go once it is in range
 * and the items reach the minimum. An address inside one of the branch's
 * named areas is quoted that area's fee and minimum, and carries its name.
 */
export type DeliveryState = {
  /** The branch delivers and the order is not for a place in it */
  offered: boolean
  /** Offered and chosen: the order is to be brought */
  active: boolean
  address: DeliveryAddress | null
  /** What the branch adds for bringing it; 0 until quoted */
  fee: number
  minimum: number
  /** How much more the items must come to before it can go; 0 when enough */
  short: number
  /** The branch answered for this address */
  quoted: boolean
  inRange: boolean
  /** The branch's named area the address is in, when it is in one */
  zoneName: LocalizedText | null
  /** About how many minutes the area says a delivery there takes; null when unsaid */
  etaMinutes: number | null
  /**
   * The branch the address belongs to, when that is not the one the order
   * is at: the order moves there (lib/use-delivery-branch.ts), or, while the
   * customer is at this branch, is offered the move.
   */
  servedBy: { branchId: number; meters: number } | null
  /** Some branch reaches the address; false when none goes that far */
  reached: boolean
  /** The branch the order is to move to now, for the address: servedBy, unless the customer is at this branch */
  moveTo: number | null
  /** Active, addressed, in range and enough: nothing stands in the way */
  ready: boolean
  problem: DeliveryProblem
  /** Ask the branch again, after a quote that never came back */
  retryQuote: () => void
  setWanted: (wanted: boolean) => void
  setAddress: (address: DeliveryAddress | null) => void
}

/**
 * What stands in the way, in the order the customer meets it: no address, the branch still
 * answering (or not answering at all), too far, an area the branch has
 * stopped delivering to for a while, too little. Pure, so it is tested apart
 * from the queries.
 */
export function deliveryProblem(s: {
  active: boolean
  /**
   * A guest: a delivery needs an account. They still say where it goes and are told what the branch
   * answers (too far, the fee, the minimum) before being asked to sign in: with nothing else in the
   * way, signing in is what is left
   */
  needsSignIn?: boolean
  hasAddress: boolean
  quoted: boolean
  quoteFailed: boolean
  inRange: boolean
  /** The address is in a named area the branch switched off for now */
  zoneOff?: boolean
  short: number
}): DeliveryProblem {
  if (!s.active) return null
  if (!s.hasAddress) return s.needsSignIn ? 'signIn' : 'address'
  if (s.quoteFailed) return 'quoteFailed'
  if (!s.quoted) return 'checking'
  if (!s.inRange) return 'range'
  if (s.zoneOff) return 'areaOff'
  if (s.short > 0) return 'minimum'
  return s.needsSignIn ? 'signIn' : null
}

/**
 * The branch that delivers to an address: the nearest of those the server
 * says reach it that the customer can order from (open, taking orders).
 * The one the order is at already, when it reaches it, is kept only when
 * it is that nearest one: the address, not the last branch, decides. A
 * branch that has stopped delivering to the address's area for now is the
 * answer only when no other reaches it.
 */
export function servingBranch(
  reaching: DeliveringBranch[],
  branches: BranchResponse[]
): { branchId: number; meters: number } | null {
  const open = reaching.filter((candidate) => {
    const branch = branches.find((b) => Number(b.id) === Number(candidate.branchId))
    return branch != null && branch.isActive !== false && branch.isOrderingEnabled !== false
  })
  const serving = open.find((candidate) => candidate.zoneOff !== true) ?? open[0]
  return serving ? { branchId: Number(serving.branchId), meters: Number(serving.distanceMeters) } : null
}

/** Whose the delivery choice on this device is: the signed-in account, or the guest */
function useDeliveryOwner(): string {
  const auth = useAuth()
  return auth.isAuthenticated ? (auth.user?.profile.sub ?? GUEST_OWNER) : GUEST_OWNER
}

export function useDelivery(destination: OrderDestination, subtotal: number): DeliveryState {
  const auth = useAuth()
  const branch = useSelectedBranch()
  const { data: branches = [] } = useBranches()
  const delivers = useFeatures().delivery === true
  const owner = useDeliveryOwner()
  const store = useDeliveryStore()
  const claim = useDeliveryStore((s) => s.claim)
  const { data: saved } = useMyAddresses()
  // A door pinned as a guest joins the account's addresses once they have signed in
  useKeepGuestAddress(auth.isAuthenticated && store.owner === owner, saved)

  // The device changed hands (a sign-out, another account): the last one's address goes
  useEffect(() => {
    claim(owner)
  }, [owner, claim])

  // A signed-in customer's address is one of theirs, or none (removed elsewhere, or someone else's)
  const ownersAddress =
    store.owner === owner &&
    store.address != null &&
    (store.address.id == null || saved == null || saved.some((a) => Number(a.id) === store.address?.id))
      ? store.address
      : null

  // The business delivers (an add-on it bought, and on), and so does one of its branches: whichever
  // the order is at now, the address picks the one that brings it
  const offered =
    delivers &&
    !destination &&
    branches.some((b) => b.isActive !== false && b.isDeliveryEnabled === true && b.isOrderingEnabled !== false)
  const active = offered && store.wanted
  // A delivery needs an account, but not to say where it goes: a guest pins their door and is quoted
  // for it (the fee, the minimum, whether the branch reaches it), and signs in to send it
  const needsSignIn = active && !auth.isAuthenticated
  const address = ownersAddress

  const quoteQuery = useQuery({
    ...getDeliveryQuoteOptions({
      query: { latitude: address?.latitude ?? 0, longitude: address?.longitude ?? 0 },
    }),
    enabled: active && address != null,
    staleTime: 60_000,
  })
  // Which branches reach the address, asked of no branch in particular
  const resolveQuery = useQuery({
    ...resolveDeliveryBranchOptions({
      query: { latitude: address?.latitude ?? 0, longitude: address?.longitude ?? 0 },
    }),
    enabled: active && address != null,
    staleTime: 60_000,
  })
  const resolution = address != null ? resolveQuery.data : undefined
  const serving = resolution ? servingBranch(resolution.branches ?? [], branches) : null
  const servedBy = serving && serving.branchId !== Number(branch?.id) ? serving : null
  const reached = resolution == null || serving != null
  // The order follows the address to its branch, unless the customer is at this one (a bill, a hold, a clock)
  const atBranch = useAtBranch()
  const moveTo = active && servedBy != null && !atBranch ? servedBy.branchId : null

  const quote = quoteQuery.data
  // While the order is on its way to the address's branch, this one's answer is not the one that counts
  const quoted =
    quote != null && address != null && !(resolveQuery.isPending && resolveQuery.isFetching) && moveTo == null
  const inRange = quoted && quote.delivers && quote.inRange
  const fee = quoted ? Number(quote.fee) : 0
  const minimum = quoted ? Number(quote.minimumOrder) : 0
  const short = Math.max(0, minimum - subtotal)
  const eta = inRange && quote.etaMinutes != null ? Number(quote.etaMinutes) : null
  const problem = deliveryProblem({
    active,
    needsSignIn,
    hasAddress: address != null,
    quoted,
    quoteFailed: quoteQuery.isError && !quoteQuery.isFetching,
    inRange,
    zoneOff: quoted && quote.zoneOff === true,
    short,
  })

  return {
    offered,
    active,
    address,
    fee: active && inRange && problem !== 'areaOff' ? fee : 0,
    minimum,
    short,
    quoted,
    inRange,
    zoneName: inRange ? (quote.zoneName ?? null) : null,
    etaMinutes: eta != null && eta > 0 ? eta : null,
    servedBy,
    reached,
    moveTo,
    ready: active && problem == null,
    problem,
    retryQuote: () => void quoteQuery.refetch(),
    setWanted: store.setWanted,
    setAddress: store.setAddress,
  }
}

/** A signed-in customer's saved addresses, latest first; none for a guest */
export function useMyAddresses() {
  const auth = useAuth()
  const delivers = useFeatures().delivery === true
  return useQuery({
    ...getMyAddressesOptions(),
    enabled: auth.isAuthenticated && delivers,
  })
}

export function fromSaved(saved: CustomerAddressView): DeliveryAddress {
  return {
    id: Number(saved.id),
    latitude: Number(saved.latitude),
    longitude: Number(saved.longitude),
    address: saved.address,
    building: saved.building,
    floor: saved.floor,
    apartment: saved.apartment,
    directions: saved.directions,
    phone: saved.phone,
  }
}

/** The body an address is saved with */
export function addressBody(address: DeliveryAddress) {
  return {
    latitude: address.latitude,
    longitude: address.longitude,
    address: address.address,
    building: address.building || null,
    floor: address.floor || null,
    apartment: address.apartment || null,
    directions: address.directions || null,
    phone: address.phone || null,
  }
}
