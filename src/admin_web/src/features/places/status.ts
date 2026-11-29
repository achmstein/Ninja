import { Armchair, Gamepad2, Trophy } from 'lucide-react'
import {
  type LocalizedText,
  type PlaceViewModel,
  type ReservationViewModel,
  type StayViewModel,
} from '@ninja/api/spaces'
import { isRunning, isOpenReservation, tariffOptions } from '@ninja/web-core/places'
import { type TranslationKey } from '@/lib/i18n'

// The rules both the till and the back office read live in web-core
export {
  isRunning,
  isOpenReservation,
  isHolding,
  tariffOptions,
  hasOptions,
  findOption,
  formatClock,
  elapsedSeconds,
  stayBilledHours,
  estimateStayCost,
} from '@ninja/web-core/places'

// PlaceKind, as Spaces.API serialises it
export const PLACE_ROOM = 1
export const PLACE_TABLE = 2
const PLACE_STATION = 3

/** The kinds in the order the floor lists them: rooms, tables, stations. */
export const placeKinds: { kind: number; key: TranslationKey }[] = [
  { kind: PLACE_ROOM, key: 'rooms' },
  { kind: PLACE_TABLE, key: 'tables' },
  { kind: PLACE_STATION, key: 'stations' },
]

/** One icon per kind, everywhere a place is drawn. Ordering spells the
 *  kind by name ("Table"); Spaces serialises it as a number. */
export function placeKindIcon(kind: number | string | null | undefined) {
  if (kind === PLACE_TABLE || kind === 'Table') return Armchair
  if (kind === PLACE_STATION || kind === 'Station') return Trophy
  return Gamepad2
}

export const placeKindKey: Record<number, TranslationKey> = {
  [PLACE_ROOM]: 'placeKindRoom',
  [PLACE_TABLE]: 'placeKindTable',
  [PLACE_STATION]: 'placeKindStation',
}

// PlaceDisplayStatus: what listPlaces returns
export const PLACE_AVAILABLE = 1
const PLACE_OCCUPIED = 2
const PLACE_HELD = 3
export const PLACE_OUT_OF_SERVICE = 4

// PlaceStatus: what PUT /api/places/{id}/status accepts. Deliberately
// separate from the display values above: there is no Held here, so
// OutOfService is 3, not 4. Passing a display value would set the place
// to Occupied instead.
export const PLACE_PHYSICAL_AVAILABLE = 1
export const PLACE_PHYSICAL_OUT_OF_SERVICE = 3

export const placeStatusConfig: Record<number, { key: TranslationKey; dotClass: string }> = {
  [PLACE_AVAILABLE]: { key: 'statusAvailable', dotClass: 'bg-green-500' },
  [PLACE_OCCUPIED]: { key: 'statusOccupied', dotClass: 'bg-red-500' },
  [PLACE_HELD]: { key: 'held', dotClass: 'bg-amber-500' },
  [PLACE_OUT_OF_SERVICE]: { key: 'outOfService', dotClass: 'bg-gray-400' },
}

// StayStatus (1 was Held; 2, running, is web-core's to read)
export const STAY_CANCELLED = 4

// ReservationStatus (1 and 2, requested and confirmed, are web-core's to read)
export const RESERVATION_SEATED = 3
export const RESERVATION_CANCELLED = 4
export const RESERVATION_EXPIRED = 5
export const RESERVATION_COMPLETED = 6

/** The running stay on a place, if any. */
export function stayForPlace(stays: StayViewModel[], placeId: number | string | undefined): StayViewModel | undefined {
  return stays.find((s) => Number(s.placeId) === Number(placeId) && isRunning(s))
}

/** The next open reservation on a place: the one keeping it now, else the soonest due (the server sorts). */
export function reservationForPlace(
  reservations: ReservationViewModel[],
  placeId: number | string | undefined
): ReservationViewModel | undefined {
  return reservations.find((r) => Number(r.placeId) === Number(placeId) && isOpenReservation(r))
}

/** Whole-number rates print bare ("60"), fractions keep their decimals. */
export function formatRate(rate: number | string | undefined): string {
  const value = Number(rate ?? 0)
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

/**
 * The tariff as one line under the place's name: "Single 60 · Multi 90 /hr"
 * when there is a choice, "40 /hr" for one rate, or "Orders only".
 */
export function tariffLine(
  place: PlaceViewModel,
  t: (key: TranslationKey) => string,
  localized: (text: LocalizedText | null | undefined) => string
): string {
  const options = tariffOptions(place.tariff)
  if (options.length === 0) return t('ordersOnly')
  const rates =
    options.length === 1
      ? formatRate(options[0].hourlyRate)
      : options.map((o) => `${localized(o.name)} ${formatRate(o.hourlyRate)}`).join(' · ')
  return `${rates} ${t('perHour')}`
}

/** Orders names the way people read them: "Room 2" before "Room 10". */
function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

/** The name places are ordered by in either language: the English one, else the Arabic (as the server orders them) */
function orderName(name: LocalizedText | null | undefined): string {
  return name?.en?.trim() || name?.ar?.trim() || ''
}

/**
 * Rooms, then tables, then stations; by name within a kind, one name whatever
 * the screen's language: by the screen's own, the order changed with it.
 */
export function comparePlaces() {
  return (a: PlaceViewModel, b: PlaceViewModel) =>
    Number(a.kind ?? PLACE_ROOM) - Number(b.kind ?? PLACE_ROOM) || naturalCompare(orderName(a.name), orderName(b.name))
}

export function formatDuration(startTime: string, endTime?: string): string {
  const start = new Date(startTime)
  const end = endTime ? new Date(endTime) : new Date()
  const diffMs = Math.max(0, end.getTime() - start.getTime())
  const hours = Math.floor(diffMs / 3_600_000)
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000)
  return `${hours}h ${minutes}m`
}

// The server bills in rounding steps (1.25, 2.5, ...) and puts the rounded
// figures on the stay once it ends; these read them rather than estimating.
export function formatBillingHours(
  hours: number | string | undefined,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
): string {
  return t('billedHoursFormat', { hours: Number(hours ?? 0) })
}

/** "Single 1.25h · Multi 0.5h": the ended stay's hours per rate option. */
export function stayBreakdown(
  stay: StayViewModel,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
  localized: (text: LocalizedText | null | undefined) => string
): string {
  return (stay.costs ?? [])
    .filter((c) => Number(c.hours ?? 0) > 0)
    .map((c) => `${localized(c.optionName)} ${formatBillingHours(c.hours, t)}`)
    .join(' · ')
}
