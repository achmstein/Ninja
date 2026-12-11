import { serverNow } from '@/lib/server-clock'
import { kitchenOutbox } from './kitchen-outbox'
import { useStation } from './use-station'

/**
 * Ready / Bring back, the one thing the kitchen does. Kept on this screen first and
 * shown at once (kitchen-outbox.ts): a barista with a hot cup in one hand never waits
 * for the line, and a card marked Ready stays off the board through an outage.
 */
export function useReady() {
  const { stationId } = useStation()

  const setReady = (orderNumber: number, ready: boolean) =>
    kitchenOutbox.add({
      id: crypto.randomUUID(),
      orderNumber,
      ready,
      stationId,
      at: new Date(serverNow()).toISOString(),
    })

  return { setReady }
}
