// The recipe lab's model: a card and its sheets. The card is the item as it is ordered when nothing
// is touched (the standard choices). Each choice that is not standard has a sheet laid over the card,
// holding only what that choice changes: another item on a line, another amount, a line dropped, a
// line of its own, or every amount multiplied (a double). Sheets stack: the item as sold is the card
// under every sheet of the choices picked. Two sheets that both say which item a line takes need one
// answer for the two together; amounts multiply through, so they never do.
//
// Not the app's model: a sample to try the idea in. It maps onto the engine's slots (a line is a
// slot's default, a sheet's change an override on its options, a pair's answer an override on both).

export type Stock = { id: string; name: string; unit: string }
export type Option = { id: string; name: string; standard?: boolean }
export type Group = { id: string; name: string; multi?: boolean; options: Option[] }

export type Line = { id: string; item: string | null; amount: number | null }
/** What a sheet says about a line that is not its own */
export type Change = { item?: string | null; amount?: number; removed?: boolean; keep?: boolean }
export type Sheet = { changes: Record<string, Change>; adds: Line[]; scale?: number }
export type Recipe = { base: Line[]; sheets: Record<string, Sheet> }

export type Item = { id: string; name: string; groups: Group[]; stock: Stock[]; recipe: Recipe }

export const emptySheet = (): Sheet => ({ changes: {}, adds: [] })

/** A sheet's name: the options it is for, in a fixed order */
export const sheetKey = (optionIds: readonly string[]) => [...optionIds].sort((a, b) => Number(a) - Number(b)).join('+')
export const keyIds = (key: string) => key.split('+')

const round = (n: number) => Math.round(n * 100) / 100

export type Resolved = {
  line: Line
  /** 'base', or the sheet the line belongs to */
  origin: string
  item: string | null
  amount: number
  /** The sheets that each name a different item for the line, with no answer for them together */
  itemConflict: string[] | null
  itemChanged: boolean
  /** How the amount came about: as on the card, changed by one sheet, multiplied, or worked out from several */
  amountNote: 'same' | 'changed' | 'scaled' | 'worked-out'
  removed: boolean
}

/** The item as sold with these non-standard options picked: the card under every sheet that applies */
export function resolve(recipe: Recipe, picked: readonly string[]): Resolved[] {
  const set = new Set(picked)
  const applies = Object.entries(recipe.sheets)
    .map(([key, sheet]) => ({ key, ids: keyIds(key), sheet }))
    .filter((s) => s.ids.every((id) => set.has(id)))

  const lines = [
    ...recipe.base.map((line) => ({ line, origin: 'base' })),
    ...applies.flatMap((s) => s.sheet.adds.map((line) => ({ line, origin: s.key }))),
  ]

  return lines.map(({ line, origin }) => {
    const over = applies.filter((s) => s.key !== origin)

    // Which item: the answer for the most choices together wins; equals that disagree need one
    let item = line.item
    let itemConflict: string[] | null = null
    const naming = over.filter((s) => s.sheet.changes[line.id]?.item !== undefined)
    if (naming.length > 0) {
      const most = Math.max(...naming.map((s) => s.ids.length))
      const top = naming.filter((s) => s.ids.length === most)
      const said = new Set(top.map((s) => s.sheet.changes[line.id].item))
      if (said.size === 1) item = top[0].sheet.changes[line.id].item ?? null
      else itemConflict = top.map((s) => s.key)
    }

    // How much: an answer for several choices together stands as written; single sheets multiply through
    const base = line.amount ?? 0
    const said = (s: (typeof over)[number]) => {
      const change = s.sheet.changes[line.id]
      if (!change) return undefined
      if (change.removed) return 0
      return change.amount
    }
    let amount = base
    let amountNote: Resolved['amountNote'] = 'same'
    const together = over.filter((s) => s.ids.length > 1 && said(s) !== undefined).sort((a, b) => b.ids.length - a.ids.length)
    if (together.length > 0) {
      amount = said(together[0])!
      amountNote = 'changed'
    } else {
      let ratio = 1
      let written = 0
      let scaled = false
      let absolute: number | null = null
      for (const s of over.filter((x) => x.ids.length === 1)) {
        const value = said(s)
        if (value !== undefined) {
          written++
          if (base > 0) ratio *= value / base
          else absolute = value
        } else if (s.sheet.scale && s.sheet.scale !== 1 && !s.sheet.changes[line.id]?.keep) {
          ratio *= s.sheet.scale
          scaled = true
        }
      }
      amount = absolute ?? round(base * ratio)
      amountNote = written > 1 || (written === 1 && scaled) ? 'worked-out' : written === 1 ? 'changed' : scaled ? 'scaled' : 'same'
    }

    const removed = over.some((s) => s.sheet.changes[line.id]?.removed) && amount === 0
    return {
      line,
      origin,
      item: itemConflict ? null : item,
      amount,
      itemConflict,
      itemChanged: !itemConflict && item !== line.item,
      amountNote,
      removed,
    }
  })
}

