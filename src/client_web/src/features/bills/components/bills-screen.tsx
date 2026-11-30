import { CircleAlert, ReceiptText, Wallet } from 'lucide-react'
import { usePrice, useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Empty } from '@/components/ninja/page/parts'
import { TileGroup, TileLink } from '@/components/ninja/page/tile-row'
import { SignInOptions } from '@/features/auth/public'
import type { BillsPage } from '../use-bills-page'
import { BillsByMonth } from './bills-history'
import { hasLiveBill, OpenBills } from './open-bills'
import { OrderGroup } from './waiting-orders'

/**
 * Ninja's bills page: the bills open now first, standing open; then the history, month by month.
 * What the business charges lands on a Sales ticket, and the till's own arithmetic is what the
 * customer sees.
 */
export function BillsScreen({ signedOut, live, owed }: BillsPage) {
  const t = useT()
  const price = usePrice()

  if (signedOut) {
    return (
      <NinjaPage title={t('ninjaYourBills')} back='/profile' push='bills'>
        <Empty icon={ReceiptText} title={t('signInForBills')} className='pb-4'>
          <div className='w-full max-w-sm'>
            <SignInOptions />
          </div>
        </Empty>
      </NinjaPage>
    )
  }

  return (
    <NinjaPage title={t('ninjaYourBills')} back='/profile' push='bills'>
      {live.loading ? (
        <BillsSkeleton />
      ) : live.failed ? (
        <Empty icon={CircleAlert} title={t('failedToLoadBills')}>
          <Button variant='outline' className='rounded-full' onClick={live.retry}>
            {t('retry')}
          </Button>
        </Empty>
      ) : !hasLiveBill(live) && live.closed.length === 0 && live.turnedDown.length === 0 ? (
        <Empty icon={ReceiptText} title={t('noBillsYet')} />
      ) : (
        <Rise className='flex flex-col gap-5'>
          {hasLiveBill(live) && (
            <RiseItem>
              <OpenBills live={live} />
            </RiseItem>
          )}
          {live.turnedDown.length > 0 && (
            <RiseItem>
              <OrderGroup title={t('statusCancelled')} orders={live.turnedDown} />
            </RiseItem>
          )}
          {owed > 0 && (
            <RiseItem>
              <TileGroup>
                <TileLink
                  to='/account'
                  icon={Wallet}
                  label={t('onYourTab')}
                  value={<span className='text-destructive text-body font-bold tabular-nums'>{price(owed)}</span>}
                />
              </TileGroup>
            </RiseItem>
          )}
          {live.closed.length > 0 && (
            <RiseItem>
              <BillsByMonth bills={live.closed} ordersById={live.ordersById} />
            </RiseItem>
          )}
        </Rise>
      )}
    </NinjaPage>
  )
}

/** Mirrors a bill card: the place line, the total, the stack under it */
function BillsSkeleton() {
  return (
    <div className='flex flex-col gap-4'>
      {[...Array(2)].map((_, i) => (
        <div key={i} className='surface flex flex-col gap-4 rounded-[1.75rem] p-5'>
          <div className='flex items-center gap-2'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='ms-auto h-6 w-16 rounded-full' />
          </div>
          <Skeleton className='h-9 w-36' />
          <Skeleton className='h-16 w-full rounded-[1.25rem]' />
        </div>
      ))}
    </div>
  )
}
