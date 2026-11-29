import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { OnlinePaymentView, TicketDetail } from '@ninja/api/sales/types.gen'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { invalidateCustomer } from '@/features/customer/use-customer-card'
import type { OfflinePayment } from '@/features/offline/offline-replay'
import { openCashDrawer, takesCash } from '@/features/printing/print-sheets'
import type { ReceiptPayment } from '@/features/receipts/receipt-sheet'
import { settleTicketMutation } from './api/mutations'
import { getCurrentShiftQueryKey, getOpenTicketsQueryKey, getTicketQueryKey } from './api/queries'
import { settleReceiptPayments, settleSignature } from './model/settle'
import type { PendingPayment, SettledView } from './settle-parts'

export type SettleOutcome = {
  receiptNumber: number
  change: number
  payments: ReceiptPayment[]
}

/**
 * Taking a bill's money with the payments the settle page gathered: with
 * Sales, or, for a counter sale the server cannot be reached for, through
 * [offline] (which queues it and answers with the provisional number it
 * printed). Settled, the bills, the shift and every tab charged are read
 * again, cash opens the drawer though the receipt waits for Print, and
 * [result] is what the page shows. A retry on business Wi-Fi must not become
 * a second command: the same payments keep the same request id until the
 * page closes ([open]).
 */
export function useSettleTicket({
  ticket,
  onlinePayments,
  offline,
  due,
  open,
  onSettled,
}: {
  ticket: TicketDetail
  onlinePayments?: OnlinePaymentView[]
  offline?: { settle: (payments: OfflinePayment[], change: number) => Promise<string> }
  due: number
  open: boolean
  onSettled?: (outcome: SettleOutcome) => void
}) {
  const t = useT()
  const queryClient = useQueryClient()
  const [result, setResult] = useState<SettledView | null>(null)
  const [savingOffline, setSavingOffline] = useState(false)

  // The payments a settle went out with: the button sends the last one with
  // it, before the list on screen has caught up
  const sentRef = useRef<PendingPayment[]>([])
  const requestIdRef = useRef<{ signature: string; id: string } | null>(null)
  useEffect(() => {
    if (!open) {
      requestIdRef.current = null
      setResult(null)
    }
  }, [open])

  const mutation = useMutation({
    ...settleTicketMutation(),
    onSuccess: (data, variables) => {
      const sent = sentRef.current
      const outcome: SettleOutcome = {
        receiptNumber: toNumber(data.receiptNumber),
        change: toNumber(data.change),
        payments: settleReceiptPayments(
          (variables.body?.payments ?? []).map((p, i) => ({
            tenderName: sent[i]?.tenderName ?? 'Cash',
            amount: toNumber(p.amount),
            customerName: sent[i]?.customerName,
          })),
          ticket.partPayments ?? [],
          onlinePayments ?? []
        ),
      }
      setResult({
        receiptNumber: outcome.receiptNumber,
        change: outcome.change,
        accountAmount: outcome.payments.filter((p) => p.tender === 'Account').reduce((sum, p) => sum + p.amount, 0),
      })
      onSettled?.(outcome)
      // Cash opens the drawer though the receipt waits for Print: the
      // cashier needs to make change (pos_app's openDrawerForCash)
      if (takesCash(sent.map((p) => ({ tender: p.tenderValue })))) {
        void openCashDrawer()
      }
      queryClient.invalidateQueries({ queryKey: allOf(getTicketQueryKey) })
      queryClient.invalidateQueries({ queryKey: getOpenTicketsQueryKey() })
      // The drawer's expected cash and the shift's sales just moved
      queryClient.invalidateQueries({ queryKey: getCurrentShiftQueryKey() })
      // Whatever went on a tab changed what its holder owes
      for (const p of sent) {
        if (p.customerId) invalidateCustomer(queryClient, p.customerId)
      }
    },
  })

  const settleOffline = async (list: PendingPayment[], change: number) => {
    if (!offline) return
    setSavingOffline(true)
    try {
      const number = await offline.settle(
        list.map((p) => ({ tender: p.tenderValue, tenderName: p.tenderName, amount: p.amount })),
        change
      )
      setResult({ receiptNumber: 0, provisionalNumber: number, change, accountAmount: 0 })
    } catch {
      toast.error(t('offlineSaveFailed'))
    } finally {
      setSavingOffline(false)
    }
  }

  const settle = (list: PendingPayment[]) => {
    sentRef.current = list
    if (offline) {
      const paidNow = list.reduce((sum, p) => sum + p.amount, 0)
      void settleOffline(list, Math.max(0, +(paidNow - due).toFixed(2)))
      return
    }
    const signature = settleSignature(list)
    if (requestIdRef.current?.signature !== signature) {
      requestIdRef.current = { signature, id: crypto.randomUUID() }
    }
    mutation.mutate({
      headers: { 'x-requestid': requestIdRef.current.id },
      path: { id: toNumber(ticket.id) },
      body: {
        payments: list.map((p) => ({
          tender: p.tenderValue,
          amount: p.amount,
          customerId: p.customerId ?? null,
          customerName: p.customerName ?? null,
        })),
      },
    })
  }

  return { result, busy: mutation.isPending || savingOffline, settle }
}
