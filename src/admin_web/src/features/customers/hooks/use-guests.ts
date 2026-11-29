import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { infiniteOf } from '@ninja/web-core/query-keys'
import { getGuests } from '../api/mutations'
import { getGuestsQueryKey } from '../api/queries'
import { GUESTS_PAGE } from '../index-parts'

/**
 * Guests (who ordered without an account), a page at a time, for a search or all of them:
 * Ordering folds their orders into one row per phone number, most recent first
 */
export function useGuests(query: string, enabled: boolean) {
  const search = query || undefined
  const guests = useInfiniteQuery({
    queryKey: infiniteOf(getGuestsQueryKey({ query: { search } })),
    queryFn: async ({ pageParam }) => {
      const { data } = await getGuests({
        query: { pageIndex: pageParam, pageSize: GUESTS_PAGE, search },
        throwOnError: true,
      })
      return data
    },
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNextPage ? Number(last.pageIndex ?? 0) + 1 : undefined),
    enabled,
  })
  const rows = useMemo(() => guests.data?.pages.flatMap((page) => page.items ?? []) ?? [], [guests.data])
  return { guests, rows }
}
