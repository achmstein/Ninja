import { type ShiftView } from '@ninja/api/sales'
import { Separator } from '@ninja/ui/separator'
import { useFeatures } from '@/lib/brand'
import { useLocale, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { formatWhen } from '@/lib/when'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Stat, StatStrip } from '@/components/stat-strip'
import { When } from '@/components/when'
import { drawerSum } from '../drawer'
import { tenderLabelKey } from './tender'
import { TenderBadge } from './tender-badge'

/**
 * Over/short verdict badge: green when the drawer is over or balanced,
 * red when short. Shared by the report and the closed-shift rows.
 */
export function OverShortBadge({ value }: { value: number }) {
  const t = useT()
  return (
    <Badge
      className={cn(
        'border-transparent tabular-nums',
        value >= 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'
      )}
    >
      {value === 0
        ? t('drawerBalanced')
        : `${t(value > 0 ? 'drawerOver' : 'drawerShort')} ${formatEgp(Math.abs(value))}`}
    </Badge>
  )
}

/**
 * The shift figures as the till prints them: the live X view of an open
 * shift leads with what should be in the drawer; a closed one leads with the
 * frozen expected-vs-counted verdict (and, when an offline sale's cash came
 * in after the close, that late cash and the verdict with it). Sales read
 * gross (what customers paid) then net (less every refund); the drawer is
 * its own sum, term by term, adding up to Expected. The drawer is opened,
 * moved and counted from the till; a manager puts a mistake right from the
 * sheet around this (a movement voided, the float or the count corrected).
 */
