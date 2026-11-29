// @vitest-environment jsdom
import { API, renderWithQuery, server } from '@/test/render'
import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { TicketDetail } from '@ninja/api/sales/types.gen'
import { RefundDialog } from './refund-dialog'

// A settled bill: two coffees at 50 and a cake at 80, a 12% service on top (total 268.80 of 240)
const ticket = {
  id: 7,
  receiptNumber: 41,
  subtotal: 240,
  total: 268.8,
  refundedTotal: 0,
  refunds: [],
  payments: [{ tender: 'Cash', amount: 268.8 }],
  lines: [
    { id: 1, description: { en: 'Coffee' }, qty: 2, unitPrice: 50, total: 100 },
    { id: 2, description: { en: 'Cake' }, qty: 1, unitPrice: 80, total: 80 },
    { id: 3, description: { en: 'Tea' }, qty: 1, unitPrice: 60, total: 60 },
  ],
} as unknown as TicketDetail

type Sent = { body: unknown; requestId: string | null }

/** The refunds endpoint, answering as Sales.API does; what each call sent is kept */
function refundsEndpoint() {
  const sent: Sent[] = []
  server.use(
    http.post(`${API}/api/tickets/:id/refunds`, async ({ request }) => {
      sent.push({ body: await request.json(), requestId: request.headers.get('x-requestid') })
      return HttpResponse.json({ number: 3, amount: 112 })
    })
  )
  return sent
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())

describe('the refund dialog', () => {
  it('sends the lines picked, the reason and the drawer, once, and closes', async () => {
    const sent = refundsEndpoint()
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<RefundDialog ticket={ticket} open onOpenChange={onOpenChange} />)

    // Both coffees back: 100 of the menu, 112 paid with the service
    const [coffeePlus] = screen.getAllByRole('button', { name: '+' })
    await user.click(coffeePlus)
    await user.click(coffeePlus)
    const confirm = screen.getByRole('button', { name: /Refund .*112/ })
    // No reason, no refund: it is the audit trail
    expect((confirm as HTMLButtonElement).disabled).toBe(true)

    await user.type(screen.getByLabelText('Reason'), 'Spilt')
    await user.click(confirm)

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(sent).toHaveLength(1)
    expect(sent[0].body).toEqual({
      lines: [{ lineId: 1, qty: 2 }],
      reason: 'Spilt',
      tender: 0,
      customerId: null,
      customerName: null,
    })
    // A retry on the business's Wi-Fi must not be a second refund
    expect(sent[0].requestId).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('gives back exactly what is left when everything is picked, not the sum of rounded lines', async () => {
    refundsEndpoint()
    const user = userEvent.setup()
    renderWithQuery(<RefundDialog ticket={ticket} open onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Refund everything' }))

    expect(screen.getByRole('button', { name: /Refund .*268\.8/ })).toBeTruthy()
  })

  it('stays open and sends nothing more when the server refuses', async () => {
    server.use(
      http.post(`${API}/api/tickets/:id/refunds`, () =>
        HttpResponse.json({ code: 'ticket.not_settled' }, { status: 409 })
      )
    )
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<RefundDialog ticket={ticket} open onOpenChange={onOpenChange} />)

    await user.click(screen.getByRole('button', { name: 'Refund everything' }))
    await user.type(screen.getByLabelText('Reason'), 'Wrong bill')
    const confirm = screen.getByRole('button', { name: /Refund .*268\.8/ })
    await user.click(confirm)

    await waitFor(() => expect((confirm as HTMLButtonElement).disabled).toBe(false))
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })
})
