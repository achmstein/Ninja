import { useState } from 'react'
import { ChevronDown, ReceiptText } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { type OrderSummary } from '@ninja/api/ordering'
import { type BillLineView, type BillView } from '@ninja/api/sales'
import { useLanguage, useLocalized, usePrice, useT } from '@/lib/i18n'
import { ease, spring, springSoft } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Odometer } from '@/components/ninja/odometer'
import { Panel, Slab } from '@/components/ninja/page/parts'
import { BillPayBar } from '@/features/pay/public'
import { PlaceIcon, placeKindOf, useActiveStay, useMyStays } from '@/features/places/public'
import { billParts, isSettled, isTimeLine, isUnassigned, percent, runningTime, useNow } from '../bills'
import { FORMING_BILL, type PendingRound, type PendingStage } from '../live-bills'
import { LineRow, RoundCard, RoundShell, StatusChip, cardFill, roundsOf, timeOf } from './bill-card-parts'
import { BillStars } from './bill-rating'
import { RunningTimeLine } from './bill-slip'
import { BillReceipt } from './receipt-view'

export type Round = {
  key: string
  /** When the round was sent, where the order is known (today's) */
  at: string | null
  lines: BillLineView[]
  /** The till put it on the bill without a name: there, but not read as theirs */
  unnamed: boolean
  /** Sent but not on the bill yet: the till has still to confirm it, or has and the bill is catching up */
  pending?: PendingStage
  orderId?: number
}

/**
 * A bill as a stack of its rounds. The total sits on top and rolls to each
 * new value like the tray's; a tap fans the stack open to every round and
 * what the till added to them, and folds it back. An open bill is the
 * dock's dark slab with the way to pay tucked under it; a closed one is a
 * light card, with the stars once it is paid.
 *
 * A round has one life: sent from the tray it is already on the front of
 * the stack, faint and marked as waiting; when the till confirms it and the
 * bill has it, the same card (the same key) turns solid and the total rolls
 * up. One the till turns down slides off. `takeover` is the bill that has
 * the tab to itself: its stack stands open.
 */
