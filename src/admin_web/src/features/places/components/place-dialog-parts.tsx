import { type PlaceViewModel, type TariffRequest } from '@ninja/api/spaces'
import { fromLocalizedValue, type LocalizedValue } from '@/components/localized-input'
import { PLACE_ROOM, tariffOptions } from '../status'

let nextKey = 1

export const DEFAULT_ROUNDING = 15

export const ROUNDING_CHOICES = [5, 10, 15, 30, 60]

export type OptionDraft = {
  key: number
  /** Kept for a rate the place already has — stays and requests name it —
   *  and derived from the English name for a new one */
  code: string
  name: LocalizedValue
  rate: string
}

export const draft = (code: string, name: LocalizedValue, rate: number | string | undefined): OptionDraft => ({
  key: nextKey++,
  code,
  name,
  rate: rate == null || Number(rate) === 0 ? '' : String(Number(rate)),
})

/** "Single Player" → "single-player": the code a new rate goes by. */
function codeFor(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * The rates a new place starts with: a room gets the single/multi pair, a
 * table or station one standard rate. The prices come from the last place
 * of that kind that has them, so adding "Room 6" is just a name.
 */
export function defaultOptions(kind: number, places: PlaceViewModel[]): OptionDraft[] {
  const rateOf = (code: string) =>
    [...places]
      .reverse()
      .flatMap((p) => tariffOptions(p.tariff))
      .find((o) => o.code === code)?.hourlyRate
  if (kind === PLACE_ROOM) {
    return [
      draft('single', { en: 'Single', ar: 'سنجل' }, rateOf('single')),
      draft('multi', { en: 'Multi', ar: 'مالتي' }, rateOf('multi')),
    ]
  }
  return [draft('standard', { en: 'Standard', ar: 'عادي' }, rateOf('standard'))]
}

export function toTariff(options: OptionDraft[], rounding: number): TariffRequest | null {
  // A rate named in Arabic only spells no code, so it takes its position
  const list = options.map((o, index) => ({
    code: o.code || codeFor(o.name.en) || `rate-${index + 1}`,
    name: fromLocalizedValue(o.name),
    hourlyRate: Number(o.rate),
  }))
  const codes = new Set(list.map((o) => o.code))
  const valid =
    list.length > 0 &&
    codes.size === list.length &&
    list.every(
      (o) =>
        o.code.length > 0 &&
        (o.name.en !== null || o.name.ar !== null) &&
        Number.isFinite(o.hourlyRate) &&
        o.hourlyRate > 0
    ) &&
    Number.isInteger(rounding) &&
    rounding >= 1
  if (!valid) return null
  return { options: list, roundingMinutes: rounding }
}

/** The tariff as the server would echo it, for a before/after compare. */
export function tariffKey(tariff: TariffRequest | null): string {
  if (!tariff) return ''
  return JSON.stringify({
    rounding: Number(tariff.roundingMinutes),
    options: tariff.options.map((o) => [o.code, o.name.en ?? '', o.name.ar ?? '', Number(o.hourlyRate)]),
  })
}

export interface PlaceDialogProps {
  /** The place being edited, or null when adding a new one. */
  place: PlaceViewModel | null
  /** Every place of the branch, for the rates a new one starts with. */
  places: PlaceViewModel[]
  open: boolean
  onOpenChange: (open: boolean) => void
}
