import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, ChevronRight, CircleAlert, Wallet } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { usePrice, useT } from '@/lib/i18n'
import { springSoft } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { Odometer } from '@/components/ninja/odometer'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Panel, SectionLabel, Slab } from '@/components/ninja/page/parts'
import { BillReceipt } from '@/features/bills/public'
import type { AccountMove, AccountPage } from '../use-account-page'

// As the app: amounts in the ledger always use western digits ('#,##0.00')
const amountFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Ninja's house tab: the balance on the dock's slab, and what moved it underneath */
export function AccountScreen({ loading, balance, movesLoading, moves }: AccountPage) {
  const t = useT()
  return (
    <NinjaPage title={t('transactions')} back='/profile' push='account'>
      {loading ? (
        <Skeleton className='h-40 rounded-[1.75rem]' />
      ) : (
        <Rise className='flex flex-col gap-5'>
          <RiseItem>
            <BalanceSlab balance={balance} />
          </RiseItem>
          <RiseItem className='flex flex-col gap-2'>
            <SectionLabel>{t('recentActivity')}</SectionLabel>
            {movesLoading ? (
              <Skeleton className='h-48 rounded-[1.5rem]' />
            ) : moves.length === 0 ? (
              <Panel>
                <p className='text-muted-foreground text-note py-8 text-center'>{t('noTransactionsYet')}</p>
              </Panel>
            ) : (
              <Panel className='divide-border/60 flex flex-col divide-y overflow-hidden'>
                {moves.map((move) => (
                  <LedgerRow key={move.id} move={move} />
                ))}
              </Panel>
            )}
          </RiseItem>
        </Rise>
      )}
    </NinjaPage>
  )
}

/**
 * The balance as the page's one big thing, as the app's card has it: red
 * when the customer owes, green when in credit, plain when settled. The
 * slab is dark on a light page and light on a dark one, so each colour
 * takes the shade that reads on it.
 */
function BalanceSlab({ balance }: { balance: number }) {
  const t = useT()
  const price = usePrice()
  const owes = balance > 0
  const hasCredit = balance < 0
  const tone = owes ? 'text-red-400' : hasCredit ? 'text-emerald-400' : ''
  const Icon = owes ? CircleAlert : hasCredit ? Check : Wallet

  return (
    <Slab className='isolate flex flex-col gap-2 py-7'>
      {/* The tab's mark, large and faint in the corner, as a place's card wears its own */}
      <Wallet className='pointer-events-none absolute -end-6 -bottom-10 -z-10 size-44 -rotate-12 opacity-[0.07]' />
      {/* A glow of the balance's colour behind it; it does not move */}
      {(owes || hasCredit) && (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute -end-16 -top-20 size-56 rounded-full opacity-30 blur-3xl',
            owes ? 'bg-red-500' : 'bg-emerald-500'
          )}
        />
      )}
      <span className={cn('text-note relative flex items-center gap-2 font-semibold', tone || 'text-muted-foreground')}>
        <Icon className='size-4' />
        {owes ? t('amountDue') : hasCredit ? t('creditBalance') : t('yourBalance')}
      </span>
      <Odometer value={price(Math.abs(balance))} className={cn('text-display-lg relative font-extrabold', tone)} />
    </Slab>
  )
}

/**
 * One move on the tab: a charge (+, red) or a payment (−, green), what it
 * came from, and when. A charge the till posted from a receipt opens that
 * receipt; the rest of the ledger has nothing behind it to open.
 */
function LedgerRow({ move }: { move: AccountMove }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const isCharge = move.isCharge

  const row = (
    <>
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full',
          isCharge ? 'bg-destructive/10 text-destructive' : 'bg-emerald-600/10 text-emerald-600 dark:text-emerald-400'
        )}
      >
        {isCharge ? (
          <ArrowUpRight className='size-[18px] rtl:-scale-x-100' />
        ) : (
          <ArrowDownLeft className='size-[18px] rtl:-scale-x-100' />
        )}
      </span>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='text-body font-semibold'>{isCharge ? t('charge') : t('payment')}</span>
        <span className='text-muted-foreground text-caption line-clamp-2'>{move.detail}</span>
      </span>
      <span
        className={cn(
          'text-body shrink-0 font-bold tabular-nums',
          isCharge ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'
        )}
      >
        {isCharge ? '+' : '−'}
        {amountFormat.format(move.amount)}
      </span>
    </>
  )

  // A charge from the till has its receipt: printed out under the row, as a bill's is, not a page of its own
  if (move.ticketId == null) return <div className='flex items-center gap-3 px-4 py-3'>{row}</div>
  return (
    <div className='flex flex-col'>
      <button
        type='button'
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className='active:bg-foreground/[0.06] flex items-center gap-3 px-4 py-3 text-start transition-colors'
      >
        {row}
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={springSoft}
          className='text-muted-foreground shrink-0 rtl:-scale-x-100'
        >
          <ChevronRight className='size-4' />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key='paper'
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={springSoft}
            className='overflow-hidden'
          >
            {/* Printed inside the row's card, the paper's shadow kept tight enough for the card not to cut it */}
            <div className='px-3 pb-4 [&_[data-paper]]:drop-shadow-[0_2px_6px_rgb(0_0_0/0.12)]'>
              <BillReceipt ticketId={move.ticketId} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
