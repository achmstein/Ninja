import { afterEach, describe, expect, it, vi } from 'vitest'
import { noteServerDate, resetServerClock, serverNow } from './server-clock'

afterEach(() => {
  resetServerClock()
  vi.useRealTimers()
})

describe('the server clock', () => {
  it("counts against the server's time once its answers say it differs by more than a second", () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-11-29T12:00:00Z'))
    // The server is a minute ahead
    noteServerDate('Sat, 29 Nov 2026 12:01:00 GMT', Date.now())
    expect(serverNow() - Date.now()).toBe(60_500)
  })

  it("leaves the header's own rounding alone, and an answer without a date changes nothing", () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-11-29T12:00:00.300Z'))
    noteServerDate('Sat, 29 Nov 2026 12:00:00 GMT', Date.now())
    noteServerDate(null)
    noteServerDate('not a date')
    expect(serverNow()).toBe(Date.now())
  })

  it('takes the middle of its recent readings, so one slow answer moves nothing', () => {
    vi.useFakeTimers()
    const now = Date.parse('2026-11-29T12:00:00Z')
    vi.setSystemTime(now)
    noteServerDate('Sat, 29 Nov 2026 12:01:00 GMT', now)
    noteServerDate('Sat, 29 Nov 2026 12:01:00 GMT', now)
    noteServerDate('Sat, 29 Nov 2026 12:05:00 GMT', now)
    expect(serverNow() - now).toBe(60_500)
  })
})
