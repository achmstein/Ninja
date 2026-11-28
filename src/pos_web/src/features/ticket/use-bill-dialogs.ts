import { useState } from 'react'
import type { CardCustomer } from '@/features/customer/customer-card'
import type { TenderFix } from './change-tender-dialog'
import type { SettleOutcome } from './settle-dialog'

/**
 * What the bill screen has open on top of it: each dialog its own flag (a guard closing
 * while the dialog it confirms opens must not close that one too), the paid payment
 * whose method is being put right, the customer whose card is showing, what a settle
 * came to, and the lines whose customer is being named (null while the picker is closed).
 */
export function useBillDialogs() {
  const [discardOpen, setDiscardOpen] = useState(false)
  const [moving, setMoving] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [tenderFix, setTenderFix] = useState<TenderFix | null>(null)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [settleOpen, setSettleOpen] = useState(false)
  const [settleGuardOpen, setSettleGuardOpen] = useState(false)
  const [sessionGuardOpen, setSessionGuardOpen] = useState(false)
  const [voidOpen, setVoidOpen] = useState(false)
  const [voidGuardOpen, setVoidGuardOpen] = useState(false)
  const [discountOpen, setDiscountOpen] = useState(false)
  const [reprintOpen, setReprintOpen] = useState(false)
  const [settleOutcome, setSettleOutcome] = useState<SettleOutcome | null>(null)
  const [assignOrderIds, setAssignOrderIds] = useState<number[] | null>(null)
  const [assignLineIds, setAssignLineIds] = useState<number[] | null>(null)
  const [cardFor, setCardFor] = useState<CardCustomer | null>(null)

  return {
    discardOpen,
    setDiscardOpen,
    moving,
    setMoving,
    refundOpen,
    setRefundOpen,
    tenderFix,
    setTenderFix,
    breakdownOpen,
    setBreakdownOpen,
    settleOpen,
    setSettleOpen,
    settleGuardOpen,
    setSettleGuardOpen,
    sessionGuardOpen,
    setSessionGuardOpen,
    voidOpen,
    setVoidOpen,
    voidGuardOpen,
    setVoidGuardOpen,
    discountOpen,
    setDiscountOpen,
    reprintOpen,
    setReprintOpen,
    settleOutcome,
    setSettleOutcome,
    assignOrderIds,
    assignLineIds,
    /** Open the customer picker for these whole orders and single lines */
    openAssign: (orderIds: number[], lineIds: number[]) => {
      setAssignOrderIds(orderIds)
      setAssignLineIds(lineIds)
    },
    closeAssign: () => {
      setAssignOrderIds(null)
      setAssignLineIds(null)
    },
    cardFor,
    setCardFor,
  }
}

export type BillDialogs = ReturnType<typeof useBillDialogs>
