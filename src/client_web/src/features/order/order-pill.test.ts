import { describe, expect, it } from 'vitest'
import {
  CLOCK_SLACK_MS,
  FOLLOW_FOR_MS,
  LINGER_MS,
  NOT_FOUND_AFTER_MS,
  nextCheck,
  noteFor,
  PILL_WORDS,
  pickOrder,
  pillVisible,
  STAGE_ICON,
  STAGE_LABEL,
  stageOf,
  words,
  type PillOrder,
} from './order-pill'

// The pill that follows an order after Place order: which order it shows,
// what it calls each step, and when it lets go.

const placedAt = Date.parse('2026-09-26T18:00:00Z')
const iso = (msAfterPlaced: number) => new Date(placedAt + msAfterPlaced).toISOString()

describe('stageOf', () => {
  it('is sent while the business has not taken the order on', () => {
    expect(stageOf({ status: 'AwaitingValidation' })).toBe('sent')
    expect(stageOf({ status: 'Submitted' })).toBe('sent')
    expect(stageOf({})).toBe('sent')
  })

  it('is confirmed once the till takes it on, and paid once the bill is', () => {
    expect(stageOf({ status: 'Confirmed' })).toBe('confirmed')
    expect(stageOf({ status: 'Confirmed', paidAt: iso(90_000) })).toBe('paid')
  })

  it('with a kitchen screen, follows an order collected from the counter until it is ready', () => {
    expect(stageOf({ status: 'Confirmed' }, true)).toBe('preparing')
    expect(stageOf({ status: 'Confirmed', paidAt: iso(1) }, true)).toBe('preparing')
    expect(stageOf({ status: 'Confirmed', paidAt: iso(1), readyAt: iso(2) }, true)).toBe('ready')
    expect(stageOf({ status: 'Confirmed', readyAt: iso(2) }, true)).toBe('ready')
  })

  it('never says to come for it without a kitchen screen, nor for a table or a delivery', () => {
    expect(stageOf({ status: 'Confirmed', readyAt: iso(2) })).toBe('confirmed')
    expect(stageOf({ status: 'Confirmed', placeId: 4, readyAt: iso(2) }, true)).toBe('confirmed')
    expect(stageOf({ status: 'Confirmed', delivery: { stage: 'Assigned' }, readyAt: iso(2) }, true)).not.toBe('ready')
  })

  it('a delivery the kitchen marked ready waits for its rider, until the rider sets off', () => {
    const made = { status: 'Confirmed', readyAt: iso(2) }
    expect(stageOf({ ...made, delivery: { stage: 'Placed' } }, true)).toBe('packed')
    expect(stageOf({ ...made, delivery: { stage: 'Assigned' } }, true)).toBe('packed')
    expect(stageOf({ ...made, delivery: { stage: 'OnTheWay' } }, true)).toBe('onTheWay')
    expect(stageOf({ ...made, delivery: { stage: 'Delivered' } }, true)).toBe('delivered')
    // Brought back to the board, or no kitchen screen to say so: still being made
    expect(stageOf({ status: 'Confirmed', delivery: { stage: 'Assigned' } }, true)).toBe('preparing')
    expect(stageOf({ ...made, delivery: { stage: 'Assigned' } })).toBe('preparing')
  })

  it('is cancelled when turned down or when its bill was voided', () => {
    expect(stageOf({ status: 'Cancelled' })).toBe('cancelled')
    expect(stageOf({ status: 'Confirmed', voidedAt: iso(1) })).toBe('cancelled')
  })

  it('has words in both languages and an icon for every stage', () => {
    for (const stage of ['sent', 'confirmed', 'paid', 'cancelled'] as const) {
      expect(STAGE_ICON[stage]).toBeTruthy()
      expect(words(STAGE_LABEL[stage], 'en', false)).toMatch(/\w/)
      expect(words(STAGE_LABEL[stage], 'ar', false)).not.toBe(STAGE_LABEL[stage].en)
    }
    expect(words(STAGE_LABEL.confirmed, 'ar', true)).toBe('تم التأكيد')
  })
})

