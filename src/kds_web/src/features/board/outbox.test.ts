import { beforeEach, describe, expect, it } from 'vitest'
import type { KitchenOrder } from '@ninja/api/ordering/types.gen'
import { createOutbox, overlay, type Press, type SendResult } from './outbox'

// The tests run without a browser: a plain store in its place
const memory = new Map<string, string>()
globalThis.localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
} as Storage

const press = (id: string, orderNumber = 7, ready = true): Press => ({
  id,
  orderNumber,
  ready,
  stationId: null,
  at: '2026-12-12T20:00:00.000Z',
})

describe('the kitchen outbox', () => {
  let answer: SendResult
  let sent: string[]

  beforeEach(() => {
    memory.clear()
    answer = { kind: 'sent' }
    sent = []
  })

  const make = () =>
    createOutbox('test', async (p) => {
      if (answer.kind === 'sent') sent.push(p.id)
      return answer
    })

  it('delivers in order and is empty once the server has everything', async () => {
    const outbox = make()
    outbox.add(press('a'))
    outbox.add(press('b'))
    await outbox.deliver()
    expect(sent).toEqual(['a', 'b'])
    expect(outbox.entries()).toEqual([])
    expect(memory.has('test')).toBe(false)
  })

  it('waits while the server cannot be reached, and a reload while offline loses nothing', async () => {
    answer = { kind: 'wait' }
    const before = make()
    before.add(press('a'))
    await before.deliver()
    expect(before.entries().map((p) => p.id)).toEqual(['a'])

    answer = { kind: 'sent' }
    const after = make()
    expect(after.entries().map((p) => p.id)).toEqual(['a'])
    await after.deliver()
    expect(sent).toEqual(['a'])
  })

  it('a press is reported while still listed, so the board never sees it missing from both', async () => {
    const outbox = make()
    const listedWhenSaid: boolean[] = []
    outbox.onOutcome((o) => listedWhenSaid.push(outbox.entries().some((p) => p.id === o.press.id)))
    outbox.add(press('a'))
    await outbox.deliver()
    expect(listedWhenSaid).toEqual([true])
    expect(outbox.entries()).toEqual([])
  })

  it('a refusal is taken out and reported, and the rest still go', async () => {
    let first = true
    const outbox = createOutbox('mixed', async (p) => {
      if (first) {
        first = false
        return { kind: 'refused', reason: 'Voided' }
      }
      sent.push(p.id)
      return { kind: 'sent' }
    })
    const refused: (string | null)[] = []
    outbox.onOutcome((o) => o.refused && refused.push(o.reason))
    outbox.add(press('a'))
    outbox.add(press('b'))
    await outbox.deliver()
    expect(refused).toEqual(['Voided'])
    expect(sent).toEqual(['b'])
  })
})

describe('the board with presses laid over it', () => {
  const open = { orderNumber: 7, readyAt: null } as KitchenOrder
  const done = { orderNumber: 8, readyAt: '2026-12-12T19:00:00Z' } as KitchenOrder

  it('a card marked Ready leaves the board, one brought back returns, and the last press wins', () => {
    const board = overlay([open, done], [press('a', 7, true), press('b', 8, false)], null)
    expect(board[0].readyAt).toBe('2026-12-12T20:00:00.000Z')
    expect(board[1].readyAt).toBeNull()

    const changedMind = overlay([open], [press('a', 7, true), press('b', 7, false)], null)
    expect(changedMind[0].readyAt).toBeNull()
  })

  it('a press on another station leaves this board alone', () => {
    expect(overlay([open], [{ ...press('a'), stationId: 3 }], null)[0].readyAt).toBeNull()
  })
})
