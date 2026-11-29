import { matchQuery, QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { allOf, infiniteOf, partOf } from './query-keys'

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

describe('infiniteOf', () => {
  it('is the operation key marked infinite, under the operation and apart from its plain query', () => {
    const key = infiniteOf(getTicketQueryKey({ path: { id: 1 } }))
    expect(key).toEqual([{ _id: 'getTicket', baseURL: 'https://api.test/sales', path: { id: 1 }, _infinite: true }])
    const client = new QueryClient()
    client.setQueryData(key, 'pages')
    client.setQueryData(getTicketQueryKey({ path: { id: 1 } }), 'one')
    const cache = client.getQueryCache()
    expect(cache.getAll()).toHaveLength(2)
    expect(cache.getAll().filter((q) => matchQuery({ queryKey: allOf(getTicketQueryKey) }, q))).toHaveLength(2)
  })
})

describe('partOf', () => {
  it('sits under the operation with the same parameters, apart from its entry', () => {
    const key = partOf(getTicketQueryKey({ path: { id: 1 } }), 'live')
    const client = new QueryClient()
    client.setQueryData(key, 'live')
    client.setQueryData(getTicketQueryKey({ path: { id: 1 } }), 'one')
    client.setQueryData(partOf(getTicketQueryKey({ path: { id: 2 } }), 'live'), 'other')
    const cache = client.getQueryCache()
    expect(cache.getAll()).toHaveLength(3)
    const sameTicket = cache.getAll().filter((q) => matchQuery({ queryKey: getTicketQueryKey({ path: { id: 1 } }) }, q))
    expect(sameTicket.map((q) => q.state.data).sort()).toEqual(['live', 'one'])
  })
})
