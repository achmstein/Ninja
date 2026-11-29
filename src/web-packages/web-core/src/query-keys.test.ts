import { matchQuery, QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { allOf } from './query-keys'

// Shaped like a generated builder: options required, copied into the key when given
const getTicketQueryKey = (options: { path: { id: number }; baseURL?: string }) =>
  [
    {
      _id: 'getTicket',
      baseURL: options.baseURL ?? 'https://api.test/sales',
      ...(options.path ? { path: options.path } : {}),
    },
  ] as const

describe('allOf', () => {
  it('is the operation and its service, whatever the parameters', () => {
    expect(allOf(getTicketQueryKey)).toEqual([{ _id: 'getTicket', baseURL: 'https://api.test/sales' }])
  })

  it('matches every query of the operation and no other', () => {
    const client = new QueryClient()
    const cache = client.getQueryCache()
    client.setQueryData(getTicketQueryKey({ path: { id: 1 } }), 1)
    client.setQueryData(getTicketQueryKey({ path: { id: 2 } }), 2)
    client.setQueryData([{ _id: 'getOpenTickets', baseURL: 'https://api.test/sales' }], 3)
    const matched = cache.getAll().filter((q) => matchQuery({ queryKey: allOf(getTicketQueryKey) }, q))
    expect(matched.map((q) => q.state.data).sort()).toEqual([1, 2])
  })
})
