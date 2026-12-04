import { describe, expect, it } from 'vitest'
import { byPerson } from './by-person'

const line = (customerName: string | null, total: number) => ({ customerName, total })

describe('byPerson', () => {
  it('says nothing when no line has a name', () => {
    expect(byPerson([line(null, 10), line(null, 5)])).toEqual({ single: null, groups: null })
  })

  it('names one person once, the delivery fee without a name included', () => {
    expect(byPerson([line('Ahmed', 150), line('Ahmed', 30), line(null, 20)])).toEqual({ single: 'Ahmed', groups: null })
  })

  it('treats the same name with stray spaces as one person', () => {
    expect(byPerson([line('Ahmed ', 10), line(' Ahmed', 5)]).single).toBe('Ahmed')
  })

  it('groups several people in the order they first ordered, unnamed lines last, each with its total', () => {
    const { single, groups } = byPerson([line('Sara', 50), line(null, 20), line('Omar', 30), line('Sara', 25)])
    expect(single).toBeNull()
    expect(groups?.map((g) => [g.name, g.lines.length, g.total])).toEqual([
      ['Sara', 2, 75],
      ['Omar', 1, 30],
      [null, 1, 20],
    ])
  })
})
