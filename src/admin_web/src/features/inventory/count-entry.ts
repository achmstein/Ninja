// What is typed on a count line, turned into what the count posts. An item
// bought by the pack is counted the way its shelf is looked at, in packs
// (two bottles and a half), and its purchase price is a pack's; an item
// with no pack is counted and priced by its own unit. The ledger keeps
// base units, so both are converted here.

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places

/** Whether the item is counted in packs */
export const countsInPacks = (packSize: number) => packSize > 0

/**
 * The base-unit quantity a count line posts; null when nothing usable was
 * typed. Packs are shown to two decimals, so the figure shown as expected
 * stands for what the ledger holds exactly: typing it back confirms the
 * shelf, it does not shave off the rounding.
 */
export function countedQuantity(raw: string | undefined, packSize: number, onHand?: number): number | null {
  const typed = parseFloat(raw ?? '')
  if (!(typed >= 0)) return null
  if (!countsInPacks(packSize)) return typed
  if (onHand !== undefined && typed === asCounted(onHand, packSize)) return onHand
  // The ledger keeps three decimals
  return round(typed * packSize, 3)
}

/** A base-unit quantity as the count shows it: in packs for an item bought by the pack */
export const asCounted = (quantity: number, packSize: number): number =>
  countsInPacks(packSize) ? round(quantity / packSize, 2) : quantity

/**
 * What a base unit cost, from the price typed beside a count: a pack's
 * price where the item has a pack, one unit's otherwise. Null when nothing
 * was typed, or the item already has a cost (a count does not reprice it).
 */
export function openingUnitCost(raw: string | undefined, packSize: number, avgUnitCost: number): number | null {
  const price = parseFloat(raw ?? '')
  if (!(price > 0) || avgUnitCost !== 0) return null
  return countsInPacks(packSize) ? price / packSize : price
}