describe('pickOrder', () => {
  const orders: PillOrder[] = [
    { orderNumber: 10, date: iso(-60 * 60_000), status: 'Confirmed' },
    { orderNumber: 11, date: iso(1_000), status: 'Submitted' },
    { orderNumber: 12, date: iso(-30_000), status: 'Submitted' },
  ]

  it('follows the newest order placed from the tap on', () => {
    expect(pickOrder(orders, placedAt)?.orderNumber).toBe(11)
  })

  it('allows for the server clock running behind the phone', () => {
    expect(pickOrder([orders[2]], placedAt)?.orderNumber).toBe(12)
    expect(pickOrder([{ orderNumber: 13, date: iso(-CLOCK_SLACK_MS - 1) }], placedAt)).toBeNull()
  })

  it('never picks up an older order', () => {
    expect(pickOrder([orders[0]], placedAt)).toBeNull()
  })

  it('is null until the list has the order, and skips undated rows', () => {
    expect(pickOrder([], placedAt)).toBeNull()
    expect(pickOrder([{ orderNumber: 14 }], placedAt)).toBeNull()
  })
})

describe('pillVisible', () => {
  const base = { placedAt, stageSince: placedAt, dismissed: false }

  it('shows right after the tap, before the order is in the list', () => {
    expect(pillVisible({ ...base, order: null, now: placedAt + 1_000 })).toBe(true)
  })

  it('lets go when the order never turns up', () => {
    expect(pillVisible({ ...base, order: null, now: placedAt + NOT_FOUND_AFTER_MS + 1 })).toBe(false)
  })

  it('stays while the order is sent', () => {
    const sent = { status: 'Submitted' }
    expect(pillVisible({ ...base, order: sent, now: placedAt + 10 * 60_000 })).toBe(true)
  })

  it('goes a while after confirmed, and soon after paid or cancelled', () => {
    const confirmed = { status: 'Confirmed' }
    expect(pillVisible({ ...base, order: confirmed, now: placedAt + LINGER_MS.confirmed! - 1 })).toBe(true)
    expect(pillVisible({ ...base, order: confirmed, now: placedAt + LINGER_MS.confirmed! + 1 })).toBe(false)
    const paid = { status: 'Confirmed', paidAt: iso(1) }
    expect(pillVisible({ ...base, order: paid, now: placedAt + 1_000 })).toBe(true)
    expect(pillVisible({ ...base, order: paid, now: placedAt + LINGER_MS.paid! + 1 })).toBe(false)
    const cancelled = { status: 'Cancelled' }
    expect(pillVisible({ ...base, order: cancelled, now: placedAt + LINGER_MS.cancelled! + 1 })).toBe(false)
  })

  it('counts the linger from when the stage was reached, not from the tap', () => {
    const paid = { status: 'Confirmed', paidAt: iso(1) }
    const stageSince = placedAt + 10 * 60_000
    expect(pillVisible({ ...base, stageSince, order: paid, now: stageSince + 1_000 })).toBe(true)
  })

  it('goes at once when dismissed, and after the follow window whatever happens', () => {
    expect(pillVisible({ ...base, dismissed: true, order: null, now: placedAt })).toBe(false)
    expect(pillVisible({ ...base, order: { status: 'Submitted' }, now: placedAt + FOLLOW_FOR_MS + 1 })).toBe(false)
  })
})

describe('nextCheck', () => {
  it('is the next moment the pill may go', () => {
    const base = { placedAt, stageSince: placedAt + 1_000, dismissed: false, now: placedAt + 2_000 }
    expect(nextCheck({ ...base, order: null })).toBe(placedAt + NOT_FOUND_AFTER_MS)
    expect(nextCheck({ ...base, order: { paidAt: iso(1) } })).toBe(placedAt + 1_000 + LINGER_MS.paid!)
    expect(nextCheck({ ...base, order: { status: 'Submitted' } })).toBe(placedAt + FOLLOW_FOR_MS)
    expect(nextCheck({ ...base, dismissed: true, order: null })).toBeNull()
  })
})

