// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { draftLines, fromApi, resolve, type RecipeDraft } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { RecipeBuilder } from './recipe-builder'

// The editor on the page: the item picked the way a customer orders it, the few lines that go into
// that one, a line opened and changed, another flavour picked, and what the till would then deduct.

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
const section = (title: string) => screen.getByRole('heading', { name: title }).closest('section')!
const picker = () => within(section('Make one, the way a customer orders it'))
const goesIn = () => within(section('What goes into it'))

/** What goes into the item as picked, a line each */
const lines = () =>
  goesIn()
    .getAllByRole('listitem')
    .map((li) => li.textContent)

afterEach(cleanup)

describe('RecipeBuilder', () => {
  it('opens on the standard item with only what goes into it', () => {
    render(<Harness />)

    expect(picker().getByRole('radio', { name: 'Vanilla' }).getAttribute('aria-checked')).toBe('true')
    expect(lines()).toEqual(['MilkEvery sale110 ml', 'Vanilla ice creamWith Vanilla450 ml'])
    // Nothing is a form until a line is opened
    expect(goesIn().queryByRole('spinbutton')).toBeNull()
  })

  it('shows another flavour’s lines when it is picked, and an extra’s when it is ticked', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(picker().getByRole('radio', { name: 'Chocolate' }))
    await user.click(picker().getByRole('button', { name: 'Whipped cream' }))

    expect(lines()).toEqual([
      'MilkEvery sale110 ml',
      'Chocolate ice creamWith Chocolate450 ml',
      'CreamWith Whipped cream30 ml',
    ])
  })

  it('changes one flavour’s amount by opening its line', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(picker().getByRole('radio', { name: 'Chocolate' }))
    await user.click(goesIn().getByRole('button', { name: /Chocolate ice cream/ }))
    const amount = goesIn().getByRole('spinbutton')
    await user.clear(amount)
    await user.type(amount, '400')
    await user.click(goesIn().getByRole('button', { name: 'Done' }))

    expect(lines()).toContain('Chocolate ice creamWith Chocolate400 ml')
    expect(deducted(['21'])).toEqual({ '1': 110, '3': 400 })
    expect(deducted(['20'])).toEqual({ '1': 110, '2': 450 })
  })

  it('offers a flavour not written yet what its siblings take, a tap away', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(picker().getByRole('radio', { name: 'Caramel' }))
    expect(lines()).toEqual(['MilkEvery sale110 ml', 'Vanilla ice cream450 mlAdd here too'])

    await user.click(goesIn().getByRole('button', { name: /Add here too/ }))
    expect(deducted(['22'])).toEqual({ '1': 110, '2': 450 })
    // It opens to be corrected
    expect(goesIn().getByRole('spinbutton')).toHaveProperty('value', '450')
  })

  it('makes an every-sale line one flavour’s alone by ticking the flavour', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(goesIn().getByRole('button', { name: /Milk/ }))
    await user.click(goesIn().getByRole('button', { name: 'Vanilla' }))

    expect(deducted(['20'])).toEqual({ '1': 110, '2': 450 })
    expect(deducted(['21'])).toEqual({ '3': 450 })
  })

  it('adds a line and removes one', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(goesIn().getByRole('button', { name: 'Add ingredient' }))
    expect(goesIn().getAllByRole('listitem')).toHaveLength(3)
    expect(goesIn().getByRole('spinbutton')).toHaveProperty('value', '')

    await user.click(goesIn().getByRole('button', { name: 'Remove line' }))
    expect(goesIn().getAllByRole('listitem')).toHaveLength(2)

    await user.click(goesIn().getByRole('button', { name: /Milk/ }))
    await user.click(goesIn().getByRole('button', { name: 'Remove line' }))
    expect(deducted(['20'])).toEqual({ '2': 450 })
  })
})
