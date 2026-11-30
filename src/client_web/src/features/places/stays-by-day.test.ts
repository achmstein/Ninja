import { describe, expect, it } from 'vitest'
import { type StayViewModel } from '@ninja/api/spaces'
import { staysByDay } from './stays-by-day'

const stay = (id: number, startedAt: string | null) => ({ id, startedAt, createdAt: null }) as unknown as StayViewModel

// A business day that starts at 06:00: anything earlier is the day before
const dayOf = (moment: Date) => {
  const d = new Date(moment)
  if (d.getHours() < 6) d.setDate(d.getDate() - 1)
  d.setHours(0, 0, 0, 0)
  return d
}

describe('stays by business day', () => {
  it('runs of the same day stay together, newest first as given', () => {
    const runs = staysByDay(
      [stay(3, '2026-11-30T20:00:00'), stay(2, '2026-11-30T09:00:00'), stay(1, '2026-11-29T12:00:00')],
      dayOf
    )
    expect(runs.map((r) => r.stays.map((s) => s.id))).toEqual([[3, 2], [1]])
  })

  it('a stay after midnight, before the day starts, is the day before', () => {
    expect(staysByDay([stay(2, '2026-12-01T02:00:00'), stay(1, '2026-11-30T21:00:00')], dayOf)).toHaveLength(1)
  })

  it('a stay with no time comes under no day', () => {
    expect(staysByDay([stay(1, null)], dayOf)[0].day).toBeNull()
  })
})
