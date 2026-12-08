/**
 * What an order still needs before it can go, decided in one place. The sheet's foot shows it, its
 * button acts on it, and an order on its way (the customer pressed, then was sent off to sign in or to
 * prove a number) carries on from it when they are back. Nothing else decides what comes next.
 */
export type OrderNeed =
  /** Cannot be ordered here at all: no foot */
  | 'none'
  /** This branch takes orders at its tables only: the table's code */
  | 'table'
  /** A delivery short of something that is the order's own: no door yet, too far, too little */
  | 'delivery'
  /** An account: this business's orders need one, or its deliveries do */
  | 'signIn'
  /** Signed in, the account not read yet: an order on its way waits for it */
  | 'account'
  /** In by Google or Apple, the number not yet shown to be theirs by a code */
  | 'prove'
  /** The account lacks a name (Apple gives none) or a number: asked at the foot */
  | 'details'
  /** Nothing: it can be sent */
  | 'send'

export type OrderFacts = {
  canOrder: boolean
  /** Orders are taken at the tables only */
  tablesOnly: boolean
  /** The order needs an account and the customer has none here (see needsSignIn) */
  needsAccount: boolean
  /** The preview's pretend sign-in: counts as an account, though nothing is signed in */
  pretendIn: boolean
  delivery: { active: boolean; ready: boolean; waitsOnSignIn: boolean }
  /** The account's profile has been read */
  accountRead: boolean
  /** A code can be sent here, and none has shown the number is theirs */
  mustProve: boolean
  /** A name or a number is missing and asked for at the foot */
  lacksDetails: boolean
}

export function orderNeed(facts: OrderFacts): OrderNeed {
  if (!facts.canOrder) return 'none'
  if (facts.tablesOnly) return 'table'
  const { delivery } = facts
  // One thing at a time, the order's own first: a delivery with no door yet, or one the branch cannot
  // take, says so before anyone is asked who they are
  if (delivery.active && !delivery.ready && !delivery.waitsOnSignIn) return 'delivery'
  if (facts.needsAccount && !facts.pretendIn) return 'signIn'
  // Signed in for real, and the delivery still says it waits on that: its own state has not caught up
  if (delivery.active && !delivery.ready && !facts.pretendIn) return 'delivery'
  if (facts.mustProve) return 'prove'
  if (!facts.accountRead && !facts.pretendIn) return 'account'
  if (facts.lacksDetails) return 'details'
  return 'send'
}

/** The pages of the sheet that belong to getting an order sent */
export type FlowPage = 'order' | 'signIn' | 'prove'

/** A page is shown only while the order needs it: signed in, or the number proved, the order is back */
export function shownPage(page: FlowPage, need: OrderNeed): FlowPage {
  if (page === 'signIn' && need === 'signIn') return 'signIn'
  if (page === 'prove' && need === 'prove') return 'prove'
  return 'order'
}

/**
 * An order on its way, back on its page: what happens by itself. It waits while the account is read,
 * turns to proving the number where that is owed, goes when nothing is, and otherwise stops for the
 * customer (something to fill in, an address to choose): their own press takes it from there.
 */
export function onItsWay(need: OrderNeed): 'wait' | 'prove' | 'send' | 'stop' {
  if (need === 'account') return 'wait'
  if (need === 'prove') return 'prove'
  if (need === 'send') return 'send'
  return 'stop'
}
