import { toNumber } from '@/lib/money'
import type { ReceiptPayment } from '@/features/receipts/receipt-sheet'
import { ONLINE_TENDER, type TenderName } from '../tenders'

/** Someone on this bill with an account, and what their share comes to. */
export type AccountHolder = { id: string; name: string; subtotal: number }

type Line = {
  customerId?: string | null
  customerName?: string | null
  source?: string | null
  total?: number | string | null
}

type Member = { customerId?: string | null; customerName?: string | null }

/**
 * Everyone a bill can go on, with their share. The people in the room come
 * first: a group splits the time between them however they agree, and
 * someone who ordered nothing still owes their part. Then whoever has lines,
 * with what those come to. A shared table can put Ahmed's items on his tab
 * and Sara's on hers, so the tab is chosen per payment rather than fixed to
 * the ticket. A name the till was simply told carries no account and cannot
 * be charged. The tablet's `settleHolders` is the same.
 */
export function settleHolders(lines: readonly Line[], members: readonly Member[] | null | undefined): AccountHolder[] {
  const holders = new Map<string, AccountHolder>()
  for (const member of members ?? []) {
    if (!member.customerId) continue
    const id = String(member.customerId)
    holders.set(id, { id, name: member.customerName ?? '', subtotal: 0 })
  }
  for (const line of lines) {
    // The room's time is nobody's share: the group splits it as they say
    if (!line.customerId || line.source === 'SessionTime') continue
    const id = String(line.customerId)
    const holder = holders.get(id)
    if (holder) {
      holder.subtotal += toNumber(line.total)
      if (!holder.name && line.customerName) holder.name = line.customerName
    } else {
      holders.set(id, { id, name: line.customerName ?? '', subtotal: toNumber(line.total) })
    }
  }
  return [...holders.values()]
}

/** The rounds the till named nobody for. The room's time is nobody's and never asked about; money off is not a round. */
export const unnamedLines = <L extends Line>(lines: readonly L[]): L[] =>
  lines.filter(
    (line) => !line.customerId && !line.customerName && line.source !== 'SessionTime' && toNumber(line.total) > 0
  )

/**
 * What a tab payment starts from: the person's own items, capped at what is
 * still owed (the common case is "Ahmed's items go on Ahmed's tab"). Never
 * the remainder: someone who ordered nothing owes only the part of the time
 * the group says, and that is typed. Empty for nobody.
 */
export const holderShare = (holder: AccountHolder | null, remaining: number) =>
  holder && holder.subtotal > 0 ? String(+Math.min(holder.subtotal, remaining).toFixed(2)) : ''

/**
 * The payments on the receipt right after a settle: the tenders just taken,
 * then what was taken earlier in parts (as the payments they were), then what
 * guests paid online, which the server adds to the settle itself.
 */
export function settleReceiptPayments(
  sent: readonly { tenderName: TenderName; amount: number; customerName?: string }[],
  partPayments: readonly { tender?: string | null; amount?: number | string | null; payerName?: string | null }[] = [],
  online: readonly { status?: string | null; amount?: number | string | null }[] = []
): ReceiptPayment[] {
  return [
    ...sent.map((p) => ({ tender: p.tenderName, amount: p.amount, customerName: p.customerName })),
    ...partPayments.map((p) => ({
      tender: (p.tender as TenderName) ?? 'Cash',
      amount: toNumber(p.amount),
      customerName: p.payerName ?? undefined,
    })),
    ...online
      .filter((p) => p.status === 'Paid')
      .map((p) => ({ tender: ONLINE_TENDER.name, amount: toNumber(p.amount) })),
  ]
}

/** What makes a settle the same settle when it is sent again: its payments */
export const settleSignature = (list: readonly { tenderValue: number; amount: number; customerId?: string }[]) =>
  JSON.stringify(list.map((p) => [p.tenderValue, p.amount, p.customerId ?? null]))
