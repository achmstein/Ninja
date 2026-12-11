import { useMutation, useQueryClient } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import { allOf } from '@ninja/web-core/query-keys'
import { type TranslationKey, useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import {
  bringBackOrderMutation,
  cancelOrderMutation,
  confirmOrderMutation,
  deleteOrderMutation,
  purgeOrderMutation,
  rejectGuestOrderMutation,
  restoreOrderMutation,
} from './api/mutations'
import { getAllOrdersQueryKey, getGuestsQueryKey, getOrderQueryKey, getPendingOrdersQueryKey } from './api/queries'

// Confirm/cancel with idempotency keys + query invalidation, shared by the
// orders table, the live board, and the detail sheet.
export function useOrderActions() {
  const t = useT()
  const queryClient = useQueryClient()

  const invalidateOrders = () => {
    queryClient.invalidateQueries({ queryKey: getAllOrdersQueryKey() })
    queryClient.invalidateQueries({ queryKey: getPendingOrdersQueryKey() })
    queryClient.invalidateQueries({ queryKey: allOf(getOrderQueryKey) })
    // A guest's count and spend move with their orders
    queryClient.invalidateQueries({ queryKey: getGuestsQueryKey() })
  }

  const confirmOrder = useMutation({
    ...confirmOrderMutation(),
    onSuccess: () => {
      invalidateOrders()
      toast.success(t('orderConfirmed'))
    },
    onError: () => toast.error(t('failedToConfirmOrder')),
  })

  const cancelOrder = useMutation({
    ...cancelOrderMutation(),
    onSuccess: () => {
      invalidateOrders()
      toast.success(t('orderCancelled'))
    },
    onError: () => toast.error(t('failedToCancelOrder')),
  })

  // "Nobody at the table": the order goes and the device that placed it is
  // turned away for the day
  const rejectGuestOrder = useMutation({
    ...rejectGuestOrderMutation(),
    onSuccess: () => {
      invalidateOrders()
      toast.success(t('guestTurnedAway'))
    },
    onError: () => toast.error(t('failedToCancelOrder')),
  })

  // No onSuccess/onError here: single and bulk delete toast differently
  const deleteOrder = useMutation({ ...deleteOrderMutation() })

  // The Deleted list: put back, or removed for good
  const restoreOrder = useMutation({ ...restoreOrderMutation() })
  const purgeOrder = useMutation({ ...purgeOrderMutation() })

  // Cancelled by mistake before anyone accepted it: back to waiting
  const bringBackOrder = useMutation({
    ...bringBackOrderMutation(),
    onSuccess: () => {
      invalidateOrders()
      toast.success(t('orderBroughtBack'))
    },
    // The server says why in words (it had been accepted, it came from a delivery app)
    onError: (error) => toast.error(refusalOf(error) ?? t('failedToBringBackOrder')),
  })

  // One call per order, one toast for the lot
  const forEach = async (
    orderNumbers: number[],
    call: (orderNumber: number) => Promise<unknown>,
    done: TranslationKey,
    failed: TranslationKey
  ) => {
    const results = await Promise.allSettled(orderNumbers.map(call))
    invalidateOrders()
    if (results.some((r) => r.status === 'rejected')) toast.error(t(failed))
    else toast.success(t(done, { count: orderNumbers.length }))
  }

  const restoreMany = (orderNumbers: number[]) =>
    forEach(
      orderNumbers,
      (orderId) => restoreOrder.mutateAsync({ path: { orderId } }),
      'ordersRestored',
      'failedToRestoreOrders'
    )

  const purgeMany = (orderNumbers: number[]) =>
    forEach(
      orderNumbers,
      (orderId) => purgeOrder.mutateAsync({ path: { orderId } }),
      'ordersRemovedForGood',
      'failedToDeleteOrders'
    )

  const bringBack = (orderNumber: number) => bringBackOrder.mutate({ path: { orderId: orderNumber } })

  const confirm = (orderNumber: number) =>
    confirmOrder.mutate({
      body: { orderNumber },
      headers: { 'x-requestid': uuidv4() },
    })

  // A delivery platform's order is turned down there too, for the reason given
  const cancel = (orderNumber: number, platformReason?: string) =>
    cancelOrder.mutate({
      body: { orderNumber, platformReason },
      headers: { 'x-requestid': uuidv4() },
    })

  const rejectGuest = (orderNumber: number) =>
    rejectGuestOrder.mutate({
      path: { orderId: orderNumber },
      headers: { 'x-requestid': uuidv4() },
    })

  const remove = async (orderNumber: number) => {
    try {
      await deleteOrder.mutateAsync({
        path: { orderId: orderNumber },
      })
      invalidateOrders()
      // Deleting only moves it to the Deleted list, so the toast takes it back
      toast.success(t('orderDeleted'), {
        action: { label: t('undo'), onClick: () => restoreMany([orderNumber]) },
      })
    } catch {
      toast.error(t('failedToDeleteOrder'))
    }
  }

  const removeMany = (orderNumbers: number[]) =>
    forEach(
      orderNumbers,
      (orderId) => deleteOrder.mutateAsync({ path: { orderId } }),
      'ordersDeleted',
      'failedToDeleteOrders'
    )

  // The order a confirm/cancel is currently in flight for — lets the live
  // board mark only the touched card as busy instead of all of them
  const actingOrderNumber = confirmOrder.isPending
    ? confirmOrder.variables?.body?.orderNumber
    : cancelOrder.isPending
      ? cancelOrder.variables?.body?.orderNumber
      : undefined

  return {
    confirm,
    cancel,
    rejectGuest,
    remove,
    removeMany,
    restoreMany,
    purgeMany,
    bringBack,
    actingOrderNumber,
    isActing:
      confirmOrder.isPending ||
      cancelOrder.isPending ||
      rejectGuestOrder.isPending ||
      deleteOrder.isPending ||
      restoreOrder.isPending ||
      purgeOrder.isPending ||
      bringBackOrder.isPending,
  }
}