export function ShiftReport({
  shift,
  onVoidMovement,
}: {
  shift: ShiftView
  /** Given, each cash movement still standing offers Void */
  onVoidMovement?: (movementId: number) => void
}) {
  const t = useT()
  // Tabs off: no tab payment line of its own, unless some came in while it was on
  const showTabs =
    useFeatures().tabs === true || toNumber(shift.tabPaymentsTotal) !== 0 || toNumber(shift.cashTabPayments) !== 0
  const locale = useLocale()

  const formatAt = (value: string | null | undefined) => (value ? formatWhen(value, 'dateTime', locale, t) : '')

  const closed = shift.status === 'Closed'
  const overShort = toNumber(shift.overShort)
  const tenders = shift.tenderTotals ?? []
  const tabTenders = shift.tabPaymentTenderTotals ?? []
  const tabPayments = shift.tabPayments ?? []
  const movements = shift.movements ?? []
  const drawer = drawerSum(shift)
  const lateCash = toNumber(shift.lateCash)
  const gross = toNumber(shift.grossSales ?? shift.salesTotal)
  const net = shift.netSales != null ? toNumber(shift.netSales) : gross - toNumber(shift.refundsTotal)

  return (
    <div className='flex flex-col gap-5'>
      {closed ? (
        <StatStrip>
          <Stat label={t('expected')} value={formatEgp(shift.expectedCash ?? shift.expectedInDrawer)} />
          <Stat label={t('counted')} value={formatEgp(shift.closingCount)} />
          <Stat
            label={t('overShort')}
            value={
              overShort === 0 ? t('drawerBalanced') : `${overShort > 0 ? '+' : '−'}${formatEgp(Math.abs(overShort))}`
            }
            tone={overShort >= 0 ? 'positive' : 'negative'}
          />
          {/* An offline sale's cash that reached the shift after it closed */}
          {lateCash !== 0 && <Stat label={t('lateCash')} value={formatEgp(lateCash)} />}
          {lateCash !== 0 && shift.adjustedOverShort != null && (
            <Stat
              label={t('adjustedOverShort')}
              value={`${toNumber(shift.adjustedOverShort) >= 0 ? '+' : '−'}${formatEgp(Math.abs(toNumber(shift.adjustedOverShort)))}`}
              tone={toNumber(shift.adjustedOverShort) >= 0 ? 'positive' : 'negative'}
            />
          )}
        </StatStrip>
      ) : (
        <Stat size='hero' label={t('expectedInDrawer')} value={formatEgp(shift.expectedInDrawer)} />
      )}

      {shift.correctedAt && (
        <p className='bg-muted/50 text-muted-foreground rounded-md px-3 py-2 text-xs'>
          {t('shiftCorrectedNote', { by: shift.correctedBy ?? '', reason: shift.correctionReason ?? '' })}
          {shift.openingFloatWas != null && ` ${t('shiftFloatWas', { amount: formatEgp(shift.openingFloatWas) })}`}
          {closed &&
            shift.closingCountWas != null &&
            ` ${t('shiftCountWas', { amount: formatEgp(shift.closingCountWas) })}`}
        </p>
      )}

      <div className='text-sm'>
        <div className='flex items-center justify-between gap-4 py-1'>
          <span className='text-muted-foreground'>{t('openedAt')}</span>
          <span className='text-end'>
            <span className='tabular-nums'>{formatAt(shift.openedAt)}</span>
            {shift.openedBy && <span className='text-muted-foreground'> · {shift.openedBy}</span>}
          </span>
        </div>
        {closed && (
          <div className='flex items-center justify-between gap-4 py-1'>
            <span className='text-muted-foreground'>{t('closedAt')}</span>
            <span className='text-end'>
              <span className='tabular-nums'>{formatAt(shift.closedAt)}</span>
              {shift.closedBy && <span className='text-muted-foreground'> · {shift.closedBy}</span>}
            </span>
          </div>
        )}
      </div>

      <StatStrip>
        <Stat label={t('posTicketsSettled')} value={String(toNumber(shift.ticketsSettled))} />
        <Stat label={t('grossSalesBeforeRefunds')} value={formatEgp(gross)} />
        {toNumber(shift.discounts) > 0 && <Stat label={t('discountsTotal')} value={formatEgp(shift.discounts)} />}
        <Stat label={t('refundsAllTenders')} value={formatEgp(shift.refundsTotal)} />
        <Stat label={t('netSalesAfterRefunds')} value={formatEgp(net)} />
        <Stat label={t('changeGiven')} value={formatEgp(shift.changeGiven)} />
        {showTabs && <Stat label={t('tabPayments')} value={formatEgp(shift.tabPaymentsTotal)} />}
      </StatStrip>

      {/* The drawer, term by term, adding up to what should be in it */}
      <section>
        <h4 className='mb-1 text-sm font-medium'>{t('drawerFormula')}</h4>
        <dl className='text-sm'>
          {drawer.terms
            .filter((term) => term.key !== 'tabs' || showTabs)
            .map((term, index) => (
              <div key={term.key} className='flex items-center justify-between gap-4 py-1'>
                <dt className='text-muted-foreground'>{t(term.labelKey)}</dt>
                <dd className='tabular-nums'>
                  {index === 0 ? '' : term.sign > 0 ? '+ ' : '− '}
                  {formatEgp(term.amount)}
                </dd>
              </div>
            ))}
          <div className='flex items-center justify-between gap-4 border-t pt-2 font-semibold'>
            <dt>{t(closed ? 'expected' : 'expectedInDrawer')}</dt>
            <dd className='tabular-nums'>
              {formatEgp(closed ? (shift.expectedCash ?? shift.expectedInDrawer) : shift.expectedInDrawer)}
            </dd>
          </div>
        </dl>
      </section>

      {tenders.length > 0 && (
        <section>
          <h4 className='mb-1 text-sm font-medium'>{t('billsByTender')}</h4>
          <ul className='divide-y text-sm'>
            {tenders.map((total) => {
              const key = tenderLabelKey(total.tender)
              return (
                <li key={total.tender} className='flex items-center justify-between gap-4 py-2'>
                  <span>
                    {key ? t(key) : total.tender}
                    <span className='text-muted-foreground tabular-nums'> × {toNumber(total.count)}</span>
                  </span>
                  <span className='font-semibold tabular-nums'>{formatEgp(total.amount)}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Account tabs paid at the counter: part of the drawer, not of sales */}
      {(tabTenders.length > 0 || tabPayments.length > 0) && (
        <section>
          <h4 className='mb-1 text-sm font-medium'>{t('tabPayments')}</h4>
          {tabTenders.length > 0 && (
            <ul className='divide-y text-sm'>
              {tabTenders.map((total) => {
                const key = tenderLabelKey(total.tender)
                return (
                  <li key={total.tender} className='flex items-center justify-between gap-4 py-2'>
                    <span>
                      {key ? t(key) : total.tender}
                      <span className='text-muted-foreground tabular-nums'> × {toNumber(total.count)}</span>
                    </span>
                    <span className='font-semibold tabular-nums'>{formatEgp(total.amount)}</span>
                  </li>
                )
              })}
            </ul>
          )}
          {tabPayments.length > 0 && (
            <>
              <Separator className='my-2' />
              <ul className='divide-y text-sm'>
                {tabPayments.map((payment) => (
                  <li key={String(payment.id)} className='flex items-center justify-between gap-3 py-2'>
                    <div className='flex min-w-0 items-center gap-2'>
                      <TenderBadge tender={payment.tender} />
                      {payment.customerName && (
                        <span className='text-muted-foreground truncate text-xs'>{payment.customerName}</span>
                      )}
                    </div>
                    <span className='font-medium tabular-nums'>{formatEgp(payment.amount)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section>
        <h4 className='mb-1 text-sm font-medium'>{t('drawerMovements')}</h4>
        {movements.length === 0 ? (
          <p className='text-muted-foreground py-2 text-sm'>{t('noMovements')}</p>
        ) : (
          <ul className='divide-y text-sm'>
            {movements.map((movement, index) => {
              const isOut = movement.type === 'PayOut'
              const voided = movement.voidedAt != null
              return (
                <li key={index} className='flex items-center justify-between gap-4 py-2'>
                  <div className='min-w-0'>
                    <div className={cn('truncate', voided && 'text-muted-foreground line-through')}>
                      {movement.reason}
                    </div>
                    <div className='text-muted-foreground truncate text-xs'>
                      {t(isOut ? 'payOut' : 'payIn')}
                      {movement.recordedAt && (
                        <>
                          {' · '}
                          <When value={movement.recordedAt} mode='time' />
                        </>
                      )}
                    </div>
                    {voided && (
                      <div className='text-destructive text-xs'>
                        {t('voidedBecause', { reason: movement.voidReason ?? '' })}
                      </div>
                    )}
                  </div>
                  <div className='flex shrink-0 items-center gap-1'>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        voided ? 'text-muted-foreground line-through' : isOut ? 'text-destructive' : 'text-success'
                      )}
                    >
                      {isOut ? '−' : '+'}
                      {formatEgp(movement.amount)}
                    </span>
                    {onVoidMovement && !voided && toNumber(movement.id) > 0 && (
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        className='text-muted-foreground hover:text-destructive h-7 px-2'
                        onClick={() => onVoidMovement(toNumber(movement.id))}
                      >
                        {t('voidAction')}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
