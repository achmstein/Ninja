import * as DialogPrimitive from '@radix-ui/react-dialog'
import { ArrowLeft, CheckCircle2, CloudOff, Loader2, Printer, X } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { useMoney, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { NumericKeypad } from '@/components/numeric-keypad'
import { useTab } from '@/features/customer/use-customer-card'
import { printSheets } from '@/features/printing/print-sheets'
import type { AccountHolder } from './model/settle'
import { tenderLabelKey, type Tender, type TenderName } from './tenders'

/** A payment taken on the settle page, before the settle goes */
export type PendingPayment = {
  tenderValue: number
  tenderName: TenderName
  amount: number
  /** Whose tab an account payment charges. */
  customerId?: string
  customerName?: string
}

export type SettledView = {
  receiptNumber: number
  /** Taken offline: the till's own number, the real one comes on replay */
  provisionalNumber?: string
  change: number
  /** The part that went on the customer's tab (0 when none). */
  accountAmount: number
}

export const useTenderLabel = () => {
  const t = useT()
  return (name: TenderName) => t(tenderLabelKey[name] ?? 'cash')
}

/**
 * One tab the bill can go on: the person, what they already owe (so the
 * cashier is never adding to a tab blind), and their share of this bill.
 */
function HolderButton({ holder, chosen, onChoose }: { holder: AccountHolder; chosen: boolean; onChoose: () => void }) {
  const t = useT()
  const money = useMoney()
  const { tab, noTab, isPending } = useTab(holder.id)
  const owed = toNumber(tab?.balance)

  return (
    <Button
      variant={chosen ? 'default' : 'outline'}
      className='h-auto min-h-11 justify-between px-3 py-2 text-base'
      onClick={onChoose}
    >
      <span className='truncate'>{holder.name || t('guest')}</span>
      <span className='flex shrink-0 flex-col items-end text-sm leading-tight'>
        <span className={cn('tabular-nums', !chosen && owed > 0 && 'text-destructive')}>
          {isPending ? '…' : noTab ? t('noTab') : t('owesAmount', { amount: money(Math.max(0, owed)) })}
        </span>
        {holder.subtotal > 0 && (
          <span className='tabular-nums opacity-80'>{t('thisBill', { amount: money(holder.subtotal) })}</span>
        )}
      </span>
    </Button>
  )
}

/** The settle page's frame across the top: the way back (not while the money is on its way), what is settled, its total */
export function SettleHeader({
  title,
  total,
  settled,
  busy,
  onClose,
}: {
  title?: string
  total: number
  settled: boolean
  busy: boolean
  onClose: () => void
}) {
  const t = useT()
  const money = useMoney()
  return (
    <div className='flex h-16 shrink-0 items-center gap-2 border-b px-3'>
      <Button
        variant='ghost'
        size='icon'
        className='size-12'
        aria-label={t('goBack')}
        disabled={busy}
        onClick={onClose}
      >
        {settled ? <X className='size-6' /> : <ArrowLeft className='size-6 rtl:rotate-180' />}
      </Button>
      <DialogPrimitive.Title className='min-w-0 flex-1 truncate text-xl font-bold'>
        {t('settleTitle')}
        {title && <span className='text-muted-foreground font-normal'> · {title}</span>}
      </DialogPrimitive.Title>
      <span className='text-xl font-bold tabular-nums'>{money(total)}</span>
    </div>
  )
}

/** Settled: the receipt's number, the change, what went on a tab, and Done or Print */
export function SettledPanel({ result, onDone }: { result: SettledView; onDone: () => void }) {
  const t = useT()
  const money = useMoney()
  return (
    <div className='flex flex-1 items-center justify-center overflow-y-auto p-6'>
      <div className='flex w-full max-w-md flex-col items-center gap-3 text-center'>
        <CheckCircle2 className='size-14 text-emerald-500' />
        <div className='text-2xl font-semibold'>{t('ticketSettled')}</div>
        <div className='text-3xl font-bold tabular-nums'>
          {t('receiptNumber', {
            number: result.provisionalNumber ?? result.receiptNumber,
          })}
        </div>
        {result.provisionalNumber && (
          <div className='text-muted-foreground flex items-center gap-2 text-sm'>
            <CloudOff className='size-4' />
            {t('offlineSettledHint')}
          </div>
        )}
        {result.change > 0 && (
          <div className='bg-accent w-full rounded-xl p-4'>
            <div className='text-muted-foreground text-sm'>{t('changeDue')}</div>
            <div className='text-4xl font-bold tabular-nums'>{money(result.change)}</div>
          </div>
        )}
        {result.accountAmount > 0 && (
          <div className='bg-accent w-full rounded-xl p-4'>
            <div className='text-muted-foreground text-sm'>{t('onCustomerTab')}</div>
            <div className='text-3xl font-bold tabular-nums'>{money(result.accountAmount)}</div>
          </div>
        )}
        <div className='mt-2 grid w-full grid-cols-2 gap-2'>
          <Button variant='outline' className='h-14 text-base' onClick={onDone}>
            {t('done')}
          </Button>
          <Button className='h-14 text-base' onClick={() => void printSheets()}>
            <Printer className='size-5' />
            {t('print')}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** How it is paid: the tender, whose tab, the amount, the cash notes, the keypad */
export function HowPaid({
  tenders,
  tender,
  onPickTender,
  holders,
  chosenHolder,
  onChooseHolder,
  amountStr,
  placeholder,
  onAmountChange,
  notes,
  enteredAmount,
  busy,
}: {
  tenders: readonly Tender[]
  tender: Tender
  onPickTender: (tender: Tender) => void
  holders: AccountHolder[]
  chosenHolder: AccountHolder | null
  onChooseHolder: (holder: AccountHolder) => void
  amountStr: string
  /** Shown quietly while nothing is typed */
  placeholder: string
  onAmountChange: (value: string) => void
  notes: number[]
  enteredAmount: number
  busy: boolean
}) {
  const t = useT()
  return (
    <div className='flex flex-col gap-3'>
      <div className={cn('grid gap-2', tenders.length === 4 ? 'grid-cols-2' : 'grid-cols-3')}>
        {tenders.map((option) => (
          <Button
            key={option.value}
            variant={tender.value === option.value ? 'default' : 'outline'}
            className='h-12 text-base'
            onClick={() => onPickTender(option)}
          >
            {t(option.labelKey)}
          </Button>
        ))}
      </div>

      {/* Whose tab. Always in view, even when there is only one person to
          choose: a charge must never land on a tab nobody saw. */}
      {tender.name === 'Account' && (
        <div className='grid gap-2'>
          <p className='text-muted-foreground text-sm'>{t('whoseAccount')}</p>
          {holders.map((holder) => (
            <HolderButton
              key={holder.id}
              holder={holder}
              chosen={chosenHolder?.id === holder.id}
              onChoose={() => onChooseHolder(holder)}
            />
          ))}
        </div>
      )}

      {/* Nothing typed is all that is left, shown quietly until an amount takes its place.
          The figures always read left to right; the amount sits at the end of its box in the
          screen's own direction (right in English, left in Arabic), as every other amount does */}
      <div
        dir='ltr'
        className={cn(
          'bg-muted flex h-14 items-center justify-end rounded-lg px-4 text-3xl font-bold tabular-nums rtl:justify-start',
          amountStr === '' && 'text-muted-foreground/60'
        )}
      >
        {amountStr || placeholder}
      </div>

      {/* Cash handed over, one tap: the note it was paid with */}
      {notes.length > 0 && (
        <div className='grid grid-cols-4 gap-2'>
          {notes.map((note) => {
            const picked = amountStr !== '' && enteredAmount === note
            return (
              <Button
                key={note}
                variant='outline'
                className={cn('h-12 px-1 text-base tabular-nums', picked && 'border-primary ring-primary ring-1')}
                disabled={busy}
                // A second tap on the note picked takes it back: all that is left again
                onClick={() => onAmountChange(picked ? '' : String(note))}
              >
                {note}
              </Button>
            )
          })}
        </div>
      )}

      <NumericKeypad value={amountStr} onChange={onAmountChange} />
    </div>
  )
}

/**
 * The bar across the foot, as on the bill: what is left (and the change) at
 * the start, the one button at the end. It says what the tap does: the way
 * picked, and the money it takes.
 */
export function SettleFoot({
  remaining,
  changeDue,
  action,
  tenderName,
  canAct,
  busy,
  onAct,
}: {
  remaining: number
  changeDue: number
  action: { kind: 'settle' | 'add' | 'take' | 'none'; amount: number }
  tenderName: TenderName
  canAct: boolean
  busy: boolean
  onAct: () => void
}) {
  const t = useT()
  const money = useMoney()
  const tenderLabel = useTenderLabel()
  return (
    <div className='flex shrink-0 items-center gap-2 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:flex-col max-sm:items-stretch'>
      <div className='grid min-w-0 flex-1 gap-0.5 text-lg sm:max-w-sm'>
        <div className='flex items-center justify-between gap-4'>
          <span className='text-muted-foreground'>{t('remaining')}</span>
          <span
            className={cn(
              'font-bold tabular-nums transition-colors',
              remaining > 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'
            )}
          >
            {money(remaining)}
          </span>
        </div>
        {changeDue > 0 && (
          <div className='flex items-center justify-between gap-4'>
            <span className='text-muted-foreground'>{t('changeDue')}</span>
            <span className='font-bold text-emerald-600 tabular-nums dark:text-emerald-400'>{money(changeDue)}</span>
          </div>
        )}
      </div>
      <div className='flex gap-2 sm:ms-auto'>
        <Button
          className='h-14 min-w-72 justify-between gap-4 px-6 text-lg max-sm:min-w-0 max-sm:flex-1'
          disabled={!canAct}
          onClick={onAct}
        >
          <span className='flex min-w-0 items-center gap-2'>
            {busy && <Loader2 className='size-5 shrink-0 animate-spin' />}
            <span className='truncate'>
              {action.kind === 'add'
                ? t('settleAddPayment', { tender: tenderLabel(tenderName) })
                : action.kind === 'settle'
                  ? t('settleAction')
                  : t('settleTake', { tender: tenderLabel(tenderName) })}
            </span>
          </span>
          {action.kind !== 'settle' && (
            <span className='tabular-nums'>{money(action.kind === 'add' ? action.amount : remaining)}</span>
          )}
        </Button>
      </div>
    </div>
  )
}
