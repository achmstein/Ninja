import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useFeatures } from '@/lib/brand'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import { type CardCustomer } from '@/features/customer/customer-card'
import { getOpenTicketsOptions } from './api/queries'
import type { PlacePanelProps } from './place-panel'
import {
  elapsedSeconds,
  expiresInSeconds,
  findOption,
  formatBillingHours,
  isHolding,
  isRunning,
  isTimed,
  optionSeconds,
  PLACE_OUT_OF_SERVICE,
  stayBilledHours,
  tariffOptions,
} from './status'
import { useSecondsClock, useStayActions } from './use-places'

/**
 * The place panel's state and what follows from it: the clock, the confirmations, the customer
 * picker, the place's status (running, seated, held, out of service), its stay's bill and the
 * hours it has run on each rate. The panel and its views read it.
 */
export function usePlacePanel({ place, stay, reservation, onOpenChange, onStarted, onSeated }: PlacePanelProps) {
  const t = useT()
  const features = useFeatures()
  const localized = useLocalized()
  const locale = useLocale()
  const money = useMoney()
  const navigate = useNavigate()
  const actions = useStayActions()
  const open = place != null
  const now = useSecondsClock(open)

  const [startOpen, setStartOpen] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [pendingOption, setPendingOption] = useState<string | null>(null)
  // Customer picker: adds a member (running) or names the party (reserved)
  const [pickerFor, setPickerFor] = useState<'member' | 'assign' | null>(null)
  const [cardFor, setCardFor] = useState<CardCustomer | null>(null)

  const running = isRunning(stay)
  const held = !running && reservation != null && isHolding(reservation)
  // A party seated on their reservation at a plain table: theirs until the till clears it
  const seated = !running ? (place?.seatedReservation ?? null) : null
  const timed = isTimed(place, features.timeBilling)
  const outOfService = Number(place?.status) === PLACE_OUT_OF_SERVICE
  const stayId = toNumber(stay?.id)
  const reservationId = toNumber(reservation?.id)
  const options = tariffOptions(place?.tariff)

  // The running stay's bill, for the jump to it
  const { data: tickets } = useQuery({
    ...getOpenTicketsOptions(),
    enabled: open && running,
  })
  const ticket = running ? tickets?.find((candidate) => toNumber(candidate.sessionId) === stayId) : undefined

  const currentCode = stay?.currentOptionCode ?? null
  const elapsed = running ? elapsedSeconds(stay, now) : 0
  const used = running ? options.filter((o) => optionSeconds(stay, o.code, now) > 0) : []
  const billed = stay ? stayBilledHours(stay) : 0
  const billedLabel = formatBillingHours(billed, t)
  const expiresIn = held ? expiresInSeconds(reservation, now) : null
  const optionName = (code: string | null) =>
    localized(findOption(stay?.tariff ?? place?.tariff, code)?.name) || code || ''
  const timeOf = (iso: string) =>
    new Date(iso).toLocaleTimeString(locale, {
      hour: 'numeric',
      minute: '2-digit',
    })

  const close = () => onOpenChange(false)

  return {
    place,
    stay,
    reservation,
    onOpenChange,
    onStarted,
    onSeated,
    t,
    features,
    localized,
    locale,
    money,
    navigate,
    actions,
    open,
    now,
    startOpen,
    setStartOpen,
    confirmEnd,
    setConfirmEnd,
    confirmCancel,
    setConfirmCancel,
    pendingOption,
    setPendingOption,
    pickerFor,
    setPickerFor,
    cardFor,
    setCardFor,
    running,
    held,
    seated,
    timed,
    outOfService,
    stayId,
    reservationId,
    options,
    tickets,
    ticket,
    currentCode,
    elapsed,
    used,
    billed,
    billedLabel,
    expiresIn,
    optionName,
    timeOf,
    close,
  }
}

export type PlacePanelState = ReturnType<typeof usePlacePanel>
