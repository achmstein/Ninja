import type { ReactNode } from 'react'
import axios from 'axios'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { registerApiClient } from '@ninja/api/runtime'
import { useLanguage } from '@/lib/i18n'

registerApiClient(axios.create())

// What jsdom leaves out and the motion and layout code asks for: no reduced motion, no sizes
if (typeof window !== 'undefined') {
  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
  class Quiet {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  window.ResizeObserver ??= Quiet as unknown as typeof ResizeObserver
  window.IntersectionObserver ??= Quiet as unknown as typeof IntersectionObserver
}

/**
 * The server for one test file, at the page's own origin as in the app: each test adds the answers it
 * needs (server.use). The brand is not there, so the site runs on its defaults (no modules)
 */
export const server = setupServer(http.get('/api/tenant', () => new HttpResponse(null, { status: 404 })))

// The site opens in Arabic until the business says otherwise; the tests read it in English
useLanguage.setState({ language: 'en' })

/** A component as the site draws it: its own query cache, nothing retried, so a failure shows at once */
export function renderWithQuery(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return { queryClient, ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>) }
}
