import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { AxiosError } from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import { translate } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { sendReady } from './api/mutations'
import { BOARD_KEY } from './api/queries'
import { createOutbox, type Press, type SendResult } from './outbox'

/**
 * How a send came out. Nothing reached the server, the sign-in is being renewed, or the server
 * could not take it just now (a restart, a busy gateway): it waits. Anything else is the
 * server's no, with its words when it gave any.
 */
export async function judge(send: () => Promise<unknown>): Promise<SendResult> {
  try {
    await send()
    return { kind: 'sent' }
  } catch (error) {
    const status = error instanceof AxiosError ? error.response?.status : undefined
    if (status == null || status === 401 || status === 408 || status === 429 || status >= 500) return { kind: 'wait' }
    const data: unknown = (error as AxiosError).response?.data
    const reason =
      typeof data === 'string' && data.trim()
        ? data
        : data && typeof data === 'object' && 'title' in data && typeof data.title === 'string'
          ? data.title
          : null
    return { kind: 'refused', reason }
  }
}

/** This screen's presses, kept across a reload */
export const kitchenOutbox = createOutbox('ninja-kds-outbox', (press) =>
  judge(() => sendReady(press.orderNumber, press.ready, press.stationId, press.at, press.id))
)

/** Presses the server has taken, with when: laid over until a board fetched after them arrives */
let taken: { press: Press; landedAt: number }[] = []
let snapshot = { waiting: kitchenOutbox.entries(), taken }
const listeners = new Set<() => void>()
const changed = () => {
  snapshot = { waiting: kitchenOutbox.entries(), taken }
  listeners.forEach((listener) => listener())
}
kitchenOutbox.subscribe(changed)
kitchenOutbox.onOutcome((outcome) => {
  if (outcome.refused) return
  const now = Date.now()
  // A board fetched a minute later has it for certain
  taken = [...taken.filter((entry) => now - entry.landedAt < 60_000), { press: outcome.press, landedAt: now }]
  changed()
})
if (typeof window !== 'undefined') window.addEventListener('online', () => void kitchenOutbox.deliver())

/** What the board lays over the server's: unsent presses, and taken ones the board has not caught up with */
export function useKitchenPresses(boardUpdatedAt: number): Press[] {
  const { waiting, taken } = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => snapshot
  )
  return useMemo(
    () => [...taken.filter((entry) => entry.landedAt >= boardUpdatedAt).map((entry) => entry.press), ...waiting],
    [taken, waiting, boardUpdatedAt]
  )
}

/** How many presses the server has not had yet: the header says so while the line is down */
export function useWaitingToSend(): number {
  return useSyncExternalStore(kitchenOutbox.subscribe, () => kitchenOutbox.entries()).length
}

/**
 * Keeps the outbox going, once for the board: a taken press brings a fresh board (what was in
 * flight is dropped, it answered from before the press), and a refused one puts its card back
 * and says why.
 */
export function useKitchenOutbox() {
  const queryClient = useQueryClient()

  useEffect(() => {
    void kitchenOutbox.deliver()
    return kitchenOutbox.onOutcome((outcome) => {
      if (outcome.refused) {
        toast.error(translate('failedToUpdate'), { description: outcome.reason ?? translate('somethingWentWrong') })
      }
      void queryClient
        .cancelQueries({ queryKey: BOARD_KEY })
        .then(() => queryClient.invalidateQueries({ queryKey: BOARD_KEY }))
    })
  }, [queryClient])
}
