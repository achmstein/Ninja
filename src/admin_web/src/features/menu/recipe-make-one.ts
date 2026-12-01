import { optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOption, type MenuOptions } from './menu-options'
import { combos, ONE, split, type IngredientSpec, type Varying } from './recipe-cards'

/**
 * The recipe written by making one: the owner picks the item the way a
 * customer orders it and writes what goes into that one. Each line says
 * which of the picked choices it is for; none means every sale. A line is
 * a cell of an ingredient card, so the cards still compile to what the
 * till deducts (recipe-cards-compile.ts), and Ninja keeps the rules.
 */

/** One ingredient of the item as it is picked now */
export type MadeLine = {
  key: string
  spec: IngredientSpec
  /** The picked choices the line is for, in menu order; empty for every sale */
  combo: MenuOption[]
  item: string | null
  amount: string
  /** Another choice of the same group takes it and this one does not yet: an offer, not a line */
  offered: boolean
}

/** The option a group counts as picked when the editor opens: what the till sends untouched */
export function standardChoice(menu: MenuOptions): string[] {
  return menu.groups.flatMap((group) => {
    if (group.allowMultiple) return []
    const standard = group.options.find((o) => o.isDefault) ?? (group.isRequired ? group.options[0] : undefined)
    return standard ? [standard.id] : []
  })
}

/** The groups a card hangs on, in menu order */
function keyGroups(spec: IngredientSpec, menu: MenuOptions): MenuGroup[] {
  const ids = new Set([...spec.item.groupIds, ...spec.amount.groupIds])
  return menu.groups.filter((g) => ids.has(g.id))
}

const groupOf = (option: MenuOption, menu: MenuOptions) => menu.groups[option.groupIndex]

const lineKey = (spec: IngredientSpec, combo: MenuOption[]) => `${spec.key}:${optionSetKey(combo.map((o) => o.id))}`

/** A split's cell for a combination: only the groups it is split by count */
function cellKey(varying: Varying<unknown>, combo: MenuOption[], menu: MenuOptions): string {
  const ids = varying.groupIds.map((id) => combo.find((o) => groupOf(o, menu).id === id)?.id)
  return ids.some((id) => id === undefined) ? '?' : optionSetKey(ids as string[])
}

const read = (spec: IngredientSpec, combo: MenuOption[], menu: MenuOptions) => ({
  item: spec.item.cells[cellKey(spec.item, combo, menu)] ?? null,
  amount: spec.amount.cells[cellKey(spec.amount, combo, menu)] ?? '',
})

const deducts = (line: { item: string | null; amount: string }) => !!line.item && parseFloat(line.amount) > 0

/** Every combination of the picked options over these groups; none when a group has nothing picked */
function pickedCombos(groups: MenuGroup[], chosen: ReadonlySet<string>): MenuOption[][] {
  return combos(groups.map((g) => ({ ...g, options: g.options.filter((o) => chosen.has(o.id)) })))
}

/** What the card takes somewhere, for offering it where it takes nothing */
function anywhere(spec: IngredientSpec, groups: MenuGroup[], menu: MenuOptions) {
  for (const combo of combos(groups)) {
    const line = read(spec, combo, menu)
    if (deducts(line)) return line
  }
  return null
}

/**
 * What goes into the item as picked: the lines a sale would deduct, the
 * ones being typed, and offers. An offer is an ingredient the picked choice
 * lacks while a sibling choice has it (the ice cream, on a flavour not
 * written yet); add-ons are never offered, as each is its own thing.
 */
export function madeLines(
  ingredients: IngredientSpec[],
  menu: MenuOptions,
  chosen: ReadonlySet<string>,
  open: ReadonlySet<string>
): MadeLine[] {
  const lines: MadeLine[] = []
  for (const spec of ingredients) {
    const groups = keyGroups(spec, menu)
    for (const combo of pickedCombos(groups, chosen)) {
      const key = lineKey(spec, combo)
      const line = read(spec, combo, menu)
      if (deducts(line) || open.has(key)) {
        lines.push({ key, spec, combo, ...line, offered: false })
        continue
      }
      if (groups.length === 0 || groups.some((g) => g.allowMultiple)) continue
      const elsewhere = anywhere(spec, groups, menu)
      if (elsewhere) lines.push({ key, spec, combo, ...elsewhere, offered: true })
    }
  }
  // Every sale first, then by how many choices decide the line
  return lines.sort((a, b) => a.combo.length - b.combo.length)
}

/** The card with its item and its amount both written out over every group it hangs on */
function whole(spec: IngredientSpec, menu: MenuOptions): IngredientSpec {
  const groups = keyGroups(spec, menu)
  return {
    key: spec.key,
    item: groups.reduce((v, g) => split(v, g, menu), spec.item),
    amount: groups.reduce((v, g) => split(v, g, menu), spec.amount),
  }
}

