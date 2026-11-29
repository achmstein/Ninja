import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { TicketSummary } from '@ninja/api/sales/types.gen'
import type { PlaceViewModel, ReservationViewModel, StayViewModel } from '@ninja/api/spaces/types.gen'
import { useFeatures } from '@/lib/brand'
import { toNumber } from '@/lib/money'
import { TICKET_TYPE_TABLE } from '@/lib/ticket-types'
import { billLabel } from '@/features/deliveries/delivery-format'
import { PLACE_AVAILABLE, isHolding, isTimed } from '@/features/places/status'
import { openTicketMutation } from './api/mutations'
import { getOpenTicketsQueryKey } from './api/queries'

/**
 * Opening things from the floor. A place with no clock opens a bill; one with a clock and nothing
 * on it starts the clock (its rate choice, [startPlaceId]); one that is reserved or has a running
 * clock opens its panel ([selectedPlaceId]). A clock just started waits for Sales to open its bill
 * on the event ([startedPlaceId], while the floor polls quickly) and goes there; a bill opens as the
 * sale screen, or its own page for a delivery, which is never added to.
 */
export function useOpenPlace({
  tickets,
  stayForPlace,
  reservationForPlace,
  startedPlaceId,
  setStartedPlaceId,
}: {
  tickets: TicketSummary[]
  stayForPlace: (placeId: number | string | undefined) => StayViewModel | undefined
  reservationForPlace: (placeId: number | string | undefined) => ReservationViewModel | undefined
  /** Held by the floor, whose bills poll quickly while it is set */
  startedPlaceId: number | null
  setStartedPlaceId: (id: number | null) => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const features = useFeatures()
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null)
  const [startPlaceId, setStartPlaceId] = useState<number | null>(null)

  const openTable = useMutation({
    ...openTicketMutation(),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: getOpenTicketsQueryKey() })
      // A new bill has nothing on it yet: straight to the pad, pointed at it
      navigate({ to: '/order/$ticketId', params: { ticketId: String(result.ticketId) } })
    },
  })

  const toTicket = (ticket: TicketSummary) =>
    billLabel(ticket.label).delivery
      ? navigate({ to: '/ticket/$ticketId', params: { ticketId: String(toNumber(ticket.id)) } })
      : navigate({ to: '/order/$ticketId', params: { ticketId: String(toNumber(ticket.id)) } })

  useEffect(() => {
    if (startedPlaceId == null) return
    const bill = tickets.find((ticket) => toNumber(ticket.placeId) === startedPlaceId && ticket.sessionId != null)
    if (bill) {
      setStartedPlaceId(null)
      toTicket(bill)
      return
    }
    // The bill never came (Sales down, event lost): stop the quick poll and
    // leave the cashier on the floor, where the place now shows as occupied
    const giveUp = setTimeout(() => setStartedPlaceId(null), 15_000)
    return () => clearTimeout(giveUp)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedPlaceId, tickets])

  const openBill = (place: PlaceViewModel) =>
    openTable.mutate({
      // A retry on business Wi-Fi must not become a second command
      headers: { 'x-requestid': crypto.randomUUID() },
      // Which table, by its id: what it is called is the server's to say
      body: { type: TICKET_TYPE_TABLE, placeId: toNumber(place.id) },
    })

  const pickPlace = (place: PlaceViewModel) => {
    const id = toNumber(place.id)
    const reservedNow = isHolding(reservationForPlace(place.id))
    if (!isTimed(place, features.timeBilling) && !reservedNow) openBill(place)
    else if (Number(place.status) === PLACE_AVAILABLE && !stayForPlace(place.id) && !reservedNow) setStartPlaceId(id)
    else setSelectedPlaceId(id)
  }

  return {
    toTicket,
    openBill,
    pickPlace,
    opening: openTable.isPending,
    selectedPlaceId,
    setSelectedPlaceId,
    startPlaceId,
    setStartPlaceId,
  }
}
