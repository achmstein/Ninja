// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { draftLines, fromApi, resolve, type RecipeDraft } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { RecipeBuilder } from './recipe-builder'

// The editor on the page: the recipe laid out by choice, a line added under a choice, an amount
// typed into it, a line removed, and what the till would then deduct.

function group(index: number, id: string, options: Array<[string, string, true?]>, allowMultiple = false): MenuGroup {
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

const flavor = group(0, 'Flavor', [
  ['20', 'Vanilla', true],
  ['21', 'Chocolate'],
])
const extras = group(1, 'Extras', [['30', 'Whipped cream']], true)
const menu: MenuOptions = {
  groups: [flavor, extras],
  byId: new Map([flavor, extras].flatMap((g) => g.options.map((o) => [o.id, o] as const))),
}

const ingredients = [
  { value: '1', label: 'Milk', unit: 'ml', names: ['Milk'] },
  { value: '2', label: 'Vanilla ice cream', unit: 'ml', names: ['Vanilla ice cream'] },
  { value: '3', label: 'Chocolate ice cream', unit: 'ml', names: ['Chocolate ice cream'] },
  { value: '5', label: 'Cream', unit: 'ml', names: ['Cream'] },
]

const saved = (): RecipeDraft =>
  fromApi(
    {
      lines: [
        { slot: 1, stockItemId: 1, quantity: 110, optionIds: [], isNone: false },
        { slot: 2, stockItemId: 2, quantity: 450, optionIds: [], isNone: false },
        { slot: 2, stockItemId: 2, quantity: 450, optionIds: [20], isNone: false },
        { slot: 2, stockItemId: 3, quantity: 450, optionIds: [21], isNone: false },
        { slot: 3, stockItemId: 5, quantity: 30, optionIds: [30], isNone: false },
      ],
    } as never,
    (optionId) => menu.groups[menu.byId.get(optionId)?.groupIndex ?? -1]?.id,
    menu.groups.map((g) => g.id)
  )

let latest: RecipeDraft

function Harness() {
  const [draft, setDraft] = useState(saved)
  latest = draft
  return <RecipeBuilder draft={draft} onChange={setDraft} menu={menu} ingredients={ingredients} />
}

const deducted = (chosen: string[]) => Object.fromEntries(resolve(draftLines(latest), new Set(chosen)))

/** The block under a heading */
const section = (title: string) => screen.getByRole('heading', { name: title }).closest('section')!

/** The row of a block that starts with a choice's name */
const choice = (title: string, name: string) =>
  within(section(title))
    .getAllByRole('listitem')
    .find((li) => li.firstElementChild?.textContent === name)!

afterEach(cleanup)

describe('RecipeBuilder', () => {
  it('opens a saved recipe as one line per choice, each ingredient with its amount', () => {
    render(<Harness />)

    expect(within(section('Every sale')).getByRole('combobox').textContent).toContain('Milk')
    expect(within(section('Every sale')).getByRole('spinbutton')).toHaveProperty('value', '110')

    expect(within(choice('By Flavor', 'Vanilla')).getByRole('combobox').textContent).toContain('Vanilla ice cream')
    expect(within(choice('By Flavor', 'Chocolate')).getByRole('combobox').textContent).toContain('Chocolate ice cream')
    expect(within(choice('By Flavor', 'Chocolate')).getByRole('spinbutton')).toHaveProperty('value', '450')

    expect(section('By Extras').textContent).toContain('Only when picked')
    expect(within(choice('By Extras', 'Whipped cream')).getByRole('combobox').textContent).toContain('Cream')
  })

  it('changes one choice’s amount without touching the others', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const amount = within(choice('By Flavor', 'Chocolate')).getByRole('spinbutton')
    await user.clear(amount)
    await user.type(amount, '400')

    expect(deducted(['21'])).toEqual({ '1': 110, '3': 400 })
    expect(deducted(['20'])).toEqual({ '1': 110, '2': 450 })
  })

  it('adds a line under a choice and removes one', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(within(choice('By Flavor', 'Chocolate')).getByRole('button', { name: 'Add ingredient' }))
    expect(within(choice('By Flavor', 'Chocolate')).getAllByRole('combobox')).toHaveLength(2)
    expect(within(choice('By Flavor', 'Vanilla')).getAllByRole('combobox')).toHaveLength(1)

    await user.click(within(choice('By Extras', 'Whipped cream')).getByRole('button', { name: 'Remove line' }))
    expect(within(choice('By Extras', 'Whipped cream')).queryByRole('combobox')).toBeNull()
    expect(deducted(['20', '30'])).toEqual({ '1': 110, '2': 450 })
  })
})
