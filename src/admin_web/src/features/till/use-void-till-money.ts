import { useMutation, useQueryClient } from '@tanstack/react-query'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { voidRefundMutation, voidTabPaymentMutation } from './api/mutations'
import {
  getClosedShiftsQueryKey,
  getCurrentShiftQueryKey,
  getRangeReportQueryKey,
  getRefundsQueryKey,
  getTabPaymentsQueryKey,
} from './api/queries'

/** Why the server refused, when it said so in words */
const refusal = (error: unknown) => (typeof error === 'string' && error.length < 300 ? error : null)

/**
 * Taking back a credit note or a tab payment keyed by mistake. Either
 * stays on its list, marked, and every figure that counted it (the day,
 * the shift, the customer's tab) is as it was before.
 */
export function useVoidTillMoney() {
  const t = useT()
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: allOf(getRefundsQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getTabPaymentsQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getRangeReportQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getClosedShiftsQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getCurrentShiftQueryKey) })
  }
  const onError = (e: unknown) => {
    toast.error(refusal(e) ?? t('somethingWentWrong'))
  }

  const refund = useMutation({
    ...voidRefundMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('refundVoided'))
    },
    onError,
  })
  const tabPayment = useMutation({
    ...voidTabPaymentMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('tabPaymentVoided'))
    },
    onError,
  })

  return {
    voidRefund: (refundId: number, reason: string) => refund.mutateAsync({ path: { refundId }, body: { reason } }),
    voidTabPayment: (tabPaymentId: number, reason: string) =>
      tabPayment.mutateAsync({ path: { tabPaymentId }, body: { reason } }),
    isVoiding: refund.isPending || tabPayment.isPending,
  }
}
