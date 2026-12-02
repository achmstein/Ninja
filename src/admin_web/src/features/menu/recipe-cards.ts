import { draftKey, optionSetKey, type SlotDraft } from '@/features/inventory/public'
import { type MenuGroup, type MenuOption, type MenuOptions } from './menu-options'
import { representative } from './recipe-cards-compile'

/** One value, or one per combination of `groupIds`' options */
export type Varying<T> = {
  /** The groups it is split by, in menu order; empty = a single value */
  groupIds: string[]
  /** optionSetKey of one option per group -> the value; the key is ONE when not split */
  cells: Record<string, T>
}

export type IngredientSpec = {
  key: number
  /** Which stock item; null in a cell the shelf has nothing for */
  item: Varying<string | null>
  /** How much, in the item's base unit; '' or '0' is nothing for that choice */
  amount: Varying<string>
}

export type BuilderState = {
  ingredients: IngredientSpec[]
  /** Slots the cards could not express, kept verbatim */
  custom: SlotDraft[]
}

/** What a card picks an item from: the shelf, or an ingredient about to be created */
export type ShelfItem = { value: string; names: string[] }

/** The cell key of an unsplit value, which is optionSetKey([]) */
export const ONE = ''

export const single = <T>(value: T): Varying<T> => ({
  groupIds: [],
  cells: { [ONE]: value },
})

export const newIngredient = (): IngredientSpec => ({
  key: draftKey(),
  item: single<string | null>(null),
  amount: single(''),
})

/** The option ids behind a cell key */
const cellIds = (key: string): string[] => (key === ONE ? [] : key.split('+'))

const inMenuOrder = (groupIds: string[], menu: MenuOptions): string[] => {
  const wanted = new Set(groupIds)
  return menu.groups.filter((g) => wanted.has(g.id)).map((g) => g.id)
}

/**
 * Split by one more group: every cell fans out over the group's options,
 * each new cell starting from the value it came from, so a split changes
 * nothing until a cell is edited.
 */
export function split<T>(varying: Varying<T>, group: MenuGroup, menu: MenuOptions): Varying<T> {
  if (varying.groupIds.includes(group.id)) return varying
  const cells: Record<string, T> = {}
  for (const [key, value] of Object.entries(varying.cells)) {
    for (const option of group.options) {
      cells[optionSetKey([...cellIds(key), option.id])] = value
    }
  }
  return {
    groupIds: inMenuOrder([...varying.groupIds, group.id], menu),
    cells,
  }
}

/**
 * Undo a split: the cells where the group sits at its standard choice
 * survive and the rest are dropped, so merging is the plain inverse of
 * splitting an untouched value.
 */
export function merge<T>(varying: Varying<T>, groupId: string, menu: MenuOptions): Varying<T> {
  const group = menu.groups.find((g) => g.id === groupId)
  if (!group || !varying.groupIds.includes(groupId)) return varying
  const keep = representative(group).id
  const cells: Record<string, T> = {}
  for (const [key, value] of Object.entries(varying.cells)) {
    const ids = cellIds(key)
    if (!ids.includes(keep)) continue
    cells[optionSetKey(ids.filter((id) => id !== keep))] = value
  }
  return { groupIds: varying.groupIds.filter((id) => id !== groupId), cells }
}

/**
 * Split onto exactly these groups: what went is merged out, what came is
 * split in. The picker hands the whole set, so this is what a tick or an
 * untick means.
 */
export function resplit<T>(varying: Varying<T>, groupIds: readonly string[], menu: MenuOptions): Varying<T> {
  const wanted = new Set(groupIds)
  let next = varying
  for (const id of varying.groupIds) {
    if (!wanted.has(id)) next = merge(next, id, menu)
  }
  for (const id of groupIds) {
    const group = menu.groups.find((g) => g.id === id)
    if (group) next = split(next, group, menu)
  }
  return next
}

