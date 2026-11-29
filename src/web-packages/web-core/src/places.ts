import type {
  LocalizedText,
  RateOptionViewModel,
  ReservationViewModel,
  StayViewModel,
  TariffViewModel,
} from '@ninja/api/spaces/types.gen'

// The rules of a place, its stay and its reservation that the till and the back office both read
// (docs/frontend-architecture-plan.md: share places with admin_web). What each app draws from them
// stays in its own features/places.

// StayStatus (1 was Held, before the reservation became its own thing)
const STAY_RUNNING = 2

// ReservationStatus
const RESERVATION_REQUESTED = 1
const RESERVATION_CONFIRMED = 2

// Branded so a failed guard does not narrow the stay away
export type RunningStay = StayViewModel & { readonly __state: 'running' }

export function isRunning(stay: StayViewModel | null | undefined): stay is RunningStay {
  return stay != null && Number(stay.status) === STAY_RUNNING
}

/** Requested or confirmed: somebody is on their way, or due later. */
export function isOpenReservation(
  reservation: ReservationViewModel | null | undefined
): reservation is ReservationViewModel {
  if (reservation == null) return false
  const status = Number(reservation.status)
  return status === RESERVATION_REQUESTED || status === RESERVATION_CONFIRMED
}

/** Open and keeping the place right now: made for now, or its time has come. */
export function isHolding(reservation: ReservationViewModel | null | undefined): boolean {
  return isOpenReservation(reservation) && Boolean(reservation.isHolding)
}

export function tariffOptions(tariff: TariffViewModel | null | undefined): RateOptionViewModel[] {
  return tariff?.options ?? []
}

/** A tariff with a choice of rates (single / multi). */
export function hasOptions(tariff: TariffViewModel | null | undefined): boolean {
  return tariffOptions(tariff).length > 1
}

export function findOption(
  tariff: TariffViewModel | null | undefined,
  code: string | null | undefined
): RateOptionViewModel | undefined {
  return code ? tariffOptions(tariff).find((o) => o.code === code) : undefined
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hh = String(Math.floor(s / 3600)).padStart(2, '0')
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

/** Seconds since the stay's clock started; once ended, the stay's whole length. */
export function elapsedSeconds(stay: StayViewModel, nowMs: number): number {
  const end = stay.endedAt ? new Date(stay.endedAt).getTime() : nowMs
  return stay.startedAt ? (end - new Date(stay.startedAt).getTime()) / 1000 : 0
}

// The server bills in rounding steps (1.25, 2.5, ...) and puts the rounded
// figures on the stay once a segment closes; these read them rather than
// estimating
export function stayBilledHours(stay: StayViewModel): number {
  return (stay.costs ?? []).reduce((sum, c) => sum + Number(c.hours ?? 0), 0)
}

/**
 * What the stay would cost if it ended this second: every segment, the
 * running one included, rounded the way the server rounds when a segment
 * closes, at the tariff snapshot's rate for its option. The bill only gets
 * the real figure when the stay ends; this is the preview.
 */
export function estimateStayCost(
  stay: StayViewModel,
  nowMs: number
): {
  lines: {
    code: string
    name: LocalizedText | undefined
    seconds: number
    hours: number
    amount: number
  }[]
  hours: number
  amount: number
} {
  const rounding = Number(stay.tariff?.roundingMinutes ?? 15) || 15
  const lines = tariffOptions(stay.tariff).map((option) => {
    const seconds = optionSeconds(stay, option.code, nowMs)
    const hours = roundedHours(seconds, rounding)
    return {
      code: option.code ?? '',
      name: option.name,
      seconds,
      hours,
      amount: hours * Number(option.hourlyRate ?? 0),
    }
  })
  return {
    lines,
    hours: lines.reduce((sum, l) => sum + l.hours, 0),
    amount: lines.reduce((sum, l) => sum + l.amount, 0),
  }
}

/** Seconds spent on one rate option across the stay's segments. */
export function optionSeconds(stay: StayViewModel, code: string | undefined, nowMs: number): number {
  return (stay.segments ?? [])
    .filter((segment) => segment.optionCode === code && segment.startTime)
    .reduce((sum, segment) => {
      const end = segment.endTime ? new Date(segment.endTime).getTime() : nowMs
      return sum + (end - new Date(segment.startTime!).getTime()) / 1000
    }, 0)
}

/**
 * The server's rounding, in the open: minutes to the nearest step of the
 * tariff (a quarter hour by default), halves away from zero.
 */
export function roundedHours(seconds: number, roundingMinutes = 15): number {
  const minutes = seconds / 60
  if (minutes <= 0) return 0
  return (Math.round(minutes / roundingMinutes) * roundingMinutes) / 60
}
