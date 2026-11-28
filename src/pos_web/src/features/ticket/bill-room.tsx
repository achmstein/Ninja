import type { StayViewModel } from '@ninja/api/spaces'
import { useT } from '@/lib/i18n'
import { Skeleton } from '@/components/ui/skeleton'
import { EndedTime } from '@/features/places/ended-time'
import { StayBar } from '@/features/places/stay-bar'
import { StayMembers } from '@/features/places/stay-members'

/**
 * The room beside its bill, while there is one: running, its whole panel; ended with
 * the bill still open, the time it came to where the clock stood (its money is a line
 * on the bill now), and the people, still editable so every share finds its tab. Until
 * the stay arrives, its shape. Nothing when the bill has no room to show.
 */
export function BillRoom({
  loading,
  running,
  ended,
}: {
  loading: boolean
  running: StayViewModel | undefined
  ended: StayViewModel | undefined
}) {
  if (loading) return <Skeleton className='h-44 rounded-xl' />
  if (running) return <StayBar stay={running} />
  if (ended) return <EndedRoom stay={ended} />
  return null
}

function EndedRoom({ stay }: { stay: StayViewModel }) {
  const t = useT()
  return (
    <div className='flex flex-col gap-6'>
      <EndedTime stay={stay} />
      <div className='flex flex-col gap-2'>
        <h2 className='text-muted-foreground type-label'>{t('inTheRoom')}</h2>
        <StayMembers stay={stay} />
      </div>
    </div>
  )
}
