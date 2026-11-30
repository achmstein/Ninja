import { Gamepad2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Skeleton } from '@/components/ui/skeleton'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Empty, SectionLabel } from '@/components/ninja/page/parts'
import type { StaysPage } from '../use-stays-page'
import { StayCard } from './stay-card'

/** Ninja's stays page: one list by shift day, newest first, each a card (a running one the slab) */
export function StaysScreen({ isLoading, days }: StaysPage) {
  const t = useT()
  return (
    <NinjaPage title={t('sessions')} back='/profile' push='stays'>
      {isLoading ? (
        <div className='flex flex-col gap-4'>
          {[...Array(3)].map((_, i) => (
            <div key={i} className='bg-muted flex flex-col gap-3 rounded-[1.5rem] p-5'>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='h-8 w-24' />
              <Skeleton className='h-3 w-20' />
            </div>
          ))}
        </div>
      ) : days.length === 0 ? (
        <Empty icon={Gamepad2} title={t('noSessionsYet')} />
      ) : (
        <Rise className='flex flex-col gap-4'>
          {days.map((day) => (
            <div key={day.label} className='flex flex-col gap-3'>
              {day.label && (
                <RiseItem>
                  <SectionLabel className='pt-1'>{day.label}</SectionLabel>
                </RiseItem>
              )}
              {day.stays.map((stay) => (
                <RiseItem key={String(stay.id)}>
                  <StayCard stay={stay} />
                </RiseItem>
              ))}
            </div>
          ))}
        </Rise>
      )}
    </NinjaPage>
  )
}
