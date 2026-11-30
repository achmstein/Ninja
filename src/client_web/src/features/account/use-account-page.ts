import { useQuery } from '@tanstack/react-query'
import { useT } from '@/lib/i18n'
import { useRelativeDate } from '@/lib/relative-date'
import { getMyAccountOptions, getMyTransactionsOptions } from './api/queries'

/**
 * The house tab, as any theme draws it: the balance (more than nothing is owed, less is credit) and
 * what moved it, each move a charge or a payment with what it came from and when, worded. A charge
 * the till posted from a receipt carries that receipt's bill.
 */
export function useAccountPage() {
  const t = useT()
  const when = useRelativeDate()
  const accountQuery = useQuery({ ...getMyAccountOptions(), retry: false })
  const { data: transactions = [], isLoading } = useQuery({
    ...getMyTransactionsOptions({ query: { limit: 50 } }),
    enabled: !accountQuery.isError,
  })

  return {
    loading: accountQuery.isLoading,
    /** Owed when above nothing, credit when below */
    balance: accountQuery.isError ? 0 : Number(accountQuery.data?.balance ?? 0),
    movesLoading: isLoading,
    moves: transactions.map((tx) => {
      const source =
        tx.source === 'posReceipt' && tx.sourceNumber != null
          ? t('posReceipt', { number: tx.sourceNumber })
          : tx.source === 'posCreditNote' && tx.sourceNumber != null
            ? t('posCreditNote', { number: tx.sourceNumber })
            : tx.source === 'posTabPayment' && tx.sourceNumber != null
              ? t('posTabPayment', { number: tx.sourceNumber })
              : tx.description || (tx.recordedBy ? t('byPerson', { name: tx.recordedBy }) : '')
      return {
        id: String(tx.id),
        isCharge: (tx.type ?? '').toLowerCase() === 'charge',
        amount: Math.abs(Number(tx.amount ?? 0)),
        detail: [tx.createdAt && when(tx.createdAt), source].filter(Boolean).join(' · '),
        /** The bill a receipt charge settled: its receipt opens under the move */
        ticketId: tx.ticketId == null ? null : Number(tx.ticketId),
      }
    }),
  }
}

export type AccountPage = ReturnType<typeof useAccountPage>
export type AccountMove = AccountPage['moves'][number]
