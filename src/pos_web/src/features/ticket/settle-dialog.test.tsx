// @vitest-environment jsdom
import { renderWithQuery, server } from '@/test/render'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { TicketDetail } from '@ninja/api/sales/types.gen'
import { SettleDialog } from './settle-dialog'

// The drawer hangs off a printer this machine does not have; whether it was asked to open is what counts
const drawer = vi.hoisted(() => vi.fn())
vi.mock('@/features/printing/print-sheets', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/printing/print-sheets')>()),
  openCashDrawer: drawer,
}))

// An open bill of 268.80: two coffees and a cake, a 12% service on top
const ticket = {
  id: 7,
  status: 'Open',
  subtotal: 240,
  total: 268.8,
  partPaid: 0,
  lines: [
    { id: 1, description: { en: 'Coffee' }, qty: 2, unitPrice: 50, total: 100 },
    { id: 2, description: { en: 'Cake' }, qty: 1, unitPrice: 80, total: 140 },
  ],
} as unknown as TicketDetail

type Sent = { body: unknown; requestId: string | null }

/** The settle endpoint, answering as Sales.API does (or refusing with `status`); what each call sent is kept */
function settleEndpoint(status = 200) {
  const sent: Sent[] = []
  server.use(
    http.post('/api/tickets/:id/settle', async ({ request }) => {
      sent.push({ body: await request.json(), requestId: request.headers.get('x-requestid') })
      return status === 200
        ? HttpResponse.json({ receiptNumber: 52, change: 0 })
        : HttpResponse.json({ code: 'ticket.changed' }, { status })
    })
  )
  return sent
}

/** The one button at the foot, whatever it says now */
const footButton = (name: RegExp) => screen.getByRole('button', { name })

/** Types on the keypad (it is drawn twice, for narrow and wide screens: the first does) */
async function typeOnKeypad(user: ReturnType<typeof userEvent.setup>, digits: string) {
  for (const d of digits) await user.click(screen.getAllByRole('button', { name: d })[0])
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  drawer.mockClear()
})
afterAll(() => server.close())

describe('the settle dialog', () => {
  it('takes all that is left in cash with one tap, opens the drawer and shows the receipt', async () => {
    const sent = settleEndpoint()
    const onSettled = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<SettleDialog ticket={ticket} open onOpenChange={vi.fn()} onSettled={onSettled} />)

    await user.click(footButton(/Take Cash.*268\.80/))

    await screen.findByText('Ticket settled')
    expect(screen.getByText('Receipt #52')).toBeTruthy()
    expect(sent).toHaveLength(1)
    expect(sent[0].body).toEqual({
      payments: [{ tender: 0, amount: 268.8, customerId: null, customerName: null }],
    })
    expect(sent[0].requestId).toMatch(/^[0-9a-f-]{36}$/)
    expect(onSettled).toHaveBeenCalledWith(expect.objectContaining({ receiptNumber: 52 }))
    expect(drawer).toHaveBeenCalledTimes(1)
  })

  it('splits a bill: part on card, the rest in cash, sent together in one settle', async () => {
    const sent = settleEndpoint()
    const user = userEvent.setup()
    renderWithQuery(<SettleDialog ticket={ticket} open onOpenChange={vi.fn()} />)

    await user.click(screen.getAllByRole('button', { name: 'Card' })[0])
    await typeOnKeypad(user, '100')
    await user.click(footButton(/Add Card.*100/))
    // Nothing is sent until the bill is paid in full
    expect(sent).toHaveLength(0)

    await user.click(screen.getAllByRole('button', { name: 'Cash' })[0])
    await user.click(footButton(/Take Cash.*168\.80/))

    await screen.findByText('Ticket settled')
    expect(sent[0].body).toEqual({
      payments: [
        { tender: 1, amount: 100, customerId: null, customerName: null },
        { tender: 0, amount: 168.8, customerId: null, customerName: null },
      ],
    })
  })

  it('keeps the bill open when the server refuses, and a retry is the same command', async () => {
    const sent = settleEndpoint(409)
    const user = userEvent.setup()
    renderWithQuery(<SettleDialog ticket={ticket} open onOpenChange={vi.fn()} />)

    await user.click(screen.getAllByRole('button', { name: 'Card' })[0])
    await user.click(footButton(/Take Card.*268\.80/))
    await waitFor(() => expect(sent).toHaveLength(1))
    await waitFor(() => expect((footButton(/Settle|Take|Add/) as HTMLButtonElement).disabled).toBe(false))
    expect(screen.queryByText('Ticket settled')).toBeNull()

    await user.click(footButton(/Settle|Take|Add/))
    await waitFor(() => expect(sent).toHaveLength(2))
    // The same payments: the same request id, so a settle that did land is not taken twice
    expect(sent[1].requestId).toBe(sent[0].requestId)
    expect(drawer).not.toHaveBeenCalled()
    expect(within(document.body).queryByText('Ticket settled')).toBeNull()
  })
})
