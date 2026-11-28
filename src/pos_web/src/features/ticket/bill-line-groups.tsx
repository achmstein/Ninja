import { User } from 'lucide-react'
import type { TicketLineView } from '@ninja/api/sales'
import { useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import type { CardCustomer } from '@/features/customer/customer-card'
import { LineRow, mergeIdenticalLines } from './bill-lines'
import type { PersonGroup } from './model/bill'

/**
 * The bill's lines: one plain list when nobody was named, else one heading per person
 * with its own subtotal, so the cashier can read (and split) who owes what. Lines
 * nobody was named for stay together under the place's own heading ([location]).
 * While choosing, the rounds come back apart, since lines move one by one.
 */
export function BillLineGroups({
  groups,
  choosing,
  selectedIds,
  onToggle,
  landed,
  location,
  onOpenCard,
}: {
  groups: PersonGroup<TicketLineView>[]
  choosing: boolean
  selectedIds: ReadonlySet<number>
  onToggle: (lineId: number) => void
  /** Orders whose lines just landed from the sending queue */
  landed: number[]
  location: string
  onOpenCard: (customer: CardCustomer) => void
}) {
  const t = useT()
  const money = useMoney()

  const rows = (lines: TicketLineView[]) =>
    (choosing ? lines : mergeIdenticalLines(lines)).map((line) => (
      <LineRow
        key={String(line.id)}
        line={line}
        selecting={choosing}
        selected={selectedIds.has(toNumber(line.id))}
        onToggle={() => onToggle(toNumber(line.id))}
        landed={landed.includes(toNumber(line.orderId))}
      />
    ))

  if (groups.length === 1 && groups[0].key === null) {
    return <div className='flex flex-col divide-y'>{rows(groups[0].lines)}</div>
  }

  return (
    <div className='flex flex-col gap-4'>
      {groups.map((group) => (
        <div key={group.key ?? '__unattributed__'}>
          <div className='bg-muted/50 flex items-center justify-between gap-2 rounded-lg px-3 py-2'>
            {group.lines[0]?.customerId ? (
              /* An account holder: tap the name for their card */
              <button
                type='button'
                className='type-heading flex min-w-0 items-center gap-2 underline-offset-4 hover:underline'
                onClick={() => onOpenCard({ id: String(group.lines[0].customerId), name: group.name ?? '' })}
              >
                <User className='size-4 shrink-0' />
                <span className='truncate'>{group.name ?? t('guest')}</span>
              </button>
            ) : (
              <span className='type-heading flex min-w-0 items-center gap-2'>
                <User className='size-4 shrink-0' />
                <span className='truncate'>{group.name ?? (group.key ? t('guest') : location)}</span>
              </span>
            )}
            <span className='shrink-0 tabular-nums'>{money(group.total)}</span>
          </div>
          <div className='flex flex-col divide-y'>{rows(group.lines)}</div>
        </div>
      ))}
    </div>
  )
}
