// @vitest-environment jsdom
import { renderWithQuery, server } from '@/test/render'
import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PayView } from '@ninja/api/sales'
import { PaySheet } from './pay-sheet'

// A customer at the table, signed in with an account that has no name yet (Apple can give none)
vi.mock('react-oidc-context', () => ({ useAuth: () => ({ isAuthenticated: true, user: { profile: {} } }) }))

// Two rounds on the bill: the guest's coffee (60) and someone else's cake (90); nothing paid yet
const bill: PayView = {
  ticketId: 7,
  placeId: 3,
  locationName: { en: 'Table 3' },
  status: 'Open',
  lines: [
    { id: 1, description: { en: 'Coffee' }, details: null, qty: 1, total: 60, share: 60, claimed: false, isMine: true },
    { id: 2, description: { en: 'Cake' }, details: null, qty: 1, total: 90, share: 90, claimed: false, isMine: false },
  ],
  subtotal: 150,
  discount: 0,
  serviceCharge: 0,
  vat: 0,
  total: 150,
  paid: 0,
  held: 0,
  remaining: 150,
  shares: [],
  people: 2,
  options: {
    ready: true,
    currency: 'EGP',
    feeMode: 'Business',
    feePercent: 0,
    feeFixed: 0,
    allowItems: true,
    allowEqual: false,
    allowCustom: false,
    card: true,
    wallet: false,
    applePay: false,
  },
  canPay: true,
  why: null,
}

/** The bill endpoint: the bill on GET; a started payment on POST (or a refusal), what was sent kept */
function payEndpoint(refuse = false) {
  const sent: unknown[] = []
  server.use(
    http.get('/api/sales/payments/tickets/:ticketId', () => HttpResponse.json(bill)),
    http.post('/api/sales/payments/tickets/:ticketId', async ({ request }) => {
      sent.push(await request.json())
      return refuse
        ? HttpResponse.json({ detail: 'Someone is paying this bill right now' }, { status: 409 })
        : HttpResponse.json({ key: 'k1', checkoutUrl: 'https://pay.test/k1', amount: 60, fee: 0, charged: 60 })
    })
  )
  return sent
}

const assign = vi.fn()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  // The provider's checkout is a page of its own: where the sheet sends the guest is what counts
  Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, assign } })
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  assign.mockClear()
})
afterAll(() => server.close())

describe('the pay sheet', () => {
  it('pays the whole of what is left and sends the guest to the checkout', async () => {
    const sent = payEndpoint()
    const user = userEvent.setup()
    renderWithQuery(<PaySheet source={{ ticketId: 7 }} start='full' open onOpenChange={vi.fn()} />)

    await user.click(await screen.findByRole('button', { name: /Pay .*150/ }))

    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://pay.test/k1'))
    expect(sent).toEqual([
      { mode: 0, lineIds: null, parts: null, of: null, amount: null, payerName: null, payerPhone: null },
    ])
  })

  it("pays the guest's own items, picked to start with, under the name they give", async () => {
    const sent = payEndpoint()
    const user = userEvent.setup()
    renderWithQuery(<PaySheet source={{ ticketId: 7 }} start='split' open onOpenChange={vi.fn()} />)

    await user.type(await screen.findByRole('textbox', { name: /^Your name/ }), 'Mona')
    await user.click(screen.getByRole('button', { name: /Pay .*60/ }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toEqual({
      mode: 1,
      lineIds: [1],
      parts: null,
      of: null,
      amount: null,
      payerName: 'Mona',
      payerPhone: null,
    })
  })

  it("says the server's reason when it will not start the payment, and stays", async () => {
    payEndpoint(true)
    const user = userEvent.setup()
    renderWithQuery(<PaySheet source={{ ticketId: 7 }} start='full' open onOpenChange={vi.fn()} />)

    await user.click(await screen.findByRole('button', { name: /Pay .*150/ }))

    expect(await screen.findByText('Someone is paying this bill right now')).toBeTruthy()
    expect(assign).not.toHaveBeenCalled()
  })
})
