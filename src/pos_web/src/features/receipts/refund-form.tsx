import { Banknote, Check, CreditCard, Minus, Plus, Smartphone, User } from 'lucide-react'
import { Button } from '@ninja/ui/button'
import { Input } from '@ninja/ui/input'
import { useLocalized, useT } from '@/lib/i18n'
import { useMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { useRefund } from '@/features/ticket/public'

const label = 'text-muted-foreground type-label pt-4 pb-1'

/**
 * Refunding a receipt: the lines left to give back (a tap ticks one, and all that is left of it
 * comes back; one of several shows its count to give back fewer), why (mandatory, it is the audit
 * trail; the usual reasons are a tap), and where the money goes back: the drawer, a tab that paid,
 * or the card or InstaPay the bill was paid by
 */
export function RefundForm({ making }: { making: ReturnType<typeof useRefund> }) {
  const t = useT()
  const localized = useLocalized()
  const money = useMoney()
  const quickReasons = [t('refundReasonWrongOrder'), t('refundReasonUnhappy'), t('refundReasonUnavailable')]
  return (
    <>
      <div className='flex min-h-14 items-center justify-between gap-3'>
        <span className='text-muted-foreground type-body'>{t('refundHint', { amount: money(making.remainder) })}</span>
        <Button
          variant='outline'
          className='h-11'
          disabled={making.everythingPicked || making.lines.length === 0}
          onClick={making.pickEverything}
        >
          {t('refundEverything')}
        </Button>
      </div>
      {making.lines.length === 0 ? (
        <p className='text-muted-foreground py-10 text-center'>{t('nothingLeftToRefund')}</p>
      ) : (
        // Picked as lines are picked on an order: a tap ticks the row, and all that is left of it
        // comes back. A row with more than one shows its count once ticked, to give back fewer
        <ul className='divide-y border-y'>
          {making.lines.map((entry) => {
            const picked = entry.picked > 0
            const several = entry.left > 1 || !Number.isInteger(entry.left)
            return (
              <li key={entry.id} className={cn('flex min-h-16 items-center gap-2', picked && 'bg-accent')}>
                <button
                  type='button'
                  role='checkbox'
                  aria-checked={picked}
                  disabled={making.pending}
                  onClick={() => making.toggle(entry)}
                  className='hover:bg-accent/60 flex min-h-16 min-w-0 flex-1 items-center gap-3 px-2 py-2 text-start'
                >
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-md border',
                      picked ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/50'
                    )}
                  >
                    {picked && <Check className='size-4' />}
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='type-body block truncate font-medium'>{localized(entry.line.description)}</span>
                    <span className='text-muted-foreground type-detail block tabular-nums'>
                      {t('leftToRefund', { count: entry.left })} · {money(entry.line.unitPrice)}
                    </span>
                  </span>
                </button>
                {picked && several && (
                  <span className='flex shrink-0 items-center gap-1 pe-2'>
                    <Button
                      variant='outline'
                      size='icon'
                      className='size-11 rounded-full'
                      disabled={making.pending}
                      aria-label={t('decrease')}
                      onClick={() => making.step(entry, -1)}
                    >
                      <Minus className='size-4' />
                    </Button>
                    <span className='type-body w-10 text-center font-semibold tabular-nums'>{entry.picked}</span>
                    <Button
                      variant='outline'
                      size='icon'
                      className='size-11 rounded-full'
                      disabled={making.pending || entry.picked >= entry.left}
                      aria-label={t('increase')}
                      onClick={() => making.step(entry, 1)}
                    >
                      <Plus className='size-4' />
                    </Button>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {/* Why: mandatory, it is the audit trail. The usual ones are a tap; any other is typed */}
      <h3 className={label}>{t('reason')}</h3>
      <div className='flex flex-wrap gap-2'>
        {quickReasons.map((why) => (
          <Button
            key={why}
            variant={making.reason === why ? 'default' : 'outline'}
            className='h-11'
            onClick={() => making.setReason(why)}
          >
            {why}
          </Button>
        ))}
      </div>
      <Input
        value={making.reason}
        onChange={(e) => making.setReason(e.target.value)}
        placeholder={t('refundReasonOther')}
        className='mt-2 h-12 text-base'
        autoComplete='off'
      />

      {/* Where the money goes back: the drawer, a tab that paid, or the card or InstaPay the bill was paid by */}
      <h3 className={label}>{t('refundGoesTo')}</h3>
      <div
        className={cn(
          'grid gap-2',
          [making.offerAccount, ...making.paidBy].filter(Boolean).length > 0 && 'grid-cols-2',
          [making.offerAccount, ...making.paidBy].filter(Boolean).length > 1 && 'sm:grid-cols-3'
        )}
      >
        <Button
          variant={making.tender === 'Cash' ? 'default' : 'outline'}
          className='h-12 text-base'
          onClick={() => making.setTender('Cash')}
        >
          <Banknote className='size-5' />
          {t('cash')}
        </Button>
        {making.paidBy.map((paid) => (
          <Button
            key={paid}
            variant={making.tender === paid ? 'default' : 'outline'}
            className='h-12 text-base'
            onClick={() => making.setTender(paid)}
          >
            {paid === 'Card' ? <CreditCard className='size-5' /> : <Smartphone className='size-5' />}
            {t(paid === 'Card' ? 'card' : 'instapay')}
          </Button>
        ))}
        {making.offerAccount && (
          <Button
            variant={making.tender === 'Account' ? 'default' : 'outline'}
            className='h-12 text-base'
            disabled={making.holders.length === 0}
            onClick={() => making.setTender('Account')}
          >
            <User className='size-5' />
            {t('account')}
          </Button>
        )}
      </div>
      {making.tender === 'Account' && making.holders.length > 1 && (
        <div className='mt-2 flex flex-wrap gap-2'>
          {making.holders.map((h) => (
            <Button
              key={h.id}
              variant={making.holder?.id === h.id ? 'default' : 'outline'}
              className='h-11'
              onClick={() => making.setHolderId(h.id)}
            >
              {h.name || h.id}
            </Button>
          ))}
        </div>
      )}
    </>
  )
}
