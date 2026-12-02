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

// What the popovers and tooltips measure with, which jsdom does not have
Element.prototype.scrollIntoView = () => {}
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never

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

  it('adds an every-sale line and removes a line; a block with nothing left under it folds away', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(block('Every sale').getByRole('button', { name: 'Add ingredient' }))
    expect(block('Every sale').getByRole('spinbutton')).toHaveProperty('value', '')
    await user.click(block('Every sale').getByRole('button', { name: 'Remove line' }))
    expect(screen.queryByRole('spinbutton')).toBeNull()

    await user.click(choice('By Extras', 'Whipped cream').getByRole('button', { name: 'Cream30 ml' }))
    await user.click(choice('By Extras', 'Whipped cream').getByRole('button', { name: 'Remove line' }))
    expect(deducted(['20', '30'])).toEqual({ '1': 110, '2': 450 })

    // Nothing depends on the extras any more: the block is a chip to open again, not an empty box
    expect(screen.queryByRole('heading', { name: 'By Extras' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Extras' }))
    expect(choice('By Extras', 'Whipped cream').getByText('—')).toBeTruthy()

    // Opened by mistake: its bin puts it away
    await user.click(screen.getByRole('button', { name: 'Remove line: By Extras' }))
    expect(screen.queryByRole('heading', { name: 'By Extras' })).toBeNull()
  })

  it('opens the wizard on an every-sale ingredient said to change with a choice, and closes back to the line', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(block('Every sale').getByRole('button', { name: 'Milk110 ml' }))
    await user.click(block('Every sale').getByRole('button', { name: 'It changes with a choice…' }))

    expect(screen.getByText('Which choices decide the item used?')).toBeTruthy()
    expect(screen.getByText('Step 1 of 3')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('How much of it?')).toBeTruthy()
    // Left as it was, it is an every-sale line again
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(block('Every sale').getByRole('button', { name: 'Milk110 ml' })).toBeTruthy()
  })

  describe('an ingredient two choices decide together', () => {
    const roast = group(0, 'Roast', [
      ['1', 'Light', true],
      ['2', 'Dark'],
    ])
    const spice = group(1, 'Spice', [
      ['3', 'Plain', true],
      ['4', 'Spiced'],
    ])
    const size = group(2, 'Size', [
      ['5', 'Single', true],
      ['6', 'Double'],
    ])
    const coffee: MenuOptions = {
      groups: [roast, spice, size],
      byId: new Map([roast, spice, size].flatMap((g) => g.options.map((o) => [o.id, o] as const))),
    }
    const shelf = [
      { value: '11', label: 'Light plain', unit: 'g', names: ['Light plain'] },
      { value: '12', label: 'Light spiced', unit: 'g', names: ['Light spiced'] },
      { value: '13', label: 'Dark plain', unit: 'g', names: ['Dark plain'] },
      { value: '14', label: 'Dark spiced', unit: 'g', names: ['Dark spiced'] },
    ]
    // The bag by roast and spice, seven grams a single and fourteen a double
    const written = [
      { slot: 1, stockItemId: 11, quantity: 7, optionIds: [] as number[], isNone: false },
      ...[
        [1, 3, 11],
        [1, 4, 12],
        [2, 3, 13],
        [2, 4, 14],
      ].flatMap(([r, s, item]) => [
        { slot: 1, stockItemId: item, quantity: 7, optionIds: [r, s, 5], isNone: false },
        { slot: 1, stockItemId: item, quantity: 14, optionIds: [r, s, 6], isNone: false },
      ]),
    ]
    let made: RecipeDraft | undefined
    const taken = (chosen: string[]) => Object.fromEntries(resolve(draftLines(made!), new Set(chosen)))

    function Coffee({ lines }: { lines: typeof written }) {
      const [draft, setDraft] = useState(() =>
        fromApi(
          { lines } as never,
          (optionId) => coffee.groups[coffee.byId.get(optionId)?.groupIndex ?? -1]?.id,
          coffee.groups.map((g) => g.id)
        )
      )
      return (
        <RecipeBuilder
          draft={draft}
          onChange={(next) => {
            made = next
            setDraft(next)
          }}
          menu={coffee}
          ingredients={shelf}
        />
      )
    }

    it('reads as its table, with no empty block for a choice nothing depends on by itself', async () => {
      const user = userEvent.setup()
      render(<Coffee lines={written} />)

      const table = block('By Roast × Spice')
      expect(table.getAllByRole('row').map((tr) => tr.textContent)).toEqual([
        'PlainSpiced',
        'LightLight plainLight spiced',
        'DarkDark plainDark spiced',
      ])
      expect(table.getByText('Amount by Size')).toBeTruthy()
      expect(screen.queryByRole('spinbutton')).toBeNull()

      // Roast, spice and size each wait as a chip: nothing hangs on one of them alone
      for (const name of ['By Roast', 'By Spice', 'By Size']) {
        expect(screen.queryByRole('heading', { name })).toBeNull()
      }
      expect(screen.getByRole('button', { name: 'Size' })).toBeTruthy()

      // A cell tapped takes the figure and closes on Enter
      await user.click(table.getByRole('button', { name: '14 g' }))
      const amount = table.getByRole('spinbutton')
      await user.clear(amount)
      await user.type(amount, '15{Enter}')
      expect(taken(['2', '4', '6'])).toEqual({ '14': 15 })
      expect(taken(['2', '4', '5'])).toEqual({ '14': 7 })
    })

    it('is written by the wizard, a question at a time, and lands as the table', async () => {
      const user = userEvent.setup()
      render(<Coffee lines={[]} />)
      const pick = async (row: number, name: RegExp) => {
        await user.click(screen.getAllByRole('combobox')[row])
        await user.click(await screen.findByRole('option', { name }))
      }

      await user.click(screen.getByRole('button', { name: 'Ingredient that depends on choices' }))

      // 1: which choices decide the item
      expect(screen.getByText('Which choices decide the item used?')).toBeTruthy()
      const wizard = () => within(screen.getByText(/^Step \d of 3$/).closest('section')!)
      await user.click(wizard().getByRole('button', { name: 'Roast' }))
      await user.click(wizard().getByRole('button', { name: 'Spice' }))
      await user.click(screen.getByRole('button', { name: 'Next' }))

      // 2: a row per combination, each picked by hand
      expect(screen.getByText('Which item goes with each choice?')).toBeTruthy()
      expect(screen.getAllByRole('combobox')).toHaveLength(4)
      await pick(0, /Light plain/)
      await pick(1, /Light spiced/)
      await pick(2, /Dark plain/)
      await pick(3, /Dark spiced/)
      await user.click(screen.getByRole('button', { name: 'Next' }))

      // 3: how much, by size
      expect(screen.getByText('How much of it?')).toBeTruthy()
      await user.click(wizard().getByRole('button', { name: 'Size' }))
      const amounts = screen.getAllByRole('spinbutton')
      await user.type(amounts[0], '7')
      await user.type(amounts[1], '14')
      await user.click(screen.getByRole('button', { name: 'Done' }))

      // In the wizard's place: the table
      expect(block('By Roast × Spice').getByText('Dark spiced')).toBeTruthy()
      expect(screen.queryByText('Which choices decide the item used?')).toBeNull()
      expect(taken(['2', '4', '6'])).toEqual({ '14': 14 })
      expect(taken(['1', '3', '5'])).toEqual({ '11': 7 })

      // Its own way back in
      await user.click(block('By Roast × Spice').getByRole('button', { name: 'Edit step by step' }))
      expect(screen.getByText('Step 2 of 3')).toBeTruthy()
    })
  })
})
