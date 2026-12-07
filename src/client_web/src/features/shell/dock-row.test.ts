import { describe, expect, it } from 'vitest'
import { dockRowsOf, type DockRowInputs } from './dock-row'

const t = (key: string, values?: Record<string, string | number>) =>
  values ? `${key}(${Object.values(values).join(',')})` : key

const base: DockRowInputs = {
  stage: null,
  stageLabel: null,
  payNowLabel: 'payNow',
  orderNumber: null,
  minutes: null,
  riderName: null,
  riderPhone: null,
  progress: null,
  nearby: false,
  asking: false,
  place: '',
  placeKind: null,
  inStay: false,
  atTable: false,
  tableConfirmed: false,
  total: 0,
  clock: null,
  t,
}

const rows = (input: Partial<DockRowInputs>) => dockRowsOf({ ...base, ...input })
const only = (input: Partial<DockRowInputs>) => {
  const list = rows(input)
  expect(list).toHaveLength(1)
  return list[0]
}

describe('dockRowsOf', () => {
  it('an order waiting for its payment ahead is paid from the row', () => {
    const row = only({ stage: 'awaitingPayment', stageLabel: 'Waiting', orderNumber: 128 })
    expect(row.status.tone).toBe('wait')
    expect(row.caption).toBe('#128')
    expect(row.action).toMatchObject({ key: 'payOrder', label: 'payNow', filled: true })
  })

  it('a sent order waits with the order number under it and only opens the bill', () => {
    const row = only({ stage: 'sent', stageLabel: 'Sent', orderNumber: 7, total: 310 })
    expect(row.status.waiting).toBe(true)
    expect(row.title).toBe('Sent')
    expect(row.total).toBe(310)
    expect(row.action).toMatchObject({ key: 'open', filled: false })
  })

  it('says about how long is left when the server knows', () => {
    expect(only({ stage: 'preparing', stageLabel: 'Being made', minutes: 15 }).title).toBe(
      'Being made · dockAboutMinutes(15)'
    )
  })

  it('a delivery on its way names its rider, rings them, and greets them coming near', () => {
    const far = only({
      stage: 'onTheWay',
      stageLabel: 'On its way',
      riderName: 'Mohamed',
      riderPhone: '010',
      progress: 0,
    })
    expect(far.caption).toBe('Mohamed')
    expect(far.action.key).toBe('callRider')
    expect(far.status.progress).toBeCloseTo(0.55)
    const near = only({ stage: 'onTheWay', stageLabel: 'On its way', riderName: 'Mohamed', nearby: true })
    expect(near.key).toBe('onTheWay-near')
    expect(near.action.key).toBe('open')
  })

  it('an order on its way never asks to be paid: a delivery is paid at the door', () => {
    for (const stage of ['preparing', 'packed', 'onTheWay', 'delivered'] as const) {
      expect(only({ stage, stageLabel: stage, total: 310 }).action.key).toBe('open')
      // Not even where the business takes payments online
      expect(only({ stage, stageLabel: stage, total: 310, canPay: true }).action.key).toBe('open')
    }
  })

  it('a delivery ready and waiting for its rider says so', () => {
    const row = only({ stage: 'packed', stageLabel: 'Ready, waiting for the rider', orderNumber: 9, total: 310 })
    expect(row.key).toBe('packed')
    expect(row.title).toBe('Ready, waiting for the rider')
    expect(row.total).toBe(310)
  })

  it('a cancelled or undelivered order says so in red', () => {
    expect(only({ stage: 'cancelled', stageLabel: 'Cancelled', orderNumber: 3 }).captionTone).toBe('red')
    expect(only({ stage: 'notDelivered', stageLabel: 'Not delivered' }).status.tone).toBe('bad')
  })

  it('a table not confirmed yet waits for the waiter', () => {
    const row = only({ atTable: true, place: 'Table 5', placeKind: 1 })
    expect(row.title).toBe('Table 5')
    expect(row.caption).toBe('dockTableUnconfirmed')
    expect(row.status.waiting).toBe(true)
  })

  it('a confirmed table with nothing ordered opens its sheet: the waiter is called from there', () => {
    const row = only({ atTable: true, tableConfirmed: true, place: 'Table 5', placeKind: 1 })
    expect(row.caption).toBe('dockOrderHere')
    expect(row.action).toMatchObject({ key: 'open', filled: false })
  })

  it('the waiter asked for rings, in amber, and the waiter is not called twice', () => {
    const row = only({ atTable: true, tableConfirmed: true, place: 'Table 5', asking: true })
    expect(row.status.act).toBe('ring')
    expect(row.caption).toBe('dockWaiterComing')
    expect(row.captionTone).toBe('amber')
    expect(row.action.key).toBe('open')
  })

  it('a table with a bill pays it, where it can be paid from the phone', () => {
    const row = only({ atTable: true, tableConfirmed: true, place: 'Table 5', total: 310, canPay: true })
    expect(row.total).toBe(310)
    expect(row.action.key).toBe('pay')
  })

  it('a bill that cannot be paid from the phone is only opened: no Pay without online payments', () => {
    const table = only({ atTable: true, tableConfirmed: true, place: 'Table 5', total: 310 })
    expect(table.total).toBe(310)
    expect(table.action).toMatchObject({ key: 'open', filled: false })
    expect(only({ total: 185 }).action.key).toBe('open')
    expect(only({ total: 185, canPay: false }).action.key).toBe('open')
    // A room on the clock: the server takes no payment until the clock stops
    expect(only({ inStay: true, place: 'Room 3', clock: '0:10:00', total: 120 }).action.key).toBe('open')
  })

  it('nothing on the bill offers no Pay, whatever the business takes', () => {
    expect(only({ atTable: true, tableConfirmed: true, place: 'T4', total: 0, canPay: true }).action.key).toBe('open')
  })

  it('a bill at the counter says so', () => {
    const row = only({ total: 185, canPay: true })
    expect(row.title).toBe('atTheCounter')
    expect(row.action.key).toBe('pay')
  })

  it('a room on the clock puts the clock first and the room under it', () => {
    const row = only({ inStay: true, place: 'Room 3', placeKind: 2, clock: '1:24:12', total: 120 })
    expect(row.kind).toBe('room')
    expect(row.title).toBe('1:24:12')
    expect(row.caption).toBe('Room 3')
    expect(row.total).toBe(120)
  })

  it("an order on its way while at a table is two rows, the bill on the table's", () => {
    const list = rows({
      stage: 'onTheWay',
      stageLabel: 'On its way',
      atTable: true,
      tableConfirmed: true,
      place: 'Table 5',
      total: 310,
      canPay: true,
    })
    expect(list.map((r) => r.key)).toEqual(['onTheWay', 'place-place-bill'])
    expect(list[0].total).toBeNull()
    expect(list[1].total).toBe(310)
    expect(list[1].action.key).toBe('pay')
  })

  it("ready at the counter: I'm here, then the counter's answer", () => {
    const ready = only({ stage: 'ready', stageLabel: 'Ready', orderNumber: 42 })
    expect(ready.status.tone).toBe('good')
    expect(ready.caption).toBe('#42')
    expect(ready.captionTone).toBe('green')
    expect(ready.action).toMatchObject({ key: 'arrived', label: 'dockImHere', filled: true })

    const sent = only({ stage: 'ready', stageLabel: 'Ready', orderNumber: 42, arrival: 'sent' })
    expect(sent.caption).toBe('dockArrivedSent')
    expect(sent.captionTone).toBe('amber')
    expect(sent.action.key).toBe('open')

    const coming = only({ stage: 'ready', stageLabel: 'Ready', orderNumber: 42, arrival: 'coming' })
    expect(coming.caption).toBe('dockArrivedComing')
    expect(coming.captionTone).toBe('green')
  })

  it("a held place counts down, says when it is about to end, and takes I've arrived", () => {
    const hold = { place: 'Room 3', placeKind: 1, left: '9:41', ending: false }
    const row = only({ hold })
    expect(row.title).toBe('9:41')
    expect(row.titleLtr).toBe(true)
    expect(row.caption).toBe('Room 3')
    expect(row.action).toMatchObject({ key: 'arrivedPlace', label: 'dockArrivedPlace', filled: true })

    const ending = only({ hold: { ...hold, left: '1:30', ending: true } })
    expect(ending.status.tone).toBe('bad')
    expect(ending.caption).toBe('dockHoldEnding')
    expect(ending.captionTone).toBe('red')

    const said = only({ hold, holdArrival: 'sent' })
    expect(said.caption).toBe('dockArrivedSent')
    expect(said.action.key).toBe('hold')
  })

  it('a hold with no end time says it is held', () => {
    const row = only({ hold: { place: 'Table 2', placeKind: 2, left: null, ending: false } })
    expect(row.title).toBe('Table 2')
    expect(row.caption).toBe('dockHeldForYou')
  })

  it('someone else paying online is said on the place row, in their name when they gave one', () => {
    const named = only({ atTable: true, tableConfirmed: true, place: 'T4', total: 300, payingNow: { name: 'Omar' } })
    expect(named.caption).toBe('dockNamePaying(Omar)')
    expect(named.captionTone).toBe('amber')
    expect(named.status.key).toBe('paying')
    const unnamed = only({ total: 300, payingNow: { name: null } })
    expect(unnamed.caption).toBe('dockSomeonePaying')
  })

  it('a paid order says the points it earned and the balance, in green', () => {
    const row = only({ stage: 'paid', stageLabel: 'Paid', orderNumber: 9, earned: { points: 25, balance: 340 } })
    expect(row.caption).toBe('dockEarned(25,340)')
    expect(row.captionTone).toBe('green')
    expect(only({ stage: 'paid', stageLabel: 'Paid', orderNumber: 9 }).caption).toBe('#9')
  })

  it('ordering paused is the row when nothing else is going on, its order button not to be pressed', () => {
    const row = only({ paused: true })
    expect(row.key).toBe('paused')
    expect(row.action).toMatchObject({ key: 'order', disabled: true })
    // A bill or an order on its way still comes first
    expect(only({ paused: true, total: 120 }).key).not.toBe('paused')
    expect(only({ paused: true, stage: 'sent', stageLabel: 'Sent' }).key).toBe('sent')
  })
})
