// How an address reads on one line, and what an address is called. Pure, so
// both can be tested; the components pass the words in their language.

export type AddressParts = {
  address?: string | null
  building?: string | null
  floor?: string | null
  apartment?: string | null
}

export type AddressWords = { building: string; floor: string; apartment: string }

type ListFormatLike = { formatToParts(list: string[]): { type: string; value: string }[] }

/**
 * The separator a language puts between items of a list, without its "and":
 * ", " in English, "، " in Arabic, taken from Intl so nothing hard-codes a
 * language's comma.
 */
export function listSeparator(locale: string): string {
  // Intl.ListFormat is ES2021, newer than this app's TypeScript lib: typed here, and a browser without it gets ", "
  const ListFormat = (Intl as unknown as { ListFormat?: new (locale: string, options: object) => ListFormatLike })
    .ListFormat
  if (!ListFormat) return ', '
  try {
    const literal =
      new ListFormat(locale, { type: 'unit', style: 'short' })
        .formatToParts(['a', 'b', 'c'])
        .find((p) => p.type === 'literal')?.value ?? ', '
    // Some locales' unit lists say "and" between every item (Arabic's "، و"): keep the punctuation only
    const separator = literal.replace(/\p{L}+\s*$/u, '')
    return separator.trim() ? separator.replace(/\s*$/, ' ') : ', '
  } catch {
    return ', '
  }
}

/** The address on one line, the street first: "Tahrir St · Bldg 12, Floor 3" */
export function formatAddressLine(parts: AddressParts, words: AddressWords, locale: string): string {
  const details = [
    parts.building ? `${words.building} ${parts.building}` : null,
    parts.floor ? `${words.floor} ${parts.floor}` : null,
    parts.apartment ? `${words.apartment} ${parts.apartment}` : null,
  ].filter((p): p is string => p != null)
  const street = parts.address?.trim() ?? ''
  if (details.length === 0) return street
  return street ? `${street} · ${details.join(listSeparator(locale))}` : details.join(listSeparator(locale))
}

/**
 * An address as a row shows it: its street over the building, floor and apartment, and over nothing when
 * it has none of them (the street is never said on both lines, "Abu Dahshan St / Abu Dahshan St").
 */
export function addressRow(parts: AddressParts, words: AddressWords, locale: string): { title: string; line: string } {
  return { title: parts.address?.trim() ?? '', line: formatAddressLine({ ...parts, address: '' }, words, locale) }
}

/** The same place: the same saved address, or the same pin and street */
export function sameAddress(a: SameAddressParts, b: SameAddressParts) {
  return a.id != null
    ? a.id === b.id
    : a.latitude === b.latitude && a.longitude === b.longitude && a.address === b.address
}

type SameAddressParts = { id?: number; latitude: number; longitude: number; address: string }