const withCell = <T>(varying: Varying<T>, key: string, value: T): Varying<T> => ({
  ...varying,
  cells: { ...varying.cells, [key]: value },
})

/**
 * The card a line writes to. One group deciding it: written out per choice,
 * so a change touches this choice alone. Several groups: left as it is, the
 * item under the groups that pick it and the amount under those that change
 * it, so the bag chosen for a roast holds for every size.
 */
const writable = (spec: IngredientSpec, menu: MenuOptions) =>
  keyGroups(spec, menu).length === 1 ? whole(spec, menu) : spec

/** The line's item changed */
export function setItem(line: MadeLine, item: string | null, menu: MenuOptions): IngredientSpec {
  const spec = writable(line.spec, menu)
  return { ...spec, item: withCell(spec.item, cellKey(spec.item, line.combo, menu), item) }
}

/** The line's amount changed */
export function setAmount(line: MadeLine, amount: string, menu: MenuOptions): IngredientSpec {
  const spec = writable(line.spec, menu)
  return { ...spec, amount: withCell(spec.amount, cellKey(spec.amount, line.combo, menu), amount) }
}

/** An offer taken: the ingredient goes into this choice too, as the sibling has it, to be corrected */
export function takeOffer(line: MadeLine, menu: MenuOptions): IngredientSpec {
  const spec = whole(line.spec, menu)
  const key = optionSetKey(line.combo.map((o) => o.id))
  return { ...spec, item: withCell(spec.item, key, line.item), amount: withCell(spec.amount, key, line.amount) }
}

/** The line removed from this choice; null when the ingredient is then in nothing at all */
export function removeLine(line: MadeLine, menu: MenuOptions): IngredientSpec | null {
  if (line.combo.length === 0) return null
  const spec = whole(line.spec, menu)
  const key = optionSetKey(line.combo.map((o) => o.id))
  const next = { ...spec, item: withCell(spec.item, key, null), amount: withCell(spec.amount, key, '') }
  return anywhere(next, keyGroups(next, menu), menu) ? next : null
}

/** A split with one group dropped, keeping what it said at the picked option */
function without<T>(varying: Varying<T>, group: MenuGroup, kept: MenuOption): Varying<T> {
  const cells: Record<string, T> = {}
  for (const [key, value] of Object.entries(varying.cells)) {
    const ids = key === ONE ? [] : key.split('+')
    if (!ids.includes(kept.id)) continue
    cells[optionSetKey(ids.filter((id) => id !== kept.id))] = value
  }
  return { groupIds: varying.groupIds.filter((id) => id !== group.id), cells }
}

/** A split with one more group: what it said stays at the picked option, the others take nothing */
function withGroup<T>(
  varying: Varying<T>,
  group: MenuGroup,
  only: MenuOption,
  nothing: T,
  menu: MenuOptions
): Varying<T> {
  const cells: Record<string, T> = {}
  for (const [key, value] of Object.entries(varying.cells)) {
    const ids = key === ONE ? [] : key.split('+')
    for (const option of group.options) {
      cells[optionSetKey([...ids, option.id])] = option.id === only.id ? value : nothing
    }
  }
  const wanted = new Set([...varying.groupIds, group.id])
  return { groupIds: menu.groups.filter((g) => wanted.has(g.id)).map((g) => g.id), cells }
}

/**
 * The line said to be for other choices than it was: ticking a choice
 * makes the ingredient that choice's alone (its siblings take nothing
 * until written), unticking one makes it everybody's. `next` holds at
 * most one option per group.
 */
export function rescope(line: MadeLine, next: MenuOption[], menu: MenuOptions): { spec: IngredientSpec; key: string } {
  let spec = whole(line.spec, menu)
  const nextOf = (group: MenuGroup) => next.find((o) => groupOf(o, menu).id === group.id)

  for (const was of line.combo) {
    const group = groupOf(was, menu)
    const now = nextOf(group)
    spec = { ...spec, item: without(spec.item, group, was), amount: without(spec.amount, group, was) }
    // Another option of the same group: what the line said moves to it
    if (now) {
      spec = {
        ...spec,
        item: withGroup(spec.item, group, now, null, menu),
        amount: withGroup(spec.amount, group, now, '', menu),
      }
    }
  }
  for (const now of next) {
    const group = groupOf(now, menu)
    if (line.combo.some((o) => groupOf(o, menu).id === group.id)) continue
    spec = {
      ...spec,
      item: withGroup(spec.item, group, now, null, menu),
      amount: withGroup(spec.amount, group, now, '', menu),
    }
  }

  const combo = [...next].sort((a, b) => a.groupIndex - b.groupIndex || a.index - b.index)
  return { spec, key: lineKey(spec, combo) }
}

/** The key the editor knows a new every-sale line by */
export const newLineKey = (spec: IngredientSpec) => lineKey(spec, [])
