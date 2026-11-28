import { Building2, CalendarCheck, ChevronRight, Clock, QrCode, UserCheck } from 'lucide-react'
import { type BranchResponse } from '@ninja/api/tenant'
import { useFeatures, useIsCloudKitchen } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusChip } from '@/components/status-chip'

/**
 * A branch as one line of the list: its name and state, where it is, and
 * how it runs as small quiet facts. The row opens the branch; ⋯ holds the
 * quick ways into its dialogs.
 */
export function BranchRow({
  branch,
  onOpen,
  actions,
}: {
  branch: BranchResponse
  onOpen: () => void
  actions: React.ReactNode
}) {
  const t = useT()
  const localized = useLocalized()
  const features = useFeatures()
  const cloudKitchen = useIsCloudKitchen()
  const where = [localized(branch.address), branch.phone].filter(Boolean).join(' · ')

  return (
    <div
      role='button'
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
      className='hover:bg-muted/40 focus-visible:bg-muted/40 flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors outline-none sm:px-5'
    >
      <span
        className={cn('bg-muted grid size-10 shrink-0 place-items-center rounded-lg', !branch.isActive && 'opacity-50')}
      >
        <Building2 className='text-muted-foreground size-4' />
      </span>
      <div className='min-w-0 flex-1'>
        <div className='flex min-w-0 items-center gap-2'>
          <span className={cn('truncate text-sm font-medium', !branch.isActive && 'text-muted-foreground')}>
            {localized(branch.name)}
          </span>
          {/* Only what needs noticing: a branch switched off, or not taking QR orders. An open one says nothing */}
          {!branch.isActive ? (
            <StatusChip tone='muted'>{t('inactive')}</StatusChip>
          ) : !branch.isOrderingEnabled ? (
            <StatusChip tone='warning'>{t('branchOrdersPaused')}</StatusChip>
          ) : null}
        </div>
        {where && <div className='text-muted-foreground mt-0.5 truncate text-xs'>{where}</div>}
        {branch.isActive && (
          <div className='text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs'>
            {branch.isOrderingEnabled && <Fact icon={QrCode}>{t('branchTakingOrders')}</Fact>}
            {features.reservations && branch.isReservationsEnabled && (
              <Fact icon={CalendarCheck}>{t('reservationsEnabled')}</Fact>
            )}
            {!cloudKitchen && branch.requireSignInForTableOrders && (
              <Fact icon={UserCheck}>{t('branchSignInForTables')}</Fact>
            )}
            <Fact icon={Clock}>
              {t('branchDayStartsAt', {
                time: branch.dayStartTime?.slice(0, 5) ?? '',
              })}
            </Fact>
          </div>
        )}
      </div>
      {actions}
      <ChevronRight className='text-muted-foreground hidden size-4 shrink-0 sm:block rtl:rotate-180' />
    </div>
  )
}

function Fact({
  icon: Icon,
  muted = false,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  muted?: boolean
  children: React.ReactNode
}) {
  return (
    <span className={cn('inline-flex items-center gap-1', muted && 'text-muted-foreground/60')}>
      <Icon className='size-3.5' />
      {children}
    </span>
  )
}

export function ListSkeleton() {
  return (
    <ul className='bg-card divide-border/60 divide-y overflow-hidden rounded-xl shadow-sm'>
      {[...Array(3)].map((_, i) => (
        <li key={i} className='flex items-center gap-3 px-4 py-3.5 sm:px-5'>
          <Skeleton className='size-10 rounded-lg' />
          <div className='flex-1 space-y-2'>
            <Skeleton className='h-4 w-1/3' />
            <Skeleton className='h-3 w-1/2' />
          </div>
        </li>
      ))}
    </ul>
  )
}
