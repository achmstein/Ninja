import { Award, Loader2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Empty, Panel, SectionLabel, Slab } from '@/components/ninja/page/parts'
import { PointsRing } from '@/components/ninja/page/points-ring'
import type { LoyaltyPage } from '../use-loyalty-page'

const pointsFormat = new Intl.NumberFormat('en-US')

/** Ninja's points page: the balance as a ring round towards the next tier, on the dock's slab */
export function LoyaltyScreen(page: LoyaltyPage) {
  const t = useT()
  return (
    <NinjaPage title={t('loyaltyRewards')} back='/profile' push='loyalty'>
      {page.status === 'loading' ? (
        <Skeleton className='h-44 rounded-[1.75rem]' />
      ) : page.status === 'join' ? (
        <Empty icon={Award} title={t('joinOurLoyaltyProgram')}>
          <Button size='lg' className='rounded-full px-8' disabled={page.joining} onClick={page.join}>
            {page.joining && <Loader2 className='size-4 animate-spin' />}
            {t('joinNow')}
          </Button>
        </Empty>
      ) : (
        <Rise className='flex flex-col gap-5'>
          <RiseItem>
            <Slab className='isolate flex flex-col items-center gap-4 py-7 text-center'>
              <PointsRing points={page.points} progress={page.progress} label={t('pts')} size={148} />
              <div className='flex flex-col items-center gap-1.5'>
                <div className='text-note inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 font-bold text-amber-300'>
                  <Award className='size-4' />
                  {page.tierName}
                </div>
                {/* The key carries its own "{points}" placeholder and label */}
                <span className='text-note opacity-60'>{t('lifetimePoints', { points: page.lifetime })}</span>
                {page.toNextTier && <span className='text-note opacity-80'>{page.toNextTier}</span>}
              </div>
            </Slab>
          </RiseItem>

          <RiseItem className='flex flex-col gap-2'>
            <SectionLabel>{t('recentActivity')}</SectionLabel>
            {page.moves.length === 0 ? (
              <Panel>
                <p className='text-muted-foreground text-note py-8 text-center'>{t('noTransactionsYet')}</p>
              </Panel>
            ) : (
              <Panel className='divide-border/60 flex flex-col divide-y overflow-hidden'>
                {page.moves.map((move) => {
                  const earned = move.points >= 0
                  return (
                    <div key={move.id} className='flex items-center gap-3 px-4 py-3'>
                      <div className='min-w-0 flex-1'>
                        <div className='text-body font-semibold'>{move.label}</div>
                        <div className='text-muted-foreground text-caption line-clamp-2'>{move.detail}</div>
                      </div>
                      {/* Earned in green, spent in red, like the app */}
                      <span
                        className={cn(
                          'text-note shrink-0 rounded-full px-2.5 py-1 font-bold tabular-nums',
                          earned
                            ? 'bg-emerald-600/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-destructive/10 text-destructive'
                        )}
                      >
                        {earned ? '+' : '−'}
                        {pointsFormat.format(Math.abs(move.points))}
                      </span>
                    </div>
                  )
                })}
              </Panel>
            )}
          </RiseItem>
        </Rise>
      )}
    </NinjaPage>
  )
}
