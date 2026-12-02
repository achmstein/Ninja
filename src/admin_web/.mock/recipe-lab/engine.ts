// The lab's recipe written out as the app's engine keeps one: lines in slots, a default and the
// overrides the choices trigger. It is what lets the lab show the admin's own recipe summary beside
// the interview, and what the interview would save if it were built into the app.
import { type RecipeView } from '@ninja/api/inventory'
import { type MenuGroup, type MenuOptions } from '@/features/menu/menu-options'
import { keyIds, resolve, type Group, type Item, type Line, type Option, type Recipe } from './model'

type EngineLine = { slot: number; stockItemId: number; quantity: number; optionIds: number[]; isNone: boolean }

/** The stock units as the app codes them */
const UNIT: Record<string, string> = { جم: 'g', مل: 'ml', قطعة: 'pcs' }

export function menuOf(item: Item): MenuOptions {
  const byId: MenuOptions['byId'] = new Map()
  const groups: MenuGroup[] = item.groups.map((g, groupIndex) => ({
    id: g.id,
    label: g.name,
    allowMultiple: !!g.multi,
    isRequired: !g.multi,
    options: g.options.map((o, index) => {
      const option = { id: o.id, label: o.name, names: [o.name], groupIndex, index, isDefault: !!o.standard }
      byId.set(o.id, option)
      return option
    }),
  }))
  return { groups, byId }
}

export const stockOf = (item: Item) =>
  new Map(item.stock.map((s) => [s.id, { label: s.name, unit: UNIT[s.unit] ?? s.unit }]))

/** Every way to pick over these groups: one option of a pick-one group, none or one of an add-on group */
function ways(groups: Group[]): Option[][] {
  return groups.reduce<Option[][]>(
    (acc, group) =>
      acc.flatMap((combo) => [
        ...(group.multi ? [combo] : []),
        ...group.options.map((o) => [...combo, o]),
      ]),
    [[]]
  )
}

export function toRecipeView(item: Item, recipe: Recipe): RecipeView {
  const groupOf = new Map<string, Group>()
  for (const g of item.groups) for (const o of g.options) groupOf.set(o.id, g)

  const lines: EngineLine[] = []
  const all: Array<{ line: Line; origin: string }> = [
    ...recipe.base.map((line) => ({ line, origin: 'base' })),
    ...Object.entries(recipe.sheets).flatMap(([key, sheet]) => sheet.adds.map((line) => ({ line, origin: key }))),
  ]

  all.forEach(({ line, origin }, index) => {
    if (!line.item || !line.amount) return
    const slot = index + 1
    const own = origin === 'base' ? [] : keyIds(origin)

    // The groups whose sheets say something about this line, or multiply it
    const touching = new Set<Group>()
    for (const [key, sheet] of Object.entries(recipe.sheets)) {
      if (key === origin) continue
      const change = sheet.changes[line.id]
      if (change || (sheet.scale && sheet.scale !== 1)) {
        for (const id of keyIds(key)) {
          const group = groupOf.get(id)
          if (group && !own.includes(id)) touching.add(group)
        }
      }
    }
    const groups = item.groups.filter((g) => touching.has(g))

    if (origin === 'base') {
      lines.push({ slot, stockItemId: Number(line.item), quantity: line.amount, optionIds: [], isNone: false })
    }
    for (const way of ways(groups)) {
      const picked = [...own, ...way.filter((o) => !o.standard).map((o) => o.id)]
      if (picked.length === 0) continue
      // A line of a sheet with nothing else picked is the sheet's own line; anything else is an override
      const found = resolve(recipe, picked).find((r) => r.line.id === line.id)
      if (!found || found.itemConflict || !found.item) continue
      const optionIds = picked.map(Number).sort((a, b) => a - b)
      if (lines.some((l) => l.slot === slot && l.optionIds.join() === optionIds.join())) continue
      lines.push({
        slot,
        stockItemId: Number(found.item),
        quantity: found.amount,
        optionIds,
        isNone: !(found.amount > 0),
      })
    }
  })

  return { lines } as unknown as RecipeView
}
