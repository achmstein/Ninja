import { setOrderReady, setOrderStationReady } from '@ninja/api/ordering/sdk.gen'

/**
 * Ready / Bring back: for this station's part on a station's screen, for the
 * whole order on the pass. The request id is the press's own (kitchen-outbox.ts),
 * the same on every try, so a press sent again after an outage is a no-op if the
 * server already has it; `at` is when it was pressed.
 */
export async function sendReady(
  orderNumber: number,
  ready: boolean,
  stationId: number | null,
  at: string,
  requestId: string
) {
  const common = {
    body: { ready, at },
    headers: { 'x-requestid': requestId },
    throwOnError: true,
  } as const
  if (stationId != null) {
    await setOrderStationReady({ ...common, path: { orderId: orderNumber, stationId } })
  } else {
    await setOrderReady({ ...common, path: { orderId: orderNumber } })
  }
}
