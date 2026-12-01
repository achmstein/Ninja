// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { draftLines, fromApi, resolve, type RecipeDraft } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { RecipeBuilder } from './recipe-builder'

// The editor on the page is the summary with its lines open to a tap: what every sale takes, then
// what each choice takes, a line opened and changed, a line added and removed, and what the till
// would then deduct.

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
  ['22', 'Caramel'],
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

// Milk for every sale, an ice cream for Vanilla and for Chocolate (none written for Caramel), cream as an extra
const saved = (): RecipeDraft =>
  fromApi(
    {
      lines: [
        { slot: 1, stockItemId: 1, quantity: 110, optionIds: [], isNone: false },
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
  return (
    <RecipeBuilder
      draft={draft}
      onChange={(next) => {
        latest = next
        setDraft(next)
      }}
      menu={menu}
      ingredients={ingredients}
    />
  )
}

const deducted = (chosen: string[]) => Object.fromEntries(resolve(draftLines(latest), new Set(chosen)))

/** The block under a heading */
const block = (title: string) => within(screen.getByRole('heading', { name: title }).closest('section')!)

/** The row of a block that starts with a choice's name */
const choice = (title: string, name: string) =>
  within(
    block(title)
      .getAllByRole('listitem')
      .find((li) => li.firstElementChild?.textContent === name)!
  )

afterEach(cleanup)

describe('RecipeBuilder', () => {
  it('opens as the summary reads: every sale, then each choice with its lines, and no form', () => {
    render(<Harness />)

    expect(block('Every sale').getByRole('button', { name: 'Milk110 ml' })).toBeTruthy()
    expect(choice('By Flavor', 'Vanilla').getByRole('button', { name: 'Vanilla ice cream450 ml' })).toBeTruthy()
    expect(choice('By Flavor', 'Chocolate').getByRole('button', { name: 'Chocolate ice cream450 ml' })).toBeTruthy()
    // A flavour with nothing written yet says so
    expect(choice('By Flavor', 'Caramel').getByText('—')).toBeTruthy()
    expect(screen.getByText('Only when picked')).toBeTruthy()
    expect(choice('By Extras', 'Whipped cream').getByRole('button', { name: 'Cream30 ml' })).toBeTruthy()

    expect(screen.queryByRole('spinbutton')).toBeNull()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('turns a tapped line into its fields and back, changing that choice alone', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(choice('By Flavor', 'Chocolate').getByRole('button', { name: 'Chocolate ice cream450 ml' }))
    expect(screen.getAllByRole('spinbutton')).toHaveLength(1)
    const amount = choice('By Flavor', 'Chocolate').getByRole('spinbutton')
    await user.clear(amount)
    await user.type(amount, '400')
    await user.click(choice('By Flavor', 'Chocolate').getByRole('button', { name: 'Done' }))

    expect(choice('By Flavor', 'Chocolate').getByRole('button', { name: 'Chocolate ice cream400 ml' })).toBeTruthy()
    expect(screen.queryByRole('spinbutton')).toBeNull()
    expect(deducted(['21'])).toEqual({ '1': 110, '3': 400 })
    expect(deducted(['20'])).toEqual({ '1': 110, '2': 450 })
  })

  it('adds a line under a choice with its plus, open to be typed', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(choice('By Flavor', 'Caramel').getByRole('button', { name: 'Add ingredient: Caramel' }))
    await user.type(choice('By Flavor', 'Caramel').getByRole('spinbutton'), '50')

    // Only Caramel took a line
    expect(screen.getAllByRole('spinbutton')).toHaveLength(1)
    expect(choice('By Flavor', 'Vanilla').getAllByRole('button', { name: /ice cream/ })).toHaveLength(1)
  })

  it('adds an every-sale line and removes a line', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(block('Every sale').getByRole('button', { name: 'Add ingredient' }))
    expect(block('Every sale').getByRole('spinbutton')).toHaveProperty('value', '')
    await user.click(block('Every sale').getByRole('button', { name: 'Remove line' }))
    expect(screen.queryByRole('spinbutton')).toBeNull()

    await user.click(choice('By Extras', 'Whipped cream').getByRole('button', { name: 'Cream30 ml' }))
    await user.click(choice('By Extras', 'Whipped cream').getByRole('button', { name: 'Remove line' }))
    expect(choice('By Extras', 'Whipped cream').getByText('—')).toBeTruthy()
    expect(deducted(['20', '30'])).toEqual({ '1': 110, '2': 450 })
  })

  it('opens an every-sale ingredient as a table when it changes with a choice', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(block('Every sale').getByRole('button', { name: 'Milk110 ml' }))
    await user.click(block('Every sale').getByRole('button', { name: 'It changes with a choice…' }))

    // The card with its split chips, and the way back
    expect(screen.getAllByText('Split by').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(block('Every sale').getByRole('button', { name: 'Milk110 ml' })).toBeTruthy()
  })
})
