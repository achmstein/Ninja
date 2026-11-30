import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useRoomsGroup } from '@/app/hub'
import { useAuth } from 'react-oidc-context'
import { useBranchStore } from '@/stores/branch-store'
import { useFeatures } from '@/lib/brand'
import { useProfileGate } from '@/features/auth/public'
import { PLACE_AVAILABLE } from './places'
import { useMyHold } from './stays'
import { useAtBranch, useBranchesByDistance, useBranchSwitch } from './use-branch-switch'
import { useBookablePlacesByBranch, useVisit, useVisitTab, type BranchPlaces } from './visit'

/**
 * The places to book, as any theme draws them (docs/visit-tab.html): every branch that takes
 * bookings, the closest first once the customer's position is known, one viewed at a time where
 * there are several; where booking is open and what is free; the customer's own room when they are
 * in one; and what a tap on a place does. Where there is nothing to book the tab does not exist, and
 * an old link to it goes home.
 */
export function usePlacesPage() {
  const { seat, settling } = useVisit()
  const { visible } = useVisitTab()
  const navigate = useNavigate()
  const auth = useAuth()
  const branchId = useBranchStore((s) => s.branchId)
  const atBranch = useAtBranch()
  const hold = useMyHold()
  const features = useFeatures()
  const { ensureProfileComplete, profileGateDialog } = useProfileGate()
  const { request: requestBranch } = useBranchSwitch()
  const stay = seat.kind === 'stay' ? seat.stay : undefined

  useEffect(() => {
    if (!visible) navigate({ to: '/', replace: true })
  }, [visible, navigate])

  // Live RoomStatusChanged updates + 30s fallback poll (app parity)
  useRoomsGroup()
  const { groups, isLoading } = useBookablePlacesByBranch()
  const multi = groups.length > 1
  // Never asked for on opening: read where the browser gives it, else the customer's tap
  const { sorted, location, anyPoint } = useBranchesByDistance(
    multi,
    groups.map((g) => g.branch)
  )
  const ordered = sorted.flatMap(({ item, meters }) => {
    const group = groups.find((g) => g.branch === item)
    return group ? [{ ...group, meters }] : []
  })
  const places = ordered.flatMap((g) => g.places)
  // One branch at a time, chosen on the dial: the one the customer is at, else the nearest
  const [viewId, setViewId] = useState<number | null>(null)
  const viewed =
    ordered.find((g) => Number(g.branch.id) === viewId) ??
    ordered.find((g) => Number(g.branch.id) === branchId) ??
    ordered[0]
  // The selected branch's own places: the notify switch is the branch's, as is the room the customer is in
  const here = groups.find((g) => Number(g.branch.id) === branchId)?.places ?? []

  const takesBookings = (group: BranchPlaces) => features.reservations && (group.branch.isReservationsEnabled ?? true)
  const freeCount = places.filter((p) => Number(p.status) === PLACE_AVAILABLE).length

  return {
    /** The tab exists here: something to book */
    visible,
    /** The stays have not answered yet: whether the customer's room sits over the places is not known */
    settling,
    /** At a scanned table: telling them to scan a table is noise */
    atTable: seat.kind === 'table',
    /** The customer's running clock, and its place when it is one of these */
    stay,
    mine: stay ? here.find((p) => String(p.id) === String(stay.placeId)) : undefined,
    /** Their hold, which opens its card into the reservation: one hold is all anyone gets */
    hold,
    signedIn: auth.isAuthenticated,
    isLoading,
    /** Several branches take bookings: a dial picks the one viewed */
    multi,
    branches: ordered,
    viewed,
    view: setViewId,
    /** The branches whose places show now: the viewed one, or the only one */
    shown: multi ? (viewed ? [viewed] : []) : ordered,
    location,
    /** Some branch has a point on the map, so a distance can be given once the position is known */
    anyPoint,
    freeCount,
    hasPlaces: places.length > 0,
    reservationsEnabled: groups.length === 0 ? features.reservations : groups.some(takesBookings),
    /** Every place at the customer's branch taken: the way to be told when one frees up */
    allBusy: here.length > 0 && here.every((p) => Number(p.status) !== PLACE_AVAILABLE) && freeCount === 0,
    /**
     * Whether a branch's places may be booked now: one place at a time (a hold, or a clock running;
     * the server refuses a second either way), and another branch's only while the customer is at none
     */
    canReserveAt: (group: BranchPlaces) =>
      !hold && !stay && takesBookings(group) && (Number(group.branch.id) === branchId || !atBranch),
    /**
     * A tap on a place to book it: a guest is asked to sign in, a profile with gaps to fill them, and
     * another branch's place moves the app there first (the order comes along); then `open` runs
     */
    book: async (placeBranchId: number, open: () => void, askSignIn: () => void) => {
      if (!auth.isAuthenticated) return askSignIn()
      if (hold || stay) return
      if (!(await ensureProfileComplete())) return
      requestBranch(placeBranchId, open)
    },
    /** The profile gate's dialog, drawn by the screen */
    profileGateDialog,
  }
}

export type PlacesPage = ReturnType<typeof usePlacesPage>
