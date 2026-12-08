import { describe, expect, it } from 'vitest'
import { onItsWay, orderNeed, shownPage, type OrderFacts } from './order-flow'

// A signed-in customer with a proved number, collecting: nothing stands between them and Send
const ready: OrderFacts = {
  canOrder: true,
  tablesOnly: false,
  needsAccount: false,
  pretendIn: false,
  delivery: { active: false, ready: false, waitsOnSignIn: false },
  accountRead: true,
  mustProve: false,
  lacksDetails: false,
}
const guest: OrderFacts = { ...ready, needsAccount: true, accountRead: false }

describe('orderNeed', () => {
  it('a signed-in customer with nothing missing can send', () => {
    expect(orderNeed(ready)).toBe('send')
  })

  it('a branch that cannot be ordered from has no foot', () => {
    expect(orderNeed({ ...ready, canOrder: false })).toBe('none')
  })

  it('a tables-only branch asks for the table’s code', () => {
    expect(orderNeed({ ...guest, tablesOnly: true })).toBe('table')
  })

  it('a guest is asked to sign in', () => {
    expect(orderNeed(guest)).toBe('signIn')
  })

  it('a delivery with no door yet says so before anyone is asked who they are', () => {
    expect(orderNeed({ ...guest, delivery: { active: true, ready: false, waitsOnSignIn: false } })).toBe('delivery')
  })

  it('a delivery that only waits on signing in asks for that', () => {
    expect(orderNeed({ ...guest, delivery: { active: true, ready: false, waitsOnSignIn: true } })).toBe('signIn')
  })

  it('in by Google or Apple, the number is proved before the order goes', () => {
    expect(orderNeed({ ...ready, mustProve: true })).toBe('prove')
  })

  it('just signed in, the account not read yet: the order waits rather than going unproved', () => {
    expect(orderNeed({ ...ready, accountRead: false })).toBe('account')
  })

  it('a name Apple did not give is asked at the foot, after the number is proved', () => {
    expect(orderNeed({ ...ready, lacksDetails: true })).toBe('details')
    expect(orderNeed({ ...ready, lacksDetails: true, mustProve: true })).toBe('prove')
  })

  it('the preview’s pretend sign-in counts, a delivery included', () => {
    const pretend = { ...guest, pretendIn: true, delivery: { active: true, ready: false, waitsOnSignIn: true } }
    expect(orderNeed(pretend)).toBe('send')
    expect(orderNeed({ ...pretend, mustProve: true })).toBe('prove')
  })
})

describe('shownPage', () => {
  it('the sign-in page gives way to the order once signed in', () => {
    expect(shownPage('signIn', 'signIn')).toBe('signIn')
    expect(shownPage('signIn', 'account')).toBe('order')
  })

  it('the prove page gives way once the number is proved', () => {
    expect(shownPage('prove', 'prove')).toBe('prove')
    expect(shownPage('prove', 'send')).toBe('order')
  })
})

describe('an order on its way', () => {
  it('goes by itself when nothing is owed', () => {
    expect(onItsWay('send')).toBe('send')
  })

  it('waits for the account to be read, then proves the number first', () => {
    expect(onItsWay('account')).toBe('wait')
    expect(onItsWay('prove')).toBe('prove')
  })

  it('stops for what only the customer can give', () => {
    expect(onItsWay('details')).toBe('stop')
    expect(onItsWay('delivery')).toBe('stop')
    expect(onItsWay('signIn')).toBe('stop')
  })
})
