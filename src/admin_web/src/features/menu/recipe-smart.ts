import { optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOption, type MenuOptions } from './menu-options'
import {
  combos,
  fold,
  guessCell,
  merge,
  split,
  type IngredientSpec,
  type ShelfItem,
  type Varying,
} from './recipe-cards'
import { representative } from './recipe-cards-compile'

/**
 * What the editor works out so the owner does not have to: which bag goes
 * with which choices, from the names on the shelf, and that a size is the
 * same recipe multiplied. Both are ways of writing the cards
 * (recipe-cards.ts); nothing here is kept beside them.
 */

// ---------------------------------------------------------------------------
// The bag that matches the customer's choice

export type SiblingMatch = {
  /** The pick-one groups the item's name names a choice of */
  groups: MenuGroup[]
  /** The item for every combination of them; null where the shelf has none */
  item: Varying<string | null>
  /** How many combinations found their item */
  found: number
  total: number
}

/**
 * The siblings of a picked item: when its name carries a choice of a
 * pick-one group ("بن تركي وسط ساده": a roast and a spice) and the shelf
 * holds the same thing under the other choices' names, each combination
 * gets its own. Null when the name names no choice, or the shelf has
 * nothing else under it: then the item is just the item.
 */
export function matchSiblings(picked: ShelfItem, menu: MenuOptions, shelf: ShelfItem[]): SiblingMatch | null {
  const names = picked.names.map(fold)
  const groups = menu.groups.filter(
    (g) =>
      !g.allowMultiple &&
      g.options.some((o) => o.names.some((n) => fold(n) !== '' && names.some((m) => m.includes(fold(n)))))
  )
  if (groups.length === 0) return null

  const cells: Record<string, string | null> = {}
  let found = 0
  const all = combos(groups)
  for (const combo of all) {
    const value = guessCell(picked, combo, groups, shelf)
    cells[optionSetKey(combo.map((o) => o.id))] = value
    if (value) found++
  }
  if (new Set(Object.values(cells).filter(Boolean)).size < 2) return null
  return { groups, item: { groupIds: groups.map((g) => g.id), cells }, found, total: all.length }
}

/** What several items' names have in common, as the name of the family ("بن تركي") */
export function familyName(names: string[]): string {
  if (names.length === 0) return ''
  const words = names.map((n) => n.trim().split(/\s+/))
  const common: string[] = []
  for (let i = 0; i < words[0].length; i++) {
    if (words.every((w) => w[i] === words[0][i])) common.push(words[0][i])
    else break
  }
  return common.join(' ') || names[0]
}

// ---------------------------------------------------------------------------
// A size that is the same recipe multiplied

/** The multiples an owner means when they say "double": anything else is its own amount */
export const MULTIPLES = [1.5, 2, 3]

const amountOf = (value: string | undefined) => parseFloat(value ?? '')
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6
const tidy = (n: number) => String(Math.round(n * 1000) / 1000)

/** The cell beside this one where the group stands at its standard option */
const atStandard = (key: string, option: MenuOption, standard: MenuOption) =>
  optionSetKey(key.split('+').map((id) => (id === option.id ? standard.id : id)))

/**
 * What an option makes of an ingredient's amounts against its group's
 * standard option: one figure when every amount is that many times the
 * standard's, 1 when the amounts do not follow the group at all, null when
 * they differ in any other way.
 */
function ratioOf(spec: IngredientSpec, group: MenuGroup, option: MenuOption): number | null {
  if (!spec.amount.groupIds.includes(group.id)) return 1
  const standard = representative(group)
  let ratio: number | null = null
  for (const [key, value] of Object.entries(spec.amount.cells)) {
    if (!key.split('+').includes(option.id)) continue
    const base = amountOf(spec.amount.cells[atStandard(key, option, standard)])
    const here = amountOf(value)
    if (!(base > 0)) {
      if (here > 0) return null
      continue
    }
    const r = (here > 0 ? here : 0) / base
    if (ratio !== null && !close(ratio, r)) return null
    ratio = r
  }
  return ratio ?? 1
}

const isAddOn = (spec: IngredientSpec, menu: MenuOptions) =>
  [...spec.item.groupIds, ...spec.amount.groupIds].some((id) => menu.groups.find((g) => g.id === id)?.allowMultiple)

const hasAmount = (spec: IngredientSpec) => Object.values(spec.amount.cells).some((v) => amountOf(v) > 0)

/**
 * The options that multiply the recipe: every ingredient whose amounts
 * follow the option's group is the same multiple of the standard's there
 * (ingredients that do not follow it, a cup, are left out of the count).
 * Option id to multiple.
 */
