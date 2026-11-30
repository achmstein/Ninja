// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { RecipeView } from '@ninja/api/inventory'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { RecipeSummary } from './recipe-summary'

// The summary reads a saved recipe back by choice. These tests give it recipes as the API returns
// them and read the page the way an owner does: which card, which row, which amount.

type GroupSpec = { label: string; multi?: boolean; options: Array<[id: number, label: string, isDefault?: true]> }
type Line = [slot: number, stock: number, quantity: number, options?: number[], none?: true]

function menuOf(groups: GroupSpec[]): MenuOptions {
  const byId: MenuOptions['byId'] = new Map()
  const built: MenuGroup[] = groups.map((g, groupIndex) => ({
    id: String(groupIndex + 1),
    label: g.label,
    allowMultiple: !!g.multi,
    isRequired: !g.multi,
    options: g.options.map(([id, label, isDefault], index) => {
      const option = { id: String(id), label, names: [label], groupIndex, index, isDefault: isDefault === true }
      byId.set(option.id, option)
      return option
    }),
  }))
  return { groups: built, byId }
}

const recipeOf = (lines: Line[]) =>
  ({
    lines: lines.map(([slot, stockItemId, quantity, optionIds = [], isNone = false]) => ({
      slot,
      stockItemId,
      quantity,
      optionIds,
      isNone,
    })),
  }) as unknown as RecipeView

const stock = new Map(
  (
    [
      [1, 'Milk', 'ml'],
      [2, 'Vanilla ice cream', 'ml'],
      [3, 'Chocolate ice cream', 'ml'],
      [4, 'Caramel sauce', 'ml'],
      [5, 'Oreo pack', 'pcs'],
      [6, 'Nutella', 'g'],
      [7, 'Beans', 'g'],
      [8, 'Small cup', 'pcs'],
      [9, 'Large cup', 'pcs'],
      [11, 'Light plain', 'g'],
      [12, 'Light spiced', 'g'],
      [13, 'Dark plain', 'g'],
      [14, 'Dark spiced', 'g'],
    ] as const
  ).map(([id, label, unit]) => [String(id), { label, unit }])
)

/** The card under a heading */
const card = (title: string) => screen.getByRole('heading', { name: title }).closest('section')!

/** The row of a card that starts with a choice's name */
const row = (title: string, choice: string) =>
  within(card(title))
    .getAllByRole('listitem')
    .find((li) => li.firstElementChild?.textContent === choice)!

afterEach(cleanup)

describe('RecipeSummary', () => {
  it('reads a flavour and its extras by choice, each ingredient in its own unit', () => {
    const menu = menuOf([
      {
        label: 'Flavor',
        options: [
          [20, 'Vanilla'],
          [21, 'Chocolate'],
          [22, 'Caramel'],
          [25, 'Oreo'],
        ],
      },
      {
        label: 'Extras',
        multi: true,
        options: [
          [30, 'Caramel drizzle'],
          [31, 'Nutella'],
        ],
      },
    ])
    const recipe = recipeOf([
      [1, 1, 110],
      [2, 2, 450, [20]],
      [2, 3, 450, [21]],
      [2, 2, 450, [22]],
      [2, 2, 450, [25]],
      [3, 4, 50, [22]],
      [3, 5, 1, [25]],
      [4, 4, 30, [30]],
      [5, 6, 40, [31]],
    ])
    render(<RecipeSummary recipe={recipe} menu={menu} stock={stock} />)

    expect(card('Every sale').textContent).toContain('Milk110 ml')

    // A flavour's ice cream and its sauce sit on one row
    expect(row('By Flavor', 'Caramel').textContent).toBe('CaramelVanilla ice cream450 mlCaramel sauce50 ml')
    expect(row('By Flavor', 'Chocolate').textContent).toBe('ChocolateChocolate ice cream450 ml')
    // The pack is counted in pieces though the sauces beside it are poured
    expect(row('By Flavor', 'Oreo').textContent).toContain('Oreo pack1 pcs')

    // An extra is one row, and says it only counts when picked
    expect(card('By Extras').textContent).toContain('Only when picked')
    expect(row('By Extras', 'Nutella').textContent).toBe('NutellaNutella40 g')
    expect(screen.queryByText('Nothing')).toBeNull()
  })

  it('reads a size that swaps the amount and the cup as one row per size', () => {
    const menu = menuOf([
      {
        label: 'Size',
        options: [
          [1, 'Single', true],
          [2, 'Double'],
        ],
      },
    ])
    const recipe = recipeOf([
      [1, 7, 7.5],
      [1, 7, 14, [2]],
      [2, 8, 1],
      [2, 9, 1, [2]],
    ])
    render(<RecipeSummary recipe={recipe} menu={menu} stock={stock} />)

    expect(row('By Size', 'Single').textContent).toBe('SingleBeans7.5 gSmall cup1 pcs')
    expect(row('By Size', 'Double').textContent).toBe('DoubleBeans14 gLarge cup1 pcs')
    expect(screen.queryByRole('heading', { name: 'Every sale' })).toBeNull()
  })

  it('lays an ingredient two groups pick together out as a table, its amount by the third', () => {
    const menu = menuOf([
      {
        label: 'Roast',
        options: [
          [1, 'Light', true],
          [2, 'Dark'],
        ],
      },
      {
        label: 'Spice',
        options: [
          [3, 'Plain', true],
          [4, 'Spiced'],
        ],
      },
      {
        label: 'Size',
        options: [
          [5, 'Single', true],
          [6, 'Double'],
        ],
      },
    ])
    const bags: Array<[roast: number, spice: number, item: number]> = [
      [1, 3, 11],
      [1, 4, 12],
      [2, 3, 13],
      [2, 4, 14],
    ]
    const recipe = recipeOf([
      [1, 11, 7],
      ...bags.flatMap(([roast, spice, item]): Line[] => [
        [1, item, 7, [roast, spice, 5]],
        [1, item, 14, [roast, spice, 6]],
      ]),
    ])
    render(<RecipeSummary recipe={recipe} menu={menu} stock={stock} />)

    const table = within(card('By Roast × Spice'))
    expect(table.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['', 'Plain', 'Spiced'])
    expect(table.getAllByRole('row').map((tr) => tr.textContent)).toEqual([
      'PlainSpiced',
      'LightLight plainLight spiced',
      'DarkDark plainDark spiced',
    ])
    expect(card('By Roast × Spice').textContent).toContain('Amount by Size')
    expect(card('By Roast × Spice').textContent).toContain('Single7 g')
    expect(card('By Roast × Spice').textContent).toContain('Double14 g')
  })
})
