import type { ReactNode } from 'react'
import axios from 'axios'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { registerApiClient } from '@ninja/api/runtime'

/** The generated clients send to the page's own origin (the BFF), as on the till; msw answers there */
export const API = ''

registerApiClient(axios.create())

/**
 * The server for one test file: each test adds the answers it needs (server.use). The brand is
 * not there, so the till runs on its defaults (English, the default currency, no modules)
 */
export const server = setupServer(http.get('/api/tenant', () => new HttpResponse(null, { status: 404 })))

/** A component as the till draws it: its own query cache, nothing retried, so a failure shows at once */
export function renderWithQuery(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return { queryClient, ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>) }
}
