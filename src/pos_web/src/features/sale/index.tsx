import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useTillItems } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { useMoney } from '@/lib/money'
import { useIsMobile } from '@/hooks/use-is-mobile'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { CustomerSearch } from '@/features/customer/customer-search'
import { billLabel } from '@/features/deliveries/delivery-format'
import { PhoneDeliveryForm } from '@/features/deliveries/phone-delivery-form'
import { totalWith } from '@/features/sending/bill'
import { BillPersonCard } from './bill-people-row'
import { lineKey, roundsByPerson, saleCount, saleTotal, useSale, type SaleLine } from './cart'
import { CustomizeDialog } from './customize-dialog'
import { ItemPad } from './item-pad'
import { OrderPanel, type PrimaryAction } from './order-panel'
import { PriceReviewDialog } from './price-review-dialog'
import { useBillPay } from './use-bill-pay'
import { useBillPeople } from './use-bill-people'
import { useLinePicking } from './use-line-picking'
import { useMenu } from './use-menu'
import { useOpenBill } from './use-open-bill'
import { usePlaceOrder } from './use-place-order'
import { useSaleDelivery } from './use-sale-delivery'

/**
 * The order screen: the menu on one side, the order on the other, for every
 * kind of order.
 *
 * With no `ticketId` it is a new sale: a counter sale (charged, then paid on
 * the spot) or a delivery. Given a `ticketId` it is that open bill (a table,
 * a room, a tab): what is on it already sits under what is being rung up. Its
 * people are named over the order: one tapped, and what is rung up next is
 * theirs, with their usuals offered and their options filled in. A round is
 * sent with one button, each line already saying whose it is, and with nothing
 * new the button takes the money.
 *
 * This file only puts the parts together: the menu (`useMenu`, `ItemPad`),
 * the order (`OrderPanel`), the bill it is rung onto (`useOpenBill`), its
 * people (`useBillPeople`) and the ways an order is sent (`usePlaceOrder`).
 */
