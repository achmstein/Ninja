import { describe, expect, it } from 'vitest'
import { asCounted, countedQuantity, openingUnitCost } from './count-entry'

describe('a count line', () => {
  it('counts an item bought by the bottle in bottles', () => {
    // Two bottles of 1000 ml and a half
    expect(countedQuantity('2.5', 1000)).toBe(2500)
    expect(countedQuantity('0', 1000)).toBe(0)
    // A third of a 350 g jar, to the gram's thousandth the ledger keeps
    expect(countedQuantity('0.333', 350)).toBe(116.55)
  })

  it('counts an item with no pack in its own unit', () => {
    expect(countedQuantity('48', 0)).toBe(48)
    expect(countedQuantity('1.5', 0)).toBe(1.5)
  })

  it('posts nothing for a blank or a minus', () => {
    expect(countedQuantity('', 1000)).toBeNull()
    expect(countedQuantity(undefined, 0)).toBeNull()
    expect(countedQuantity('-1', 0)).toBeNull()
  })

  it('confirms the shelf when the figure shown as expected is typed back', () => {
    // 116.55 g of a 350 g jar reads as 0.33 of a jar; 0.33 jars is 115.5 g, but nothing went missing
    expect(countedQuantity('0.33', 350, 116.55)).toBe(116.55)
    expect(countedQuantity('0.5', 350, 116.55)).toBe(175)
  })

  it('shows what the ledger expects the way it is counted', () => {
    expect(asCounted(2500, 1000)).toBe(2.5)
    expect(asCounted(116.55, 350)).toBe(0.33)
    expect(asCounted(48, 0)).toBe(48)
  })

  it('takes a bottle’s price for an item bought by the bottle', () => {
    // 250 for a litre: a quarter a millilitre
    expect(openingUnitCost('250', 1000, 0)).toBe(0.25)
    expect(openingUnitCost('3', 0, 0)).toBe(3)
  })

  it('names no price when none was typed, or the item already has a cost', () => {
    expect(openingUnitCost('', 1000, 0)).toBeNull()
    expect(openingUnitCost('0', 1000, 0)).toBeNull()
    expect(openingUnitCost('250', 1000, 0.2)).toBeNull()
  })
})
