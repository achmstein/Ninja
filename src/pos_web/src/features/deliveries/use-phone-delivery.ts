import { useCallback, useState } from 'react'
import type { KnownAddressView } from '@ninja/api/ordering/types.gen'
import { toNumber } from '@/lib/money'
import { digitCount, editablePhone, normalizePhone } from '@/lib/phone'
import {
  emptyDelivery,
  type PinSource,
  type SaleCustomer,
  type SaleDelivery,
  type SaleRider,
  type SaleSendTo,
} from '@/features/sale/cart'
import {
  keptSendTo,
  MIN_PHONE_DIGITS,
  toSaleZone,
  validateDeliveryWhere,
  validateDeliveryWho,
  zoneIn,
} from '@/features/sale/sale-delivery'
import type { Step } from './phone-delivery-form'
import { useTillDeliveryQuote } from './use-deliveries'
import { useAccountByPhone, useKnownAddresses } from './use-phone-lookup'

/**
 * The phone delivery form's state and what follows from it: the step, the
 * address as typed, who is calling (the account the sale is for, or the one
 * the number belongs to), the branch's areas and the terms for the area or
 * pin, a nearer branch to send it to, the rider, and the moves between steps.
 * [save] hands the delivery and the customer back once both steps are right.
 */
export function usePhoneDelivery({
  initial,
  customer,
  onSave,
  country,
  callCentre,
}: {
  initial: SaleDelivery | null
  customer: SaleCustomer | null
  onSave: (delivery: SaleDelivery, customer: SaleCustomer) => void
  country: string
  callCentre: boolean
}) {
  // Changing a delivery already made opens on its last step: everything is there to look over
  // The sale already says who it is for, number and all: nobody is asked twice, the form opens on where
  const [step, setStep] = useState<Step>(
    initial ? 'check' : customer?.name.trim() && digitCount(customer.phone ?? '') >= MIN_PHONE_DIGITS ? 'where' : 'who'
  )
  const [form, setForm] = useState<SaleDelivery>(
    () => initial ?? { ...emptyDelivery, phone: editablePhone(customer?.phone) }
  )
  const [name, setName] = useState(customer?.name ?? '')
  // Opened past the first step, for a customer the sale already had
  const [cameWithCustomer] = useState(step === 'where')
  const theirAddresses = useKnownAddresses(
    cameWithCustomer ? (customer?.id ?? null) : null,
    cameWithCustomer ? (customer?.phone ?? '') : '',
    country
  )
  const [sendTo, setSendTo] = useState<SaleSendTo | null>(initial?.sendTo ?? null)
  const [rider, setRider] = useState<SaleRider | null>(initial?.rider ?? null)
  // The cashier took off the area the pin is in: it is not put back until the pin changes
  const [areaOff, setAreaOff] = useState(false)
  // A step's mistakes show once its Next was pressed; the phone's once it was left
  const [triedWho, setTriedWho] = useState(false)
  const [triedWhere, setTriedWhere] = useState(false)
  const [phoneLeft, setPhoneLeft] = useState(false)
  const set = (patch: Partial<SaleDelivery>) => setForm((f) => ({ ...f, ...patch }))

  // Who: the account the sale is for already, or the one this number belongs to
  const lookup = useAccountByPhone(form.phone, country, !customer?.id)
  const account: SaleCustomer | null = customer?.id ? customer : lookup.account
  const shownName = account && !name.trim() ? account.name : name

  // Where: the branch's named areas, and the terms for the area picked (or the pin when none is)
  const base = useTillDeliveryQuote()
  const areas = base.data
  const zones = areas?.zones ?? []
  const named = areas ? zoneIn(zones, form.zone?.id) : (form.zone ?? null)
  const quote = useTillDeliveryQuote(form.location, true, named?.id ?? null)
  const terms = quote.data
  const pasted = form.location.trim()
  // The pin is the one read from the text now in the field, never an earlier one's
  const pinned =
    pasted !== '' && quote.settled && quote.answeredFor === pasted && terms?.latitude != null && terms.longitude != null
  const reading = pasted !== '' && !quote.settled
  // With an area picked by name the answer names that area back: the pin's own area is asked apart,
  // so a pin that falls in another area can say so instead of being quietly overruled
  const pinQuote = useTillDeliveryQuote(form.location, named != null && pasted !== '', null)
  const pinArea =
    named && pinQuote.settled && pinQuote.data?.zoneId != null && toNumber(pinQuote.data.zoneId) !== named.id
      ? zoneIn(zones, pinQuote.data.zoneId)
      : null

  const alternatives = pinned && !callCentre ? (terms?.alternatives ?? []) : []
  const sending = keptSendTo(sendTo, alternatives, pinned)
  // No area picked by name: the one the pin fell in (drawn on the map), unless switched off or taken off
  const onMap =
    !named && !areaOff && pinned && terms?.zoneId != null && terms.zoneName != null && !terms.zoneOff
      ? toSaleZone({ ...terms, zoneId: terms.zoneId, name: terms.zoneName })
      : null
  const zone = sending ? null : (named ?? onMap)
  const minimum = sending ? sending.minimumOrder : toNumber(terms?.minimumOrder)
  const fee = sending ? sending.fee : toNumber(terms?.fee)

  // The caller shared where they are: that is the pin now, the area read from it again
  const onShared = useCallback((latitude: number, longitude: number) => {
    setAreaOff(false)
    setForm((f) => ({ ...f, location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`, pinSource: 'Shared' }))
  }, [])
  // How far the pin can be trusted, as the order will say it
  const pinSource: PinSource = pinned
    ? form.pinSource && form.pinSource !== 'None'
      ? form.pinSource
      : 'Search'
    : 'None'

  const whoErrors = validateDeliveryWho(form.phone, shownName, !account)
  const whereErrors = validateDeliveryWhere(form)

  const toWhere = () => {
    setTriedWho(true)
    if (Object.keys(whoErrors).length === 0) setStep('where')
  }
  const toCheck = () => {
    setTriedWhere(true)
    if (Object.keys(whereErrors).length === 0) setStep('check')
  }
  const pickKnown = (a: KnownAddressView) => {
    setTriedWho(true)
    // Another address altogether: its own pin says the area again
    setAreaOff(false)
    setSendTo(null)
    setForm({
      ...emptyDelivery,
      address: a.address,
      building: a.building ?? '',
      floor: a.floor ?? '',
      apartment: a.apartment ?? '',
      directions: a.directions ?? '',
      phone: form.phone || editablePhone(a.phone),
      // Its pin as coordinates, which reads back as the same pin, and where it came from
      location: a.latitude != null && a.longitude != null ? `${toNumber(a.latitude)}, ${toNumber(a.longitude)}` : '',
      pinSource: (a.pinSource as PinSource | undefined) ?? null,
      locationShareToken: form.locationShareToken ?? null,
    })
    if (Object.keys(whoErrors).length === 0) setStep('check')
  }

  const save = () => {
    if (reading) return
    if (Object.keys(whoErrors).length > 0) return setStep('who')
    if (Object.keys(whereErrors).length > 0) return setStep('where')
    const phone = normalizePhone(form.phone, country)
    onSave(
      {
        ...form,
        address: form.address.trim(),
        phone,
        latitude: pinned ? toNumber(terms?.latitude) : null,
        longitude: pinned ? toNumber(terms?.longitude) : null,
        pinSource,
        sendTo: sending,
        zone,
        // Another branch's riders are its own: one picked here never follows the order there
        rider: sending ? null : rider,
      },
      account ? { ...account, name: shownName.trim() || account.name } : { id: null, name: shownName.trim(), phone }
    )
  }

  return {
    step,
    setStep,
    form,
    setForm,
    name,
    setName,
    cameWithCustomer,
    theirAddresses,
    sendTo,
    setSendTo,
    rider,
    setRider,
    areaOff,
    setAreaOff,
    triedWho,
    setTriedWho,
    triedWhere,
    setTriedWhere,
    phoneLeft,
    setPhoneLeft,
    lookup,
    account,
    shownName,
    base,
    areas,
    zones,
    named,
    quote,
    terms,
    pasted,
    pinned,
    reading,
    pinQuote,
    pinArea,
    alternatives,
    sending,
    onMap,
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
  }
}