export function SalePad({
  ticketId,
  payOnArrival = false,
  backTo,
}: {
  ticketId?: number
  /** Opened to be paid at once: a part of a bill, split off for one person */
  payOnArrival?: boolean
  /** The bill this one was split from: where the till goes once it is paid */
  backTo?: number
}) {
  const onBill = ticketId !== undefined
  const t = useT()
  const localized = useLocalized()
  const money = useMoney()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  // The owner's choice in admin: photo tiles, or text tiles for a long menu,
  // which on a tablet lists its categories down the side
  const compact = useTillItems() === 'compact'
  const rail = compact && !isMobile

  const { lines, note, customer, add: addToSale, setQuantity, setNote, setTarget, clear } = useSale()
  // Before paint, so the cashier never sees another order's lines: the cart
  // empties whenever it is pointed somewhere else, a new sale included
  useLayoutEffect(() => {
    setTarget(ticketId ?? null)
  }, [ticketId, setTarget])

  // On a phone the order lives in a sheet under the menu, opened from the bar
  // along the bottom; a tablet keeps it beside the menu
  const [orderOpen, setOrderOpen] = useState(false)
  const [findingCustomer, setFindingCustomer] = useState(false)
  // A new sale can go out with a rider instead (use-sale-delivery)
  const saleDelivery = useSaleDelivery(onBill)
  const order = usePlaceOrder({ ticketId, saleDelivery, onBeforeCharge: () => setOrderOpen(false) })

  // The open bill, when there is one: its lines, what is on its way, its room's clock
  const bill = useOpenBill(ticketId)
  const sent = bill.ticket?.lines ?? []
  const title = !onBill
    ? t('currentSale')
    : bill.ticket
      ? localized(bill.ticket.locationName) ||
        billLabel(bill.ticket.label).text ||
        t(bill.ticket.type === 'Room' ? 'room' : bill.ticket.type === 'Table' ? 'table' : 'counter')
      : ''
  // Taking the money: who pays, one person's part, the payment itself (use-bill-pay)
  const billPay = useBillPay({ ticketId, bill, sent, title, payOnArrival, backTo })
  const { paying, pay, partPaid, clockRunning } = billPay

  // The bill went (discarded under the screen): back to the floor. Paid or
  // voided: nothing more is rung onto it, its own page says the rest
  useEffect(() => {
    if (bill.gone) navigate({ to: '/' })
    else if (bill.closed && ticketId !== undefined && !paying)
      navigate({ to: '/ticket/$ticketId', params: { ticketId: String(ticketId) }, replace: true })
  }, [bill.gone, bill.closed, ticketId, navigate, paying])

  // The sale's rows by line, so the one just rung up can be scrolled to, and
  // how many times each was rung up here, so its tint starts again on every tap
  const rowRefs = useRef(new Map<string, HTMLDivElement>())
  const [rungUp, setRungUp] = useState<Record<string, number>>({})
  // The bill's people, named over the order: whose the next items are
  const people = useBillPeople(ticketId, bill)

  /** Adds the line, for whoever is picked on a bill, and brings its row into view */
  const add = (rungUpLine: SaleLine) => {
    const line = onBill && people.forWho ? { ...rungUpLine, who: people.forWho } : rungUpLine
    addToSale(line)
    const key = lineKey(line)
    setRungUp((r) => ({ ...r, [key]: (r[key] ?? 0) + 1 }))
    // Two frames: the row is rendered by the first, laid out by the second
    requestAnimationFrame(() =>
      requestAnimationFrame(() => rowRefs.current.get(key)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
    )
  }
  // Whose the items are brings their usuals and how they take them: a new
  // sale's customer, or the name picked on a bill
  const usualsOf = people.forWho?.id ?? null
  // Sent lines picked, to name, move to another bill or cancel (use-line-picking)
  const picking = useLinePicking({ ticketId, bill, people, title })
  const menu = useMenu({ customerId: usualsOf, rail, lines, onAdd: add })

  /** What is new goes out, each person's lines as their own round: nothing is asked, every line says whose it is */
  const sendNew = () => {
    for (const round of roundsByPerson(lines)) {
      if (!order.sendRound(round.lines, round.who)) return
      if (round.who) people.join(round.who)
    }
  }

  const count = saleCount(lines)
  const itemsTotal = saleTotal(lines)
  // What it comes to: the whole bill with what is on its way and what is new, or the new sale with its delivery
  const total = bill.ticket
    ? totalWith(bill.ticket, bill.onTheirWay.reduce((sum, x) => sum + saleTotal(x.lines), 0) + itemsTotal)
    : itemsTotal + saleDelivery.fee

  // One button at the order's foot. On a bill: send what is new, or with
  // nothing new take the money (its own page takes it, with its guards: a
  // running clock, orders still waiting). A new sale: charge it or send the delivery
  const primary: PrimaryAction = !onBill
    ? {
        label: saleDelivery.delivering ? t('deliverySend') : t('chargeAction'),
        amount: total,
        // A delivery waits for its terms rather than going out as a counter sale
        disabled:
          lines.length === 0 || order.pending || (saleDelivery.delivering && saleDelivery.readiness !== 'ready'),
        onClick: order.charge,
      }
    : lines.length > 0
      ? { label: t('sendNewItems', { count }), amount: itemsTotal, disabled: false, onClick: sendNew }
      : {
          label: bill.onTheirWay.length > 0 ? t('confirming') : t('settleAction'),
          busy: bill.onTheirWay.length > 0,
          // Never against a bill the server has not got all of. A room with nothing
          // rung up still has its time to pay for, by whoever leaves it
          disabled: (sent.length === 0 && !clockRunning) || bill.mySends.length > 0,
          onClick: pay,
        }

  // A phone shows the menu first; a bill with something on it opens on the
  // bill instead. Once per bill
  const openedFor = useRef<number | null>(null)
  useEffect(() => {
    if (!isMobile || ticketId === undefined || !bill.ticket || openedFor.current === ticketId) return
    openedFor.current = ticketId
    if ((bill.ticket.lines ?? []).length > 0) setOrderOpen(true)
  }, [isMobile, ticketId, bill.ticket])

  const orderPanel = (
    <OrderPanel
      Heading={isMobile ? SheetTitle : 'h2'}
      title={title}
      ticketId={ticketId}
      bill={bill}
      customer={customer}
      onFindCustomer={() => setFindingCustomer(true)}
      people={people}
      saleDelivery={saleDelivery}
      lines={lines}
      count={count}
      rungUp={rungUp}
      rowRefs={rowRefs}
      onSetQuantity={setQuantity}
      suggestions={menu.suggestions}
      onSuggestion={(item) => menu.tapItem(item, true)}
      note={note}
      onNote={setNote}
      total={total}
      partPaid={partPaid}
      deliveryFee={saleDelivery.fee}
      primary={primary}
      onClear={clear}
      selection={picking.selection}
      onSelectLines={picking.start}
      footer={picking.footer}
    />
  )

  return (
    <div className='flex h-[calc(100svh-4rem)]'>
      <ItemPad
        menu={menu}
        compact={compact}
        rail={rail}
        foot={
          // The phone's way to the order: always on screen under the menu,
          // reading what is new in it and what it comes to
          isMobile && (
            <div className='border-t p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]'>
              <Button
                size='lg'
                className='h-14 w-full justify-between gap-3 px-4 text-base'
                onClick={() => setOrderOpen(true)}
              >
                <span className='flex min-w-0 items-center gap-2'>
                  {count > 0 && (
                    <span className='bg-primary-foreground text-primary flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-2 text-sm font-bold tabular-nums'>
                      {count}
                    </span>
                  )}
                  <span className='truncate font-semibold'>{t('viewOrder')}</span>
                </span>
                <span className='shrink-0 text-lg font-semibold tabular-nums'>{money(total)}</span>
              </Button>
            </div>
          )
        }
      />

      {isMobile ? (
        <Sheet open={orderOpen} onOpenChange={setOrderOpen}>
          <SheetContent aria-describedby={undefined} className='h-[calc(100svh-2.5rem)]'>
            {orderPanel}
          </SheetContent>
        </Sheet>
      ) : (
        <aside className='flex w-[340px] shrink-0 flex-col border-s xl:w-[380px]'>{orderPanel}</aside>
      )}

      <CustomizeDialog
        item={menu.customize.item}
        customerId={usualsOf}
        onOpenChange={(open) => !open && menu.customize.close()}
        onAdd={menu.customize.add}
      />
      {/* Found by name: a new sale's customer, or one more of a bill's people */}
      <CustomerSearch
        open={findingCustomer}
        onOpenChange={setFindingCustomer}
        exclude={people.all.flatMap((person) => (person.id ? [person.id] : []))}
        onPick={people.add}
      />
      <BillPersonCard people={people} />
      <PhoneDeliveryForm
        open={saleDelivery.formOpen}
        onOpenChange={saleDelivery.setFormOpen}
        initial={saleDelivery.delivery}
        customer={customer}
        itemsTotal={itemsTotal}
        onSave={saleDelivery.save}
      />
      <PriceReviewDialog
        review={order.priceReview.review}
        branch={order.priceReview.branch}
        onClose={order.priceReview.close}
        onUse={order.priceReview.use}
        onKeepHere={order.priceReview.keepHere}
      />
      {order.offlineElement}
      {picking.dialogs}
      {billPay.sheets}

      {/* Blocking wait for a delivery or a call-centre order, which has no
          bill on this till to show itself on: nothing else may be touched
          until the server has it */}
      {order.busy && (
        <div className='bg-background/80 fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 backdrop-blur-sm'>
          <Loader2 className='size-10 animate-spin' />
          <p className='text-lg font-semibold'>{order.busyText}</p>
        </div>
      )}
    </div>
  )
}
