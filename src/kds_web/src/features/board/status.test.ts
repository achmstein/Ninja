import { describe, expect, it } from 'vitest'
import {
  allItemsCancelled,
  formatElapsed,
  isItemCancelled,
  isPartlyCancelled,
  orderUrgency,
  unitsToMake,
} from './status'

const at = Date.parse('2026-11-29T12:00:00Z')
const ago = (minutes: number) => new Date(at - minutes * 60_000).toISOString()

describe('orderUrgency', () => {
  it('turns amber at five minutes and red at ten', () => {
    expect(orderUrgency(ago(4.9), at)).toBe('fresh')
    expect(orderUrgency(ago(5), at)).toBe('warning')
    expect(orderUrgency(ago(10), at)).toBe('delayed')
    expect(orderUrgency(null, at)).toBe('fresh')
  })
})

describe('what is left to make', () => {
  it('is what was rung up less what the till cancelled', () => {
    expect(unitsToMake({ units: 3, cancelledUnits: 1 })).toBe(2)
    expect(unitsToMake({ units: '2', cancelledUnits: '5' })).toBe(0)
    expect(isPartlyCancelled({ units: 3, cancelledUnits: 1 })).toBe(true)
    expect(isItemCancelled({ units: 2, cancelledUnits: 2 })).toBe(true)
    expect(isItemCancelled({ units: 2 })).toBe(false)
  })

  it('reads a ticket as cancelled only when every item was, and never an empty one', () => {
    expect(
      allItemsCancelled([
        { units: 1, cancelledUnits: 1 },
        { units: 2, cancelledUnits: 2 },
      ])
    ).toBe(true)
    expect(allItemsCancelled([{ units: 1, cancelledUnits: 1 }, { units: 2 }])).toBe(false)
    expect(allItemsCancelled([])).toBe(false)
  })
})

describe('formatElapsed', () => {
  it('counts minutes and seconds under an hour, hours and minutes past it', () => {
    expect(formatElapsed(ago(4.2), at)).toBe('4:12')
    expect(formatElapsed(ago(65), at)).toBe('1h 05m')
    expect(formatElapsed(new Date(at + 5000).toISOString(), at)).toBe('0:00')
    expect(formatElapsed(undefined, at)).toBe('')
  })
})