/** Arabic spellings folded so "سادة" finds "ساده" */
const fold = (text: string) =>
  text
    .replace(/[ً-ْـ]/g, '')
    .replace(/[آأإ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()

export type Question = {
  /** The two sheets that disagree, and the sheet their answer goes on */
  keys: [string, string]
  answerKey: string
  lineId: string
  /** The shelf item whose name carries both choices, when there is one */
  suggestion: string | null
}

/**
 * Every pair of choices that each put another item on the same line with no answer yet for the two
 * together (a light roast names one bag, spiced another: light and spiced is a third). Two options
 * of one pick-one group are never picked together, so they are never asked about.
 */
export function questions(item: Item): Question[] {
  const groupOf = new Map<string, Group>()
  const nameOf = new Map<string, string>()
  for (const g of item.groups)
    for (const o of g.options) {
      groupOf.set(o.id, g)
      nameOf.set(o.id, o.name)
    }

  const singles = Object.entries(item.recipe.sheets).filter(([key]) => keyIds(key).length === 1)
  const asked: Question[] = []
  for (let i = 0; i < singles.length; i++) {
    for (let j = i + 1; j < singles.length; j++) {
      const [a, sheetA] = singles[i]
      const [b, sheetB] = singles[j]
      const ga = groupOf.get(a)
      const gb = groupOf.get(b)
      if (!ga || !gb || (ga === gb && !ga.multi)) continue
      const answerKey = sheetKey([a, b])
      for (const [lineId, change] of Object.entries(sheetA.changes)) {
        const other = sheetB.changes[lineId]
        if (change.item === undefined || other?.item === undefined || change.item === other.item) continue
        if (item.recipe.sheets[answerKey]?.changes[lineId]?.item !== undefined) continue
        const wanted = [fold(nameOf.get(a) ?? ''), fold(nameOf.get(b) ?? '')]
        const match = item.stock.find((s) => wanted.every((w) => fold(s.name).includes(w)))
        asked.push({ keys: [a, b], answerKey, lineId, suggestion: match?.id ?? null })
      }
    }
  }
  return asked
}

/** A sheet with nothing on it is no sheet */
const blank = (sheet: Sheet) => Object.keys(sheet.changes).length === 0 && sheet.adds.length === 0 && !sheet.scale

function withSheet(recipe: Recipe, key: string, edit: (sheet: Sheet) => Sheet): Recipe {
  const next = edit(recipe.sheets[key] ?? emptySheet())
  const sheets = { ...recipe.sheets }
  if (blank(next)) delete sheets[key]
  else sheets[key] = next
  return { ...recipe, sheets }
}

/**
 * What a sheet says about a line, merged with what it said. A change that says what the line already
 * is says nothing and is taken off, so a sheet only ever holds what really differs.
 */
export function change(recipe: Recipe, key: string, line: Line, patch: Change | null): Recipe {
  return withSheet(recipe, key, (sheet) => {
    const changes = { ...sheet.changes }
    if (patch === null) {
      delete changes[line.id]
      return { ...sheet, changes }
    }
    const merged: Change = { ...changes[line.id], ...patch }
    if (merged.item !== undefined && merged.item === line.item) delete merged.item
    // A multiplied sheet's own figure for a line stands even where it equals the card's: it says "not multiplied"
    if (merged.amount !== undefined && merged.amount === line.amount && !sheet.scale) delete merged.amount
    if (!merged.removed) delete merged.removed
    if (!merged.keep) delete merged.keep
    if (Object.keys(merged).length === 0) delete changes[line.id]
    else changes[line.id] = merged
    return { ...sheet, changes }
  })
}

export const setScale = (recipe: Recipe, key: string, scale: number | undefined): Recipe =>
  withSheet(recipe, key, (sheet) => {
    const next = { ...sheet }
    if (!scale || scale === 1) delete next.scale
    else next.scale = scale
    return next
  })

let made = 0
export const newLine = (): Line => ({ id: `n${++made}`, item: null, amount: null })

/** A line of the card (key 'base') or of a sheet, added, replaced or taken away */
export function putLine(recipe: Recipe, key: string, line: Line, remove = false): Recipe {
  const edit = (lines: Line[]) =>
    remove
      ? lines.filter((l) => l.id !== line.id)
      : lines.some((l) => l.id === line.id)
        ? lines.map((l) => (l.id === line.id ? line : l))
        : [...lines, line]
  if (key !== 'base') return withSheet(recipe, key, (sheet) => ({ ...sheet, adds: edit(sheet.adds) }))

  const next = { ...recipe, base: edit(recipe.base) }
  if (!remove) return next
  // Gone from the card: nothing a sheet said about it means anything
  const sheets: Record<string, Sheet> = {}
  for (const [k, sheet] of Object.entries(next.sheets)) {
    const changes = { ...sheet.changes }
    delete changes[line.id]
    const cleaned = { ...sheet, changes }
    if (!blank(cleaned)) sheets[k] = cleaned
  }
  return { ...next, sheets }
}

/** How many things a sheet says, for the mark on its tab */
export const sheetCount = (sheet: Sheet | undefined) =>
  sheet ? Object.keys(sheet.changes).length + sheet.adds.length + (sheet.scale ? 1 : 0) : 0
