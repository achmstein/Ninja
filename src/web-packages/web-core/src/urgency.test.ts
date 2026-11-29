import { describe, expect, it } from 'vitest'
import { orderUrgency, urgencyFor } from './urgency'

const now = Date.parse('2026-11-29T20:00:00Z')
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString()

describe('urgency', () => {
  it('turns from fresh to a warning to late at the minutes given', () => {
    expect(urgencyFor(ago(4.9), now, 5, 10)).toBe('fresh')
    expect(urgencyFor(ago(5), now, 5, 10)).toBe('warning')
    expect(urgencyFor(ago(10), now, 5, 10)).toBe('delayed')
    expect(urgencyFor(undefined, now, 5, 10)).toBe('fresh')
  })

  it('makes a waiting order a warning at 2 minutes and late at 3', () => {
    expect(orderUrgency(ago(1.9), now)).toBe('fresh')
    expect(orderUrgency(ago(2), now)).toBe('warning')
    expect(orderUrgency(ago(3), now)).toBe('delayed')
  })
})