export function BillCard({
  bill,
  ordersById,
  pending = [],
  takeover = false,
}: {
  bill: BillView
  /** Today's orders by number: when each round was sent, and the stars on a paid bill */
  ordersById?: Map<number, OrderSummary>
  /** The customer's orders on their way to this bill, newest first */
  pending?: PendingRound[]
  takeover?: boolean
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const language = useLanguage((s) => s.language)
  const stay = useActiveStay()
  const now = useNow()
  const { data: stays = [] } = useMyStays()
  const [fanned, setFanned] = useState(takeover)
  // The receipt, printed out under the card
  const [paper, setPaper] = useState(false)

  const settled = isSettled(bill)
  const voided = bill.status === 'Voided'
  const open = !settled && !voided

  const lines = bill.lines ?? []
  const time = lines.filter(isTimeLine)
  const onBill = roundsOf(
    lines.filter((line) => (line.isMine || isUnassigned(line)) && !isTimeLine(line)),
    ordersById,
    language
  )
  // The rounds still on their way lead the stack, keyed as they will be once on the bill
  const landed = new Set(onBill.map((r) => r.key))
  const onTheirWay = pending
    .filter((p) => !landed.has(`o${p.orderId}`))
    .map((p): Round => ({
      key: `o${p.orderId}`,
      at: timeOf(p.date, language),
      lines: [],
      unnamed: false,
      pending: p.stage,
      orderId: p.orderId,
    }))
  const rounds = [...onTheirWay, ...onBill]
  const forming = String(bill.id) === FORMING_BILL
  const running = runningTime(bill, stay, now)
  const sessionStay = bill.sessionId == null ? undefined : stays.find((s) => Number(s.id) === Number(bill.sessionId))
  const parts = billParts(bill, running, sessionStay)
  const discount = Number(bill.discount ?? 0)
  const service = Number(bill.serviceCharge ?? 0)
  const vat = Number(bill.vat ?? 0)
  const refunded = Number(bill.refundedTotal ?? 0)
  // What the till already took for part of the bill, and so what is left of it: somebody paid
  // for what they had at the till and the bill stayed open. Without it, whoever paid saw the
  // same bill as before they did
  const partPaid = Number(bill.partPaid ?? 0)
  const leftToPay = Math.max(0, parts.total - partPaid)
  const paidSoFar = partPaid > 0 && (
    <>
      {t('paidAtTill')} {price(partPaid)} · {t('leftToPay')} {running && '≈ '}
      {price(leftToPay)}
    </>
  )
  // With somebody else's rounds on it, the headline is the customer's own; the bill's total goes under
  const headline = parts.shared ? parts.ownLines : parts.total
  const hasTime = time.length > 0 || running != null
  const stackSize = rounds.length + (hasTime ? 1 : 0)
  const cards: Array<{ key: string; node: React.ReactNode }> = [
    ...rounds.map((round) => ({ key: round.key, node: <RoundCard round={round} dark={open} /> })),
    ...(hasTime
      ? [
          {
            key: 'time',
            node: (
              <RoundShell dark={open}>
                {time.map((line) => (
                  <LineRow key={String(line.id)} line={line} />
                ))}
                {running && <RunningTimeLine bill={bill} running={running} />}
              </RoundShell>
            ),
          },
        ]
      : []),
  ]

  // What opening the stack shows that is not there already: more rounds, what the till added, the receipt.
  // A bill still forming around one order waiting for its yes has none of it, and so no way to "open" it
  const hasMore =
    cards.length > 1 ||
    !forming ||
    parts.shared ||
    refunded > 0 ||
    discount > 0 ||
    service > 0 ||
    (vat > 0 && !bill.vatIncluded)

  const opened = bill.openedAt
    ? new Date(bill.openedAt).toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : ''
  const Surface = open ? Slab : Panel
  const row = 'flex items-baseline justify-between gap-2 tabular-nums'
  const small = cn(row, 'text-muted-foreground text-caption')

  return (
    <div className='flex flex-col'>
      {/* On a sheet, which is the slab's own colour, the slab had no edge to show, only its padding: it stands
          flat there, in line with what is beside it (the room's request tiles, the sheet's title) */}
      <Surface
        className={cn(
          'relative z-10 flex flex-col gap-4',
          !open && 'p-5',
          open &&
            'in-data-on-slab:rounded-none in-data-on-slab:bg-transparent in-data-on-slab:p-0 in-data-on-slab:shadow-none'
        )}
      >
        {/* Where and when, and what the till did with it */}
        <div className='flex items-center gap-2'>
          <span className='text-muted-foreground text-caption flex min-w-0 flex-1 items-center gap-1.5 font-semibold'>
            {bill.placeId != null && <PlaceIcon kind={placeKindOf(bill.placeKind)} className='size-4 shrink-0' />}
            <span className='truncate'>{localized(bill.locationName) || t('atTheCounter')}</span>
            {opened && <span className='shrink-0'>· {opened}</span>}
          </span>
          {!forming && <StatusChip bill={bill} />}
        </div>

        <div className='flex items-end justify-between gap-3'>
          <div className={cn('flex min-w-0 flex-col', voided && 'line-through opacity-50')}>
            <span className='text-muted-foreground text-caption'>{parts.shared ? t('yourRounds') : t('total')}</span>
            <span className='text-display leading-tight font-extrabold'>
              {running && <span className='me-1 opacity-60'>≈</span>}
              <Odometer value={price(headline)} />
            </span>
            {/* Under the bill's own total. A shared bill's headline is the customer's rounds: there it goes under the bill's total, with the stack open */}
            {paidSoFar && !parts.shared && (
              <span className='text-caption font-medium text-emerald-600 tabular-nums dark:text-emerald-400'>
                {paidSoFar}
              </span>
            )}
          </div>
        </div>

        {stackSize > 0 && (
          <div
            role='button'
            tabIndex={-1}
            onClick={() => setFanned((f) => !f)}
            className='flex cursor-pointer flex-col'
          >
            {/* The newest round in full; a new one takes its place with a short fade */}
            <AnimatePresence mode='popLayout' initial={false}>
              <motion.div
                key={cards[0].key}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0, transition: springSoft }}
                // A round leaving the bill (turned down) slides off to the side
                exit={{ opacity: 0, x: 60, transition: { duration: 0.24, ease: ease.exit } }}
              >
                {cards[0].node}
              </motion.div>
            </AnimatePresence>
            {/* Closed: the rounds behind it show as edges under it, and nothing of what is on them */}
            <AnimatePresence initial={false}>
              {!fanned && cards.length > 1 && (
                <motion.div
                  key='edges'
                  aria-hidden
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto', transition: { ...springSoft, delay: 0.12 } }}
                  exit={{ opacity: 0, height: 0, transition: { duration: 0.14, ease: ease.exit } }}
                  className='flex flex-col items-stretch overflow-hidden'
                >
                  <span className={cn('mx-3 h-2 rounded-b-[0.9rem] opacity-70', cardFill(open))} />
                  {cards.length > 2 && (
                    <span className={cn('mx-6 h-1.5 rounded-b-[0.75rem] opacity-40', cardFill(open))} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            {/* Open: the rest one under the other, sliding down in turn, and back up in reverse */}
            <AnimatePresence initial={false}>
              {fanned &&
                cards.slice(1).map((card, i, rest) => (
                  <motion.div
                    key={card.key}
                    initial={{ opacity: 0, height: 0, y: -12 }}
                    animate={{ opacity: 1, height: 'auto', y: 0, transition: { ...springSoft, delay: i * 0.04 } }}
                    exit={{
                      opacity: 0,
                      height: 0,
                      y: -12,
                      transition: { duration: 0.2, ease: ease.exit, delay: (rest.length - 1 - i) * 0.03 },
                    }}
                    className='overflow-hidden'
                  >
                    <div className='pt-2'>{card.node}</div>
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        )}

        {/* What the till added, and the whole bill's total when others are on it: with the stack open */}
        <AnimatePresence initial={false}>
          {fanned && (
            <motion.div
              key='extras'
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={springSoft}
              className='flex flex-col gap-1 overflow-hidden'
            >
              {!parts.shared && discount > 0 && (
                <div className={small}>
                  <span>
                    {t('discount')}
                    {bill.discountRate != null && ` ${percent(bill.discountRate)}%`}
                  </span>
                  <span>−{price(discount)}</span>
                </div>
              )}
              {!parts.shared && service > 0 && (
                <div className={small}>
                  <span>{t('serviceCharge', { rate: String(percent(bill.serviceChargeRate)) })}</span>
                  <span>{price(service)}</span>
                </div>
              )}
              {!parts.shared && vat > 0 && !bill.vatIncluded && (
                <div className={small}>
                  <span>{t('vat', { rate: String(percent(bill.vatRate)) })}</span>
                  <span>{price(vat)}</span>
                </div>
              )}
              {parts.shared && (
                <div className={small}>
                  <span>{t('billTotal')}</span>
                  <span>
                    {running && '≈ '}
                    {price(parts.total)}
                  </span>
                </div>
              )}
              {paidSoFar && parts.shared && (
                <div className={cn(row, 'text-caption font-medium text-emerald-600 dark:text-emerald-400')}>
                  <span>{paidSoFar}</span>
                </div>
              )}
              {refunded > 0 && (
                <div className={cn(row, 'text-destructive text-caption')}>
                  <span>{t('refunded')}</span>
                  <span>−{price(refunded)}</span>
                </div>
              )}
              {!forming && (
                <button
                  type='button'
                  aria-expanded={paper}
                  onClick={() => setPaper((on) => !on)}
                  className='bg-muted text-note mt-2 flex h-10 items-center justify-center gap-2 rounded-full font-semibold'
                >
                  <ReceiptText className='size-4' />
                  {t(paper ? 'ninjaHideReceipt' : 'ninjaOpenBill')}
                </button>
              )}
              {/* The receipt, printed out inside the card under its button, as a transaction's is, rather than a page of its own */}
              <AnimatePresence initial={false}>
                {paper && !forming && (
                  <motion.div
                    key='paper'
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={springSoft}
                    className='overflow-hidden'
                  >
                    <div className='px-1 pt-3 pb-3 [&_[data-paper]]:drop-shadow-[0_2px_6px_rgb(0_0_0/0.12)]'>
                      <BillReceipt ticketId={Number(bill.id)} bill={bill} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The way to open and close it, where it opens: under the orders while they are stacked, under all of it once open */}
        {stackSize > 0 && hasMore && (
          <button
            type='button'
            aria-expanded={fanned}
            onClick={() => setFanned((f) => !f)}
            className='text-muted-foreground text-caption -mt-1 flex h-9 items-center justify-center gap-1.5 rounded-full font-semibold'
          >
            {fanned
              ? t('billHideDetails')
              : rounds.length > 1
                ? `${t('ninjaRoundCount', { count: String(rounds.length) })} · ${t('billShowDetails')}`
                : t('billShowDetails')}
            <motion.span animate={{ rotate: fanned ? 180 : 0 }} transition={spring} className='grid place-items-center'>
              <ChevronDown className='size-4' />
            </motion.span>
          </button>
        )}
      </Surface>

      {/* A delivery's bill is the rider's to collect: said, so an open bill is not taken for one to pay here */}
      {open && bill.collectsAtDoor && (
        <p className='text-muted-foreground text-caption px-4 pt-3 text-center'>{t('payWhyAtDoor')}</p>
      )}

      {/* Paying from the phone, where the business takes it: tucked under the slab, as the order sheet tucks under the dock */}
      {open && !forming && !bill.collectsAtDoor && (
        // With the bill flat on a sheet there is no slab to tuck under: it stands under the bill, whole
        <div className='[&>*]:bg-muted -mt-6 empty:hidden in-data-on-slab:mt-4 [&>*]:rounded-t-none [&>*]:rounded-b-[1.5rem] [&>*]:pt-9 in-data-on-slab:[&>*]:rounded-t-[1.5rem] in-data-on-slab:[&>*]:pt-4'>
          <BillPayBar bill={bill} />
        </div>
      )}

      {/* A paid bill is the thanks: the stars for the rounds on it, at the one moment the customer is already looking */}
      {settled && ordersById && (
        <div className='px-2 pt-2 empty:hidden'>
          <BillStars bill={bill} ordersById={ordersById} />
        </div>
      )}
    </div>
  )
}
