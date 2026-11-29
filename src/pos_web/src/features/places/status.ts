import type {
  LocalizedText,
  PlaceViewModel,
  ReservationViewModel,
  StayViewModel,
  TariffViewModel,
} from '@ninja/api/spaces/types.gen'
import { tariffOptions } from '@ninja/web-core/places'
import type { useT } from '@/lib/i18n'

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
  optionSeconds,
  roundedHours,
} from '@ninja/web-core/places'

type Translate = ReturnType<typeof useT>

// PlaceKind, as Spaces.API serialises it
export const PLACE_ROOM = 1
export const PLACE_TABLE = 2
export const PLACE_STATION = 3

// PlaceDisplayStatus: what listPlaces returns
export const PLACE_AVAILABLE = 1
const PLACE_OCCUPIED = 2
export const PLACE_HELD = 3
export const PLACE_OUT_OF_SERVICE = 4

// StayStatus (1 was Held, before the reservation became its own thing)
export const STAY_RUNNING = 2
export const STAY_ENDED = 3

// ReservationStatus
export const RESERVATION_REQUESTED = 1
export const RESERVATION_CONFIRMED = 2
export const RESERVATION_CANCELLED = 4

/** The one place colour means something on the floor: the place's state. */
export const placeStatusDot: Record<number, string> = {
  [PLACE_AVAILABLE]: 'bg-green-500',
  [PLACE_OCCUPIED]: 'bg-red-500',
  [PLACE_HELD]: 'bg-amber-500',
  [PLACE_OUT_OF_SERVICE]: 'bg-gray-400',
}

export function isRoom(place: PlaceViewModel | null | undefined): boolean {
  return Number(place?.kind ?? PLACE_ROOM) === PLACE_ROOM
}

/**
 * A place with a clock: it has a tariff, so it runs stays. Pass the time
 * billing switch where the business's is at hand: with it off, a place that
 * kept its tariff from a bigger plan is a plain table here.
 */
export function isTimed(place: PlaceViewModel | null | undefined, timeBilling = true): boolean {
  return timeBilling && Boolean(place?.isTimed)
}

/** Seconds a reservation has left before it lapses; null when it never will. */
export function expiresInSeconds(reservation: ReservationViewModel, nowMs: number): number | null {
  return reservation.expiresAt ? Math.max(0, (new Date(reservation.expiresAt).getTime() - nowMs) / 1000) : null
}

export function formatBillingHours(hours: number | string | undefined, t: Translate): string {
  return t('billedHoursFormat', { hours: Number(hours ?? 0) })
}

/**
 * The people in the room as the customer picker offers them: everyone on
 * the roster who has an account. A member with no name still shows, as
 * the picker labels the blank.
 */
export function stayRoster(stay: StayViewModel | null | undefined): { id: string; name: string }[] {
  return (stay?.members ?? [])
    .filter((member) => member.customerId)
    .map((member) => ({
      id: String(member.customerId),
      name: member.customerName ?? '',
    }))
}

/** The rate options as one line: "Single 50 · Multi 80" or the one rate. */
export function tariffLine(
  tariff: TariffViewModel | null | undefined,
  money: (value: number | string | undefined) => string,
  localized: (text: LocalizedText | null | undefined) => string
): string {
  const options = tariffOptions(tariff)
  if (options.length === 0) return ''
  if (options.length === 1) return money(options[0].hourlyRate)
  return options.map((o) => `${localized(o.name)} ${money(o.hourlyRate)}`).join(' · ')
}
