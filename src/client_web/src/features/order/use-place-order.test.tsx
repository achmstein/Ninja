// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { server } from '@/test/render'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCart, type CartLine } from './cart'
import { usePlaceOrder } from './use-place-order'

// A signed-in customer at the table they scanned, with a complete profile; the gates, the delivery and
// paying ahead are other flows' tests, so here they stand aside
const table = { kind: 'place', placeId: 3, placeKind: 2, name: { en: 'Table 3' }, sessionId: null } as const
vi.mock('react-oidc-context', () => ({
  useAuth: () => ({ isAuthenticated: true, user: { profile: { sub: 'u1', name: 'Mona' } } }),
}))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@/features/delivery/order-destination', () => ({ useOrderDestination: () => table }))
vi.mock('@/features/delivery/delivery', () => ({ useDelivery: () => ({ active: false, ready: true, address: null }) }))
vi.mock('@/features/pay/pay-ahead', () => ({ usePayAhead: () => ({ online: false }) }))
vi.mock('@/features/places/use-branch-switch', () => ({ useOrderFollowsAddress: () => {} }))
vi.mock('@/stores/place-store', () => ({ useActivePlace: () => null, useActivePlaceConfirmed: () => true }))
vi.mock('@/lib/branch', () => ({ useSelectedBranch: () => undefined }))
vi.mock('@/features/auth/components/profile-gate', () => ({
  useProfileGate: () => ({ ensureProfileComplete: async () => true, profileGateDialog: null }),
}))
vi.mock('@/features/auth/components/guest-gate', () => ({
  useGuestGate: () => ({ ensureGuestDetails: async () => null, guestGateDialog: null }),
}))
vi.mock('@/features/auth/components/phone-gate', () => ({
  phoneAccountOn: () => false,
  usePhoneGate: () => ({ signInByPhone: vi.fn(), phoneGateDialog: null }),
}))
const said = vi.hoisted(() => ({ info: vi.fn(), error: vi.fn(), success: vi.fn() }))
vi.mock('@/lib/toast', () => ({ toast: said }))

const coffee: CartLine = { productId: 11, nameEn: 'Coffee', nameAr: 'قهوة', price: 50, quantity: 2, customizations: [] }

type Sent = {
  body: { items?: { productId: number; quantity: number }[]; placeId?: number | null }
  requestId: string | null
}

/** The orders endpoint answering each call in turn with the given statuses (the last one repeats) */
function ordersEndpoint(...statuses: number[]) {
  const sent: Sent[] = []
  server.use(
    http.post('/api/orders', async ({ request }) => {
      sent.push({ body: (await request.json()) as Sent['body'], requestId: request.headers.get('x-requestid') })
      const status = statuses[Math.min(sent.length, statuses.length) - 1]
      return status === 200
        ? HttpResponse.json({ orderId: 90 })
        : HttpResponse.json({ code: 'order.failed' }, { status })
    }),
    http.get('/api/orders/*', () => HttpResponse.json([]))
  )
  return sent
}

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  localStorage.clear()
  useCart.setState({ lines: [coffee] })
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  Object.values(said).forEach((f) => f.mockClear())
})
afterAll(() => server.close())

describe('placing an order', () => {
  it('sends the cart for the table once, then clears it', async () => {
    const sent = ordersEndpoint(200)
    const { result } = renderHook(() => usePlaceOrder(), { wrapper })

    await act(async () => expect(await result.current.submit()).toBe(true))

    await waitFor(() => expect(useCart.getState().lines).toEqual([]))
    expect(sent).toHaveLength(1)
    expect(sent[0].body.placeId).toBe(3)
    expect(sent[0].body.items).toEqual([expect.objectContaining({ productId: 11, quantity: 2 })])
    expect(sent[0].requestId).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('sends a failed order again as the same request, so the server never makes it twice', async () => {
    const sent = ordersEndpoint(500, 200)
    const { result } = renderHook(() => usePlaceOrder(), { wrapper })

    await act(async () => void (await result.current.submit()))
    await waitFor(() => expect(said.error).toHaveBeenCalled())
    // The order stays in the cart to try again
    expect(useCart.getState().lines).toHaveLength(1)

    await act(async () => void (await result.current.submit()))
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent[1].requestId).toBe(sent[0].requestId)
    await waitFor(() => expect(useCart.getState().lines).toEqual([]))
  })

  it('keeps the request id through a reload while the answer never came', async () => {
    const sent = ordersEndpoint(500)
    const first = renderHook(() => usePlaceOrder(), { wrapper })
    await act(async () => void (await first.result.current.submit()))
    await waitFor(() => expect(sent).toHaveLength(1))
    first.unmount()

    // The page is opened again: the same order goes as the same request
    const again = renderHook(() => usePlaceOrder(), { wrapper })
    await act(async () => void (await again.result.current.submit()))
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent[1].requestId).toBe(sent[0].requestId)
  })

  it('says the last order is still waiting, not a failure, when the till has not taken it yet', async () => {
    ordersEndpoint(409)
    const { result } = renderHook(() => usePlaceOrder(), { wrapper })

    await act(async () => void (await result.current.submit()))

    await waitFor(() =>
      expect(said.info).toHaveBeenCalledWith(expect.stringMatching(/^Your last order is still waiting/))
    )
    expect(said.error).not.toHaveBeenCalled()
    expect(useCart.getState().lines).toHaveLength(1)
  })
})
