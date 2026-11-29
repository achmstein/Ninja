import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCustomerOrigin, useFeatures } from '@/lib/brand'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { placeQrUrl } from '@/lib/qr'
import { toast } from '@/lib/toast'
import { useOrderActions } from '@/features/orders/use-order-actions'
import { getPlaceReservationHistoryOptions, getPlaceStayHistoryOptions } from '../api/queries'
import {
  estimateStayCost,
  hasOptions,
  isHolding,
  isRunning,
  PLACE_OUT_OF_SERVICE,
  placeStatusConfig,
  tariffOptions,
} from '../status'
import { useStayActions } from '../use-places'
import type { PlaceDetailPanelProps } from './place-detail-panel'
import { HISTORY_PAGE } from './place-detail-panel-model'

/** The place panel's state: the clock, the stay's and reservations' history, the confirms open, and the actions on the stay */
export function usePlaceDetailPanel({ place, stay, reservation, onStartHeld }: PlaceDetailPanelProps) {
  const t = useT()
  const customerOrigin = useCustomerOrigin()
  const features = useFeatures()
  const locale = useLocale()
  const localized = useLocalized()
  const actions = useStayActions()
  const orderActions = useOrderActions()
  const placeId = Number(place.id)
  const timed = Boolean(place.isTimed)

  // 1s clock for the live timer and the hold countdown
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  // The parent keys this panel by place id, so switching places resets this
  const [historyLimit, setHistoryLimit] = useState(HISTORY_PAGE)
  const historyQuery = useQuery({
    ...getPlaceStayHistoryOptions({
      path: { id: placeId },
      query: { limit: historyLimit },
    }),
    enabled: timed,
    placeholderData: keepPreviousData,
  })
  const history = historyQuery.data ?? []

  // Past reservations: shown for a place that takes them, or that ever did
  const [reservationLimit, setReservationLimit] = useState(HISTORY_PAGE)
  const reservationsQuery = useQuery({
    ...getPlaceReservationHistoryOptions({
      path: { id: placeId },
      query: { limit: reservationLimit },
    }),
    placeholderData: keepPreviousData,
    enabled: features.reservations,
  })
  const pastReservations = reservationsQuery.data ?? []

  const [confirmEnd, setConfirmEnd] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [pendingOption, setPendingOption] = useState<string | null>(null)
  const [cancelOrder, setCancelOrder] = useState<number | null>(null)
  const [rejectOrder, setRejectOrder] = useState<number | null>(null)
  // Customer picker: names the owner (assign) or adds a member
  const [pickerFor, setPickerFor] = useState<'member' | 'assign' | null>(null)

  const running = isRunning(stay)
  const held = !running && reservation != null && isHolding(reservation)
  // A party seated on their reservation at a plain table: theirs until the staff clear it
  const seated = !running ? (place.seatedReservation ?? null) : null
  const outOfService = Number(place.status) === PLACE_OUT_OF_SERVICE
  const placeStatus = placeStatusConfig[Number(place.status ?? 0)]

  const stayId = Number(stay?.id)
  const reservationId = Number(reservation?.id)
  const options = tariffOptions(stay?.tariff)
  const currentOption = stay?.currentOptionCode ?? null
  const estimate = stay && running ? estimateStayCost(stay, now) : null
  const expiresInSeconds =
    held && reservation.expiresAt ? Math.max(0, (new Date(reservation.expiresAt).getTime() - now) / 1000) : null

  const copyQrLink = () => {
    navigator.clipboard.writeText(placeQrUrl(customerOrigin, placeId))
    toast.success(t('placeLinkCopied'))
  }

  const confirmHold = () => {
    if (!reservation) return
    // The customer asked for the clock to start the moment the counter
    // confirms the reservation. With a rate to pick that they did not
    // pick, ask first; otherwise the server starts at the rate they asked for
    if (reservation.startOnConfirm && hasOptions(place.tariff) && !reservation.requestedOptionCode) {
      onStartHeld(reservation, 'confirm')
    } else {
      actions.confirm(reservationId, null, Boolean(reservation.startOnConfirm))
    }
  }

  // Seat the party: at a timed place with a choice of rates, ask which;
  // at a plain table there is no clock to start
  const startHeld = () => {
    if (!reservation) return
    if (timed && hasOptions(place.tariff)) onStartHeld(reservation, 'start')
    else actions.seat(reservationId, null, timed)
  }

  const members = stay?.members ?? []
  return {
    place,
    stay,
    reservation,
    t,
    customerOrigin,
    features,
    locale,
    localized,
    actions,
    orderActions,
    placeId,
    timed,
    now,
    setNow,
    historyLimit,
    setHistoryLimit,
    historyQuery,
    history,
    reservationLimit,
    setReservationLimit,
    reservationsQuery,
    pastReservations,
    confirmEnd,
    setConfirmEnd,
    confirmCancel,
    setConfirmCancel,
    pendingOption,
    setPendingOption,
    cancelOrder,
    setCancelOrder,
    rejectOrder,
    setRejectOrder,
    pickerFor,
    setPickerFor,
    running,
    held,
    seated,
    outOfService,
    placeStatus,
    stayId,
    reservationId,
    options,
    currentOption,
    estimate,
    expiresInSeconds,
    copyQrLink,
    confirmHold,
    startHeld,
    members,
  }
}