/** Arabic and Latin names folded to one spelling for matching */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[آأإ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Every combination of one option per group, in menu order */
export function combos(groups: MenuGroup[]): MenuOption[][] {
  return groups.reduce<MenuOption[][]>(
    (acc, group) => acc.flatMap((combo) => group.options.map((o) => [...combo, o])),
    [[]]
  )
}

/**
 * Whether a bag could be the one for a combination: a bag whose name names
 * no choice of a group fits every cell of it ("\u0628\u0646 \u062a\u0631\u0643\u064a" fits both roasts),
 * and one that names a choice fits only that choice's cells.
 */
function fits(item: ShelfItem, combo: MenuOption[], groups: MenuGroup[]): boolean {
  const names = item.names.map(fold)
  return groups.every((group, index) => {
    const claimed = group.options.find((o) => o.names.some((n) => names.some((m) => m.includes(fold(n)))))
    return !claimed || claimed.id === combo[index].id
  })
}

/**
 * Split an item onto these groups, filling each cell from the bag's name.
 * A plain resplit copies one bag into every cell, which reads as six
 * shelves all holding the same bag; here a cell whose bag cannot belong to
 * it is guessed again, and one whose bag could belong is left alone \u2014 so a
 * bag the admin picked, and a bag that serves every choice, both survive.
 */
export function resplitItem(
  varying: Varying<string | null>,
  groupIds: readonly string[],
  menu: MenuOptions,
  ingredients: ShelfItem[]
): Varying<string | null> {
  const next = resplit(varying, groupIds, menu)
  const groups = next.groupIds
    .map((id) => menu.groups.find((g) => g.id === id))
    .filter((g): g is MenuGroup => Boolean(g))
  if (groups.length === 0) return next

  const cells = { ...next.cells }
  for (const combo of combos(groups)) {
    const key = optionSetKey(combo.map((o) => o.id))
    const held = cells[key]
    const bag = held ? ingredients.find((i) => i.value === held) : undefined
    if (bag && !fits(bag, combo, groups)) {
      cells[key] = guessCell(bag, combo, groups, ingredients)
    }
  }
  return { ...next, cells }
}

/**
 * The bag for a combination, from the base bag's name: for each group, the
 * option whose name is in the base name is swapped for the wanted one
 * ("بن تركي وسط سادة" → "بن تركي فاتح محوج"); when that exact name is not
 * on the shelf, an item carrying every wanted word and the base's first
 * word will do.
 */
export function guessCell(
  base: ShelfItem,
  combo: MenuOption[],
  groups: MenuGroup[],
  ingredients: ShelfItem[]
): string | null {
  const byName = new Map<string, string>()
  for (const i of ingredients) for (const n of i.names) byName.set(fold(n), i.value)

  // Everything is compared folded: the shelf writes "ساده" where the menu writes "سادة"
  for (const baseName of base.names.map(fold)) {
    let candidates = [baseName]
    for (const [index, group] of groups.entries()) {
      const wanted = combo[index]
      const present = group.options.find((o) => o.names.some((n) => fold(n) !== '' && baseName.includes(fold(n))))
      if (!present || present.id === wanted.id) continue
      candidates = candidates.flatMap((c) =>
        present.names
          .map(fold)
          .filter((f) => f !== '' && c.includes(f))
          .flatMap((f) => wanted.names.map((w) => c.replace(f, fold(w))))
      )
    }
    for (const c of candidates) {
      const hit = byName.get(c)
      if (hit) return hit
    }
  }

  const first = fold(base.names[0] ?? '').split(' ')[0]
  const wanted = combo.map((o) => o.names.map(fold))
  const fallback = ingredients.find((i) =>
    i.names.some((n) => {
      const f = fold(n)
      return (!first || f.includes(first)) && wanted.every((names) => names.some((w) => w && f.includes(w)))
    })
  )
  return fallback?.value ?? null
}
