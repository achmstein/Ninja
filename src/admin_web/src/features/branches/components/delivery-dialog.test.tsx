// @vitest-environment jsdom
import { renderWithQuery, server } from '@/test/render'
import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { BranchResponse } from '@ninja/api/tenant'
import { DeliveryDialog } from './delivery-dialog'

// A branch that delivers within 3 km for a fee of 20, with no minimum and no area drawn
const branch = {
  id: 4,
  name: { en: 'Zamalek' },
  address: '26th of July St',
  phone: null,
  taxNumber: null,
  receiptFooter: null,
  isActive: true,
  displayOrder: 1,
  dayStartTime: '06:00',
  latitude: 30.06,
  longitude: 31.22,
  isDeliveryEnabled: true,
  deliveryRadiusKm: 3,
  deliveryFee: 20,
  deliveryMinimumOrder: 0,
  deliveryArea: null,
} as unknown as BranchResponse

/** The branch endpoint: what each save sent */
function branchEndpoint() {
  const sent: Record<string, unknown>[] = []
  server.use(
    http.put('/api/branches/:id', async ({ request }) => {
      sent.push((await request.json()) as Record<string, unknown>)
      return new HttpResponse(null, { status: 204 })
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

describe('the delivery settings', () => {
  it('saves the amounts as numbers, the decimal comma read as a point, and closes', async () => {
    const sent = branchEndpoint()
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<DeliveryDialog branch={branch} onOpenChange={onOpenChange} />)

    const minimum = screen.getByLabelText(/Minimum/i)
    await user.clear(minimum)
    await user.type(minimum, '150')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({ deliveryRadiusKm: 3, deliveryFee: 20, deliveryMinimumOrder: 150 })
    // The rest of the branch goes back as it was
    expect(sent[0]).toMatchObject({ name: { en: 'Zamalek' }, dayStartTime: '06:00', isActive: true })
  })

  it('says what is wrong once Save is tried, and sends nothing', async () => {
    const sent = branchEndpoint()
    const user = userEvent.setup()
    renderWithQuery(<DeliveryDialog branch={branch} onOpenChange={vi.fn()} />)

    const radius = screen.getByLabelText('Delivers within (km)')
    await user.clear(radius)
    await user.type(radius, '250')
    expect(screen.queryByText('Between 0 and 100 km')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Between 0 and 100 km')).toBeTruthy()
    expect(sent).toHaveLength(0)
  })

  it('asks once more before a delivering branch loses its radius, then saves', async () => {
    const sent = branchEndpoint()
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<DeliveryDialog branch={branch} onOpenChange={onOpenChange} />)

    await user.clear(screen.getByLabelText('Delivers within (km)'))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const stop = await screen.findByRole('button', { name: 'Save and stop delivering' })
    expect(sent).toHaveLength(0)
    await user.click(stop)

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(sent[0]).toMatchObject({ deliveryRadiusKm: 0 })
  })
})
