import { AxiosError } from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { StayViewModel } from '@ninja/api/spaces'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { TICKET_TYPE_COUNTER, TICKET_TYPE_TABLE } from '@/lib/ticket-types'
import { toast } from '@/lib/toast'
import { stayRoster } from '@/features/places/status'
import { useStayActions } from '@/features/places/use-places'
import type { SaleCustomer } from '@/features/sale/cart'
import {
  assignOrderCustomerMutation,
  assignTicketLinesCustomerMutation,
  moveTicketLinesMutation,
} from './api/mutations'
import { getOpenTicketsQueryKey, getTicketQueryKey } from './api/queries'
import type { MoveTarget } from './move-target-dialog'

/**
 * What the bill does to chosen lines: move them to another bill (or a new one), and
 * name who they were for. The screen says what happens around it: [onMoved] once the
 * lines are on their new bill (which the screen then shows), [onAssigned] once the
 * customer is named.
 */
export function useBillMoves({
  ticketId,
  stay,
  onMoved,
  onAssigned,
}: {
  ticketId: number
  stay: StayViewModel | undefined
  onMoved: () => void
  onAssigned: () => void
}) {
  const t = useT()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const stayActions = useStayActions()

  const moveLines = useMutation({
    ...moveTicketLinesMutation(),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: allOf(getTicketQueryKey) })
      queryClient.invalidateQueries({ queryKey: getOpenTicketsQueryKey() })
      toast.success(t('linesMoved'))
      onMoved()
      navigate({
        to: '/ticket/$ticketId',
        params: { ticketId: String(result.ticketId) },
      })
    },
  })

  // Where the lines go: an open bill, a new tab or table, or a fresh ticket for the
  // same place (the split) when nothing else is named
  const move = (lineIds: number[], target: MoveTarget) =>
    moveLines.mutate({
      // A retry on business Wi-Fi must not become a second command
      headers: { 'x-requestid': crypto.randomUUID() },
      path: { id: ticketId },
      body: {
        lineIds,
        targetTicketId: target.kind === 'ticket' ? target.ticketId : null,
        newTicket:
          target.kind === 'counter'
            ? { type: TICKET_TYPE_COUNTER, label: target.label }
            : target.kind === 'table'
              ? { type: TICKET_TYPE_TABLE, placeId: target.placeId }
              : null,
      },
    })

  // "Forgot the customer": Ordering owns who an order is for, so the name (or account)
  // goes there, one call per order behind the unattributed lines. Sales re-tags the
  // lines off the event Ordering publishes and nudges the hub; the refresh below just
  // does not wait for it.
  const assignCustomer = useMutation({ ...assignOrderCustomerMutation() })
  const assignLines = useMutation({ ...assignTicketLinesCustomerMutation() })

  const assign = async (customer: SaleCustomer, orderIds: number[], lineIds: number[]) => {
    // Somebody with an account named on a room's lines is in the room: onto the
    // roster, so their share of the time has a tab at settle
    if (stay && customer.id && !stayRoster(stay).some((m) => m.id === customer.id)) {
      stayActions.addMember(toNumber(stay.id), customer.id, customer.name)
    }
    try {
      await Promise.all(
        orderIds.map((orderId) =>
          assignCustomer.mutateAsync({
            path: { orderId },
            // A fresh id per call: the server deduplicates a retried request, and a
            // later assignment is a new one
            headers: { 'x-requestid': crypto.randomUUID() },
            body: { customerUserId: customer.id, customerName: customer.name },
          })
        )
      )
      // Part of an order (or several): the snapshot on just those lines
      if (lineIds.length > 0) {
        await assignLines.mutateAsync({
          // A retry on business Wi-Fi must not become a second command
          headers: { 'x-requestid': crypto.randomUUID() },
          path: { id: ticketId },
          body: { lineIds, customerId: customer.id ?? null, customerName: customer.name },
        })
      }
      queryClient.invalidateQueries({ queryKey: allOf(getTicketQueryKey) })
      onAssigned()
      toast.success(t('customerAssigned'))
    } catch (error) {
      // A 400 carries the domain's own words (cancelled, already somebody's)
      const detail =
        error instanceof AxiosError && typeof error.response?.data === 'string' ? error.response.data : undefined
      toast.error(t('failedToAssignCustomer'), detail ? { description: detail } : undefined)
    }
  }

  return {
    move,
    movePending: moveLines.isPending,
    assign,
    assignPending: assignCustomer.isPending || assignLines.isPending,
  }
}
