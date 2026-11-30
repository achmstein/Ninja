import { describe, expect, it } from 'vitest'
import { draftLines, fromApi, resolve, type RecipeDraft } from '@/features/inventory/recipe-model'
import { type MenuGroup, type MenuOptions } from './menu-options'
import { addLine, clearLine, keyGroupIds, lineKey, linesFor, setLine } from './recipe-by-choice'
import { type IngredientSpec } from './recipe-cards'
import { compile, reconstruct } from './recipe-cards-compile'

// The editor writes a recipe line by line under each choice. These tests type lines the way an
// owner would and read the result through the resolver the till's deduction mirrors.

function group(
  index: number,
  id: string,
  options: Array<[id: string, name: string, isDefault?: true]>,
  allowMultiple = false
): MenuGroup {
  return {
    id,
    label: id,
    allowMultiple,
    isRequired: !allowMultiple,
    options: options.map(([optionId, name, isDefault], i) => ({
      id: optionId,
      label: name,
      names: [name],
      groupIndex: index,
      index: i,
      isDefault: isDefault === true,
    })),
  }
}

const flavor = group(0, 'flavor', [
  ['20', 'Vanilla', true],
  ['21', 'Chocolate'],
  ['22', 'Caramel'],
])
const extras = group(
  1,
  'extras',
  [
    ['30', 'Whipped cream'],
    ['31', 'Nutella'],
  ],
  true
)
const menu: MenuOptions = {
  groups: [flavor, extras],
  byId: new Map([flavor, extras].flatMap((g) => g.options.map((o) => [o.id, o] as const))),
}

const VANILLA_ICE = '2'
const CHOCOLATE_ICE = '3'
const CARAMEL = '4'
const CREAM = '5'
const NUTELLA = '6'

const NONE: ReadonlySet<string> = new Set()

/** What one sale with these options takes off the shelf */
const deducted = (ingredients: IngredientSpec[], chosen: string[]) =>
  Object.fromEntries(resolve(draftLines(compile({ ingredients, custom: [] }, menu)), new Set(chosen)))

/** A line typed in full under a choice: added, then its item and its amount */
function type(ingredients: IngredientSpec[], g: MenuGroup, optionId: string, item: string, amount: string) {
  const added = addLine(ingredients, g, optionId, NONE)
  return added.ingredients.map((spec) =>
    spec.key === added.specKey ? setLine(setLine(spec, g, optionId, { item }), g, optionId, { amount }) : spec
  )
}

/** A saved recipe as the editor opens it */
function saved(lines: Array<[slot: number, stock: string, quantity: number, options?: string[]]>): IngredientSpec[] {
  const draft: RecipeDraft = fromApi(
    {
      lines: lines.map(([slot, stockItemId, quantity, optionIds = []]) => ({
        slot,
        stockItemId,
        quantity,
        optionIds,
        isNone: false,
      })),
    } as never,
    (optionId) => menu.groups[menu.byId.get(optionId)?.groupIndex ?? -1]?.id,
    menu.groups.map((g) => g.id)
  )
  return reconstruct(draft, menu).ingredients
}

describe('writing a recipe choice by choice', () => {
  it('puts the first line of each flavour on one ingredient, so each flavour takes its own', () => {
    let cards: IngredientSpec[] = []
    cards = type(cards, flavor, '20', VANILLA_ICE, '450')
    cards = type(cards, flavor, '21', CHOCOLATE_ICE, '450')
    cards = type(cards, flavor, '22', VANILLA_ICE, '450')

    expect(cards).toHaveLength(1)
    expect(deducted(cards, ['20'])).toEqual({ [VANILLA_ICE]: 450 })
    expect(deducted(cards, ['21'])).toEqual({ [CHOCOLATE_ICE]: 450 })
    // A sale that left the flavour alone takes the standard one's
    expect(deducted(cards, [])).toEqual({ [VANILLA_ICE]: 450 })
  })

  it('starts a second ingredient for a flavour that takes two things', () => {
    let cards: IngredientSpec[] = []
    cards = type(cards, flavor, '20', VANILLA_ICE, '450')
    cards = type(cards, flavor, '22', VANILLA_ICE, '450')
    cards = type(cards, flavor, '22', CARAMEL, '50')

    expect(cards).toHaveLength(2)
    expect(deducted(cards, ['22'])).toEqual({ [VANILLA_ICE]: 450, [CARAMEL]: 50 })
    expect(deducted(cards, ['20'])).toEqual({ [VANILLA_ICE]: 450 })
    expect(linesFor(cards, flavor, '22', NONE).map((l) => l.item)).toEqual([VANILLA_ICE, CARAMEL])
    expect(linesFor(cards, flavor, '21', NONE)).toEqual([])
  })

  it('deducts every extra a sale carries, and none it does not', () => {
    let cards: IngredientSpec[] = []
    cards = type(cards, extras, '30', CREAM, '30')
    cards = type(cards, extras, '31', NUTELLA, '40')

    expect(deducted(cards, ['20'])).toEqual({})
    expect(deducted(cards, ['20', '31'])).toEqual({ [NUTELLA]: 40 })
    expect(deducted(cards, ['20', '30', '31'])).toEqual({ [CREAM]: 30, [NUTELLA]: 40 })
  })

  it('keeps a half-typed line while its neighbours are edited', () => {
    const first = addLine([], flavor, '20', NONE)
    const open = new Set([lineKey(first.specKey, '20')])
    // The item is picked, the amount not typed yet
    let cards = first.ingredients.map((s) => setLine(s, flavor, '20', { item: VANILLA_ICE }))
    const second = addLine(cards, flavor, '21', open)
    cards = second.ingredients.map((s) => setLine(s, flavor, '21', { item: CHOCOLATE_ICE, amount: '450' }))

    expect(linesFor(cards, flavor, '20', open)).toEqual([{ specKey: first.specKey, item: VANILLA_ICE, amount: '' }])
  })

  it('opens a saved recipe as the lines it was written with, and edits one without touching the rest', () => {
    // The ice cream by flavour at one amount, as the cards save it: the standard flavour is the default
    const cards = saved([
      [1, VANILLA_ICE, 450],
      [1, VANILLA_ICE, 450, ['20']],
      [1, CHOCOLATE_ICE, 450, ['21']],
      [1, VANILLA_ICE, 450, ['22']],
    ])
    expect(cards.map(keyGroupIds)).toEqual([['flavor']])
    expect(linesFor(cards, flavor, '21', NONE)).toEqual([{ specKey: cards[0].key, item: CHOCOLATE_ICE, amount: '450' }])

    const edited = cards.map((s) => setLine(s, flavor, '21', { amount: '400' }))
    expect(deducted(edited, ['21'])).toEqual({ [CHOCOLATE_ICE]: 400 })
    expect(deducted(edited, ['22'])).toEqual({ [VANILLA_ICE]: 450 })
  })

  it('removes a line from its choice only, and the ingredient with its last line', () => {
    let cards: IngredientSpec[] = []
    cards = type(cards, flavor, '20', VANILLA_ICE, '450')
    cards = type(cards, flavor, '21', CHOCOLATE_ICE, '450')

    const without = clearLine(cards[0], flavor, '21', NONE)
    expect(without).not.toBeNull()
    expect(deducted([without!], ['21'])).toEqual({})
    expect(deducted([without!], ['20'])).toEqual({ [VANILLA_ICE]: 450 })

    expect(clearLine(without!, flavor, '20', NONE)).toBeNull()
  })
})
