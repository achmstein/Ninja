import { createFileRoute } from '@tanstack/react-router'
import { Gamepad2 } from 'lucide-react'
import { type StayViewModel } from '@ninja/api/spaces'
import { useSelectedBranch } from '@/lib/branch'
import { businessDayDate } from '@/lib/business-day'
import { useLanguage, useT } from '@/lib/i18n'
import { Skeleton } from '@/components/ui/skeleton'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Empty, SectionLabel } from '@/components/ninja/page/parts'
import { RequireFeature } from '@/components/require-feature'
import { RequireAuth } from '@/features/auth/components/require-auth'
import { StayCard } from '@/features/places/components/stay-card'
import { useMyStays } from '@/features/places/stays'

export const Route = createFileRoute('/stays')({
  component: () => (
    <RequireFeature feature='timeBilling'>
      <RequireAuth>
        <StaysPage />
      </RequireAuth>
    </RequireFeature>
  ),
})

/** When the stay's clock started */
function startOf(stay: StayViewModel): Date | null {
  const raw = stay.startedAt ?? stay.createdAt
  return raw ? new Date(raw) : null
}

/** The customer's time at the business's rooms and stations, all of it in one
 *  list by shift day (Today, Yesterday, a date), newest first, each a card
 *  (a running one the slab). */
function StaysPage() {
  const t = useT()
  const { data: stays = [], isLoading } = useMyStays()
  return (
    <NinjaPage title={t('sessions')} back='/profile' push='stays'>
      <StayList stays={stays} isLoading={isLoading} />
    </NinjaPage>
  )
}

function StayList({ stays, isLoading }: { stays: StayViewModel[]; isLoading: boolean }) {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const branch = useSelectedBranch()

  if (isLoading) {
    return (
      <div className='flex flex-col gap-4'>
        {[...Array(3)].map((_, i) => (
          <div key={i} className='bg-muted flex flex-col gap-3 rounded-[1.5rem] p-5'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-8 w-24' />
            <Skeleton className='h-3 w-20' />
          </div>
        ))}
      </div>
    )
  }

  if (stays.length === 0) return <Empty icon={Gamepad2} title={t('noSessionsYet')} />

  // A stay before the day's start hour belongs to the day before (the
  // bills page's rule)
  const shiftDay = (date: Date): Date => businessDayDate(date, branch)
  const todayShift = shiftDay(new Date())
  const yesterdayShift = new Date(todayShift)
  yesterdayShift.setDate(yesterdayShift.getDate() - 1)
  const labelFor = (day: Date): string => {
    if (day.getTime() === todayShift.getTime()) return t('today')
    if (day.getTime() === yesterdayShift.getTime()) return t('yesterday')
    return day.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    })
  }

  const groups: Array<{ label: string; stays: StayViewModel[] }> = []
  for (const stay of stays) {
    const start = startOf(stay)
    const label = start ? labelFor(shiftDay(start)) : ''
    const group = groups.at(-1)
    if (group && group.label === label) group.stays.push(stay)
    else groups.push({ label, stays: [stay] })
  }

  return (
    <Rise className='flex flex-col gap-4'>
      {groups.map((group) => (
        <div key={group.label} className='flex flex-col gap-3'>
          {group.label && (
            <RiseItem>
              <SectionLabel className='pt-1'>{group.label}</SectionLabel>
            </RiseItem>
          )}
          {group.stays.map((stay) => (
            <RiseItem key={String(stay.id)}>
              <StayCard stay={stay} />
            </RiseItem>
          ))}
        </div>
      ))}
    </Rise>
  )
}