export function multiplied(specs: IngredientSpec[], menu: MenuOptions): Map<string, number> {
  const found = new Map<string, number>()
  const counted = specs.filter((s) => !isAddOn(s, menu) && hasAmount(s))
  for (const group of menu.groups) {
    if (group.allowMultiple) continue
    const standard = representative(group)
    for (const option of group.options) {
      if (option === standard) continue
      const ratios = counted.map((s) => ratioOf(s, group, option))
      if (ratios.some((r) => r === null)) continue
      const others = [...new Set(ratios.filter((r): r is number => r !== null && !close(r, 1)).map((r) => tidy(r)))]
      if (others.length === 1 && MULTIPLES.some((m) => close(m, Number(others[0]))))
        found.set(option.id, Number(others[0]))
    }
  }
  return found
}

/**
 * The ingredient with the multiplying groups taken out of its amounts, as
 * the editor shows it: "7 g", not "7 g single, 14 g double". `groupIds`
 * are the groups taken out, to put back on writing.
 */
export function unmultiply(
  spec: IngredientSpec,
  menu: MenuOptions,
  multiples: ReadonlyMap<string, number>
): { spec: IngredientSpec; groupIds: string[] } {
  if (isAddOn(spec, menu)) return { spec, groupIds: [] }
  let amount = spec.amount
  const groupIds: string[] = []
  for (const group of menu.groups) {
    if (group.allowMultiple || !amount.groupIds.includes(group.id)) continue
    const standard = representative(group)
    const others = group.options.filter((o) => o !== standard)
    // Every option of the group must be the standard times its multiple (1 for an option that multiplies nothing)
    const follows =
      others.some((o) => multiples.has(o.id)) &&
      others.every((o) => {
        const ratio = ratioOf({ ...spec, amount }, group, o)
        return ratio !== null && close(ratio, multiples.get(o.id) ?? 1)
      })
    if (!follows) continue
    amount = merge(amount, group.id, menu)
    groupIds.push(group.id)
  }
  return { spec: groupIds.length > 0 ? { ...spec, amount } : spec, groupIds }
}

/** The ingredient written back with its amounts multiplied over these groups */
export function multiply(
  spec: IngredientSpec,
  groupIds: readonly string[],
  menu: MenuOptions,
  multiples: ReadonlyMap<string, number>
): IngredientSpec {
  let amount = spec.amount
  for (const id of groupIds) {
    const group = menu.groups.find((g) => g.id === id)
    if (!group || amount.groupIds.includes(id)) continue
    const standard = representative(group)
    const spread = split(amount, group, menu)
    const cells = { ...spread.cells }
    for (const key of Object.keys(cells)) {
      const option = group.options.find((o) => o !== standard && key.split('+').includes(o.id))
      if (!option) continue
      const base = amountOf(spread.cells[atStandard(key, option, standard)])
      if (base > 0) cells[key] = tidy(base * (multiples.get(option.id) ?? 1))
    }
    amount = { ...spread, cells }
  }
  return { ...spec, amount }
}

/** The groups that multiply anything: what a new ingredient follows unless told not to */
export const multiplyingGroups = (menu: MenuOptions, multiples: ReadonlyMap<string, number>): string[] =>
  menu.groups.filter((g) => !g.allowMultiple && g.options.some((o) => multiples.has(o.id))).map((g) => g.id)

/**
 * An option made to multiply the recipe (or, at 1, to stop): every
 * ingredient that follows its group, and every one that follows no group
 * of its own there, takes the new multiple. An ingredient whose amounts
 * differ by that group in their own way is left as it was written.
 */
export function setMultiple(
  specs: IngredientSpec[],
  menu: MenuOptions,
  option: MenuOption,
  multiple: number
): IngredientSpec[] {
  const group = menu.groups[option.groupIndex]
  const before = multiplied(specs, menu)
  const after = new Map(before)
  if (close(multiple, 1)) after.delete(option.id)
  else after.set(option.id, multiple)
  const first = before.size === 0 || !group.options.some((o) => before.has(o.id))

  return specs.map((spec) => {
    if (isAddOn(spec, menu) || !hasAmount(spec)) return spec
    const plain = unmultiply(spec, menu, before)
    const followed = plain.groupIds.includes(group.id)
    // The first multiple on a group takes in every ingredient that does not vary by it; later ones keep who was in
    const joins = followed || (first && !spec.amount.groupIds.includes(group.id))
    if (!joins) return spec
    const groupIds = [...new Set([...plain.groupIds, group.id])].filter(
      (id) => id !== group.id || group.options.some((o) => after.has(o.id))
    )
    return multiply(plain.spec, groupIds, menu, after)
  })
}

/** Whether a group looks like a size, by its name or its options': where a multiple is offered */
export function isSizeGroup(group: MenuGroup): boolean {
  const words = ['حجم', 'size', 'سنجل', 'دبل', 'صغير', 'كبير', 'single', 'double', 'small', 'large']
  const names = [group.label, ...group.options.flatMap((o) => [o.label, ...o.names])].map(fold)
  return !group.allowMultiple && names.some((n) => words.some((w) => n.includes(fold(w))))
}
