import { draftKey } from '@/features/inventory/public'
import { type MenuGroup } from './menu-options'
import { ONE, type IngredientSpec, type Varying } from './recipe-cards'

/**
 * The recipe cards read choice by choice, which is how the editor shows
 * them: an ingredient one group decides ("the ice cream, by flavour") is a
 * line under each of the group's choices that takes it. A line is one cell
 * of the card, so editing a line edits the card and the cards still compile
 * to what the till deducts (recipe-cards-compile.ts).
 */

/** One ingredient line under a choice */
export type ChoiceLine = { specKey: number; item: string | null; amount: string }

/** The groups a card hangs on: what picks its item and what changes its amount */
export const keyGroupIds = (spec: IngredientSpec): string[] => [
  ...new Set([...spec.item.groupIds, ...spec.amount.groupIds]),
]

/** Whether one group alone decides the card */
const decidedBy = (spec: IngredientSpec, group: MenuGroup): boolean => {
  const ids = keyGroupIds(spec)
  return ids.length === 1 && ids[0] === group.id
}

const at = <T>(varying: Varying<T>, optionId: string): T | undefined =>
  varying.groupIds.length === 0 ? varying.cells[ONE] : varying.cells[optionId]

/** Whether an amount is one a sale would deduct */
const deducts = (amount: string | undefined): boolean => parseFloat(amount ?? '') > 0

/** What a card says under one choice of the group that decides it */
const lineAt = (spec: IngredientSpec, optionId: string): ChoiceLine => ({
  specKey: spec.key,
  item: at(spec.item, optionId) ?? null,
  amount: at(spec.amount, optionId) ?? '',
})

/**
 * The card with its item and its amount both written out per choice of the
 * group, so one choice's line can change without touching the others. A
 * choice the card takes nothing for holds no item and no amount.
 */
function spread(spec: IngredientSpec, group: MenuGroup): IngredientSpec {
  // Already written out: its cells are the lines, half-typed ones included
  const written = (varying: Varying<unknown>) => varying.groupIds.length === 1 && varying.groupIds[0] === group.id
  if (written(spec.item) && written(spec.amount)) return spec

  const item: Record<string, string | null> = {}
  const amount: Record<string, string> = {}
  for (const option of group.options) {
    const line = lineAt(spec, option.id)
    const taken = deducts(line.amount)
    item[option.id] = taken ? line.item : null
    amount[option.id] = taken ? line.amount : ''
  }
  return {
    key: spec.key,
    item: { groupIds: [group.id], cells: item },
    amount: { groupIds: [group.id], cells: amount },
  }
}

/** A choice's line changed: its item, its amount, or both */
export function setLine(
  spec: IngredientSpec,
  group: MenuGroup,
  optionId: string,
  patch: { item?: string | null; amount?: string }
): IngredientSpec {
  const next = spread(spec, group)
  const item = 'item' in patch ? (patch.item ?? null) : (next.item.cells[optionId] ?? null)
  const amount = patch.amount ?? next.amount.cells[optionId] ?? ''
  return {
    ...next,
    item: { ...next.item, cells: { ...next.item.cells, [optionId]: item } },
    amount: { ...next.amount, cells: { ...next.amount.cells, [optionId]: amount } },
  }
}

/** A choice's line removed; null when the card then takes nothing for any choice */
export function clearLine(
  spec: IngredientSpec,
  group: MenuGroup,
  optionId: string,
  open: ReadonlySet<string>
): IngredientSpec | null {
  const next = setLine(spec, group, optionId, { item: null, amount: '' })
  const left = group.options.some(
    (o) => o.id !== optionId && (deducts(next.amount.cells[o.id]) || open.has(lineKey(spec.key, o.id)))
  )
  return left ? next : null
}

/** How the editor names a line it keeps open while it is being typed */
export const lineKey = (specKey: number, optionId: string) => `${specKey}:${optionId}`

/** A card of the group with nothing in it yet */
const emptyFor = (group: MenuGroup): IngredientSpec => ({
  key: draftKey(),
  item: { groupIds: [group.id], cells: Object.fromEntries(group.options.map((o) => [o.id, null])) },
  amount: { groupIds: [group.id], cells: Object.fromEntries(group.options.map((o) => [o.id, ''])) },
})

/**
 * A new line under a choice. For a group the customer picks one of, it goes
 * on the first card of the group that takes nothing for this choice yet:
 * the first line of every flavour is then one ingredient (the ice cream),
 * whose standard choice is what a sale takes when the choice was left
 * alone. An add-on always starts a card of its own, as a sale can carry
 * several add-ons and each must be deducted.
 */
export function addLine(
  ingredients: IngredientSpec[],
  group: MenuGroup,
  optionId: string,
  open: ReadonlySet<string>
): { ingredients: IngredientSpec[]; specKey: number } {
  if (!group.allowMultiple) {
    const free = ingredients.find(
      (spec) =>
        decidedBy(spec, group) && !deducts(lineAt(spec, optionId).amount) && !open.has(lineKey(spec.key, optionId))
    )
    if (free) {
      const next = setLine(free, group, optionId, { item: null, amount: '' })
      return { ingredients: ingredients.map((s) => (s === free ? next : s)), specKey: free.key }
    }
  }
  const fresh = emptyFor(group)
  return { ingredients: [...ingredients, fresh], specKey: fresh.key }
}

/** The lines the editor shows under a choice: what a sale would deduct, and what is being typed */
export function linesFor(
  ingredients: IngredientSpec[],
  group: MenuGroup,
  optionId: string,
  open: ReadonlySet<string>
): ChoiceLine[] {
  return ingredients
    .filter((spec) => decidedBy(spec, group))
    .map((spec) => lineAt(spec, optionId))
    .filter((line) => deducts(line.amount) || open.has(lineKey(line.specKey, optionId)))
}