describe('a delivery', () => {
  const delivered = (stage: string): PillOrder => ({ status: 'Confirmed', delivery: { stage } })

  it('says so when it could not be delivered, and does not name the rider for it', () => {
    expect(stageOf(delivered('Failed'))).toBe('notDelivered')
    expect(stageOf(delivered('Returned'))).toBe('notDelivered')
    const failed: PillOrder = { status: 'Confirmed', delivery: { stage: 'Failed', riderName: 'Emam' } }
    expect(noteFor('notDelivered', failed, STAGE_LABEL)).toEqual({ words: PILL_WORDS.notDeliveredNote, rider: null })
  })

  it('names the rider on its way, when the till said who took it', () => {
    const notes = STAGE_LABEL
    const withRider: PillOrder = { status: 'Confirmed', delivery: { stage: 'OnTheWay', riderName: ' Emam ' } }
    expect(noteFor('onTheWay', withRider, notes)).toEqual({ words: PILL_WORDS.onTheWayRiderNote, rider: 'Emam' })
    expect(noteFor('onTheWay', delivered('OnTheWay'), notes).rider).toBeNull()
    expect(words(PILL_WORDS.onTheWayRiderNote, 'en', false).replaceAll('{rider}', 'Emam')).toBe(
      'Emam is on the way to you. Pay them at the door.'
    )
  })

  it('is followed to the door: made, on its way, delivered, before it is paid', () => {
    expect(stageOf(delivered('Waiting'))).toBe('preparing')
    expect(stageOf(delivered('Assigned'))).toBe('preparing')
    expect(stageOf(delivered('OnTheWay'))).toBe('onTheWay')
    expect(stageOf({ ...delivered('Delivered'), paidAt: iso(1) })).toBe('delivered')
    expect(stageOf({ status: 'Cancelled', delivery: { stage: 'Waiting' } })).toBe('cancelled')
  })

  it('stays on the dock while it is out, longer than an order eaten in', () => {
    const order = { ...delivered('OnTheWay'), date: iso(0) }
    expect(
      pillVisible({ placedAt, order, stageSince: placedAt, dismissed: false, now: placedAt + FOLLOW_FOR_MS + 60_000 })
    ).toBe(true)
    expect(LINGER_MS.onTheWay).toBeNull()
  })
})

describe('an order paid ahead online', () => {
  const ahead = (status: string, paid = true, delivery?: PillOrder['delivery']): PillOrder => ({
    status,
    paysOnline: true,
    paidOnlineAt: paid ? iso(60_000) : null,
    delivery,
  })

  it('waits for its payment on the dock, with no clock of its own', () => {
    expect(stageOf(ahead('AwaitingPayment', false))).toBe('awaitingPayment')
    expect(LINGER_MS.awaitingPayment).toBeNull()
    expect(STAGE_ICON.awaitingPayment).toBe('card')
    expect(noteFor('awaitingPayment', ahead('AwaitingPayment', false), STAGE_LABEL).words).toBe(
      STAGE_LABEL.awaitingPayment
    )
  })

  it('says it is paid once it is with the business, and that nothing is owed at the door', () => {
    expect(noteFor('sent', ahead('Submitted'), STAGE_LABEL).words).toBe(PILL_WORDS.paidSentNote)
    const onTheWay = ahead('Confirmed', true, { stage: 'OnTheWay', riderName: 'Emam' })
    expect(noteFor('onTheWay', onTheWay, STAGE_LABEL)).toEqual({
      words: PILL_WORDS.paidOnTheWayRiderNote,
      rider: 'Emam',
    })
    expect(noteFor('onTheWay', ahead('Confirmed', true, { stage: 'OnTheWay' }), STAGE_LABEL).words).toBe(
      PILL_WORDS.paidOnTheWayNote
    )
    expect(words(PILL_WORDS.paidOnTheWayNote, 'en', false)).toContain('nothing to pay at the door')
  })

  it('says the money goes back when it is turned down, and that nothing was taken when it was never paid', () => {
    expect(noteFor('cancelled', ahead('Cancelled'), STAGE_LABEL).words).toBe(PILL_WORDS.paidCancelledNote)
    expect(noteFor('cancelled', ahead('Cancelled', false), STAGE_LABEL).words).toBe(PILL_WORDS.unpaidCancelledNote)
  })
})
