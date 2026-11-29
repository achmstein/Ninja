import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import type { TicketLineView } from '@ninja/api/sales/types.gen'
import { toNumber } from '@/lib/money'
import { BillPayment } from './bill-payment'
import { PartPaymentSheet, type PartToPay } from './part-payment-sheet'
import { PayWhoSheet, payersOf, type Payer } from './pay-who-sheet'
import type { useOpenBill } from './use-open-bill'

/**
 * Taking a bill's money from the order screen. Asked who pays when the bill is more than one
 * person's (and always under a running clock), then one person's part or the whole payment;
 * a bill split off to be paid opens its payment as soon as it is read. [sheets] are drawn over
 * the order; [paying] holds the screen on a bill that closes while it is being paid.
 */
export function useBillPay({
  ticketId,
  bill,
  sent,
  title,
  payOnArrival,
  backTo,
}: {
  ticketId: number | undefined
  bill: ReturnType<typeof useOpenBill>
  sent: TicketLineView[]
  title: string
  payOnArrival: boolean
  backTo?: number
}) {
  const navigate = useNavigate()
  const [askingWho, setAskingWho] = useState(false)
  const [paying, setPaying] = useState(false)
  // A bill pointed at afresh: nobody asked, nothing being paid. Before the payment on arrival below,
  // which opens a split-off bill's payment once it is read
  useEffect(() => {
    setAskingWho(false)
    setPaying(false)
  }, [ticketId])
  // Who could pay their own part. Asked when there is more than one, and
  // always under a running clock: somebody may be leaving while the others
  // play on, and pays what they had with whatever they choose towards the time
  const payers = payersOf(sent)
  const clockRunning = !!bill.runningStay
  const pay = () => (payers.length > 1 || clockRunning ? setAskingWho(true) : setPaying(true))
  // What is still to pay: the bill less what was taken in parts already
  const partPaid = toNumber(bill.ticket?.partPaid)
  const leftToPay = bill.ticket ? Math.max(0, Math.round((toNumber(bill.ticket.total) - partPaid) * 100) / 100) : 0
  const [part, setPart] = useState<PartToPay | null>(null)
  /**
   * One person's part is paid on its own, the bill staying open for the rest.
   * Their items carry their share of the bill's service, tax and discount. The
   * last part is the bill's rest: that is its ordinary payment, which closes it
   */
  const payFor = (payer: Payer) => {
    setAskingWho(false)
    const menu = sent.reduce((sum, line) => sum + toNumber(line.total), 0)
    const share = menu > 0 ? Math.round(payer.subtotal * (toNumber(bill.ticket?.total) / menu) * 100) / 100 : 0
    // Under a running clock the bill is not whole yet: what is on it so far is never its rest
    if (share <= 0 || (!clockRunning && share >= leftToPay)) return setPaying(true)
    setPart({ name: payer.name, lineIds: payer.lineIds, amount: share })
  }
  // Split off to be paid: the payment opens as soon as the bill is read. Once
  const paidOnArrival = useRef(false)
  useEffect(() => {
    if (!payOnArrival || paidOnArrival.current || !bill.ticket || bill.closed) return
    paidOnArrival.current = true
    setPaying(true)
  }, [payOnArrival, bill.ticket, bill.closed])

  const sheets = bill.ticket ? (
    <>
      <PayWhoSheet
        open={askingWho}
        onOpenChange={setAskingWho}
        title={title}
        total={leftToPay}
        payers={payers}
        partPaid={partPaid > 0}
        clockRunning={clockRunning}
        onEverything={() => {
          setAskingWho(false)
          setPaying(true)
        }}
        onPayer={payFor}
        onAccount={
          clockRunning
            ? () => {
                setAskingWho(false)
                setPart({ name: null, lineIds: [], amount: 0 })
              }
            : undefined
        }
      />
      <PartPaymentSheet
        ticketId={toNumber(bill.ticket.id)}
        title={title}
        part={part}
        left={leftToPay}
        clockRunning={clockRunning}
        onOpenChange={(open) => !open && setPart(null)}
        onTaken={() => setPart(null)}
      />
      <BillPayment
        ticket={bill.ticket}
        title={title}
        stay={bill.stay}
        runningStay={bill.runningStay}
        open={paying}
        onOpenChange={setPaying}
        // A part split off for one person: back to the bill it came from, for the rest
        onPaid={() =>
          backTo ? navigate({ to: '/order/$ticketId', params: { ticketId: String(backTo) } }) : navigate({ to: '/' })
        }
      />
    </>
  ) : null

  return { pay, paying, partPaid, clockRunning, sheets }
}
