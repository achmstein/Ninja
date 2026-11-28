import { useEffect, useRef } from 'react'
import { AxiosError } from 'axios'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toNumber } from '@/lib/money'
import { landSend, sendsFor, useSending } from '@/features/sending/sending'
import { getTicketOptions } from './api/queries'

/**
 * The bill a screen shows: read from the server (quickly while an order sent to it is
 * still to show its lines, else as a fallback to the hub), with the lines charged onto it
 * that the server has not confirmed yet, brought into view as they arrive and dropped as
 * they land. When the bill is gone (discarded, deleted) the cashier is taken back to
 * [backTo].
 */
export function useBill(ticketId: number, backTo: '/' | '/receipts') {
  const navigate = useNavigate()

  // Lines charged onto this bill that the server has not confirmed yet
  // (features/sending): shown faded under the bill's own, in its total, and
  // holding the payment until they are in
  const sends = useSending((s) => s.sends)
  const landed = useSending((s) => s.landed)
  const mySends = sendsFor(sends, ticketId)
  const onTheirWay = mySends.filter((x) => x.status !== 'failed')
  const placedHere = mySends.some((x) => x.status === 'placed')

  const ticketQuery = useQuery({
    ...getTicketOptions({
      path: { id: ticketId },
    }),
    // A discarded or deleted ticket 404s — don't retry that, so the screen
    // learns at once that the bill is gone instead of retrying a dead one
    retry: (count, error) => !(error instanceof AxiosError && error.response?.status === 404) && count < 3,
    // Poll fallback in case the SignalR connection is silently dead; quick
    // while an order the server took is still to show its lines here
    refetchInterval: placedHere ? 700 : 20_000,
  })
  const ticket = ticketQuery.data

  // Lines just charged to this bill sit at its end: brought into view as
  // they arrive, so the cashier sees them breathe and land without scrolling
  const sendingRef = useRef<HTMLDivElement>(null)
  const shownSends = useRef(0)
  useEffect(() => {
    const grew = mySends.length > shownSends.current
    shownSends.current = mySends.length
    if (grew) sendingRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [mySends.length])

  // An order's lines are on the bill: its faded copy goes, the real ones tick
  useEffect(() => {
    if (!ticket) return
    const orderIds = new Set((ticket.lines ?? []).map((l) => toNumber(l.orderId)))
    for (const send of mySends) {
      if (send.status === 'placed' && send.orderId != null && orderIds.has(send.orderId)) {
        landSend(send.requestId, send.orderId)
      }
    }
  }, [ticket, mySends])
  const isLoading = ticketQuery.isLoading
  // Gone: an empty room ticket auto-discarded when its session ended, or any
  // ticket deleted out from under the screen. react-query keeps the last data
  // on error, so a 404 is the only honest signal that the bill no longer exists.
  const ticketGone =
    ticketQuery.isError && ticketQuery.error instanceof AxiosError && ticketQuery.error.response?.status === 404

  // Nothing to do here once the bill is gone — hand the cashier back to the floor
  useEffect(() => {
    if (ticketGone) navigate({ to: backTo })
  }, [ticketGone, navigate, backTo])

  return { ticket, isLoading, ticketGone, mySends, onTheirWay, landed, sendingRef }
}
