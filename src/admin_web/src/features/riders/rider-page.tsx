import { getRouteApi } from '@tanstack/react-router'
import { Motorbike, Pencil, Store } from 'lucide-react'
import { type RiderDeliveryRow } from '@ninja/api/ordering'
import { useT } from '@/lib/i18n'
import { formatEgp } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createAppColumnHelper, DataTable, DataTablePagination } from '@/components/data-table'
import { DateRangePicker } from '@/components/date-range-picker'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { MetricStrip, MetricTile } from '@/components/kit'
import { Main } from '@/components/layout/main'
import { Dot, ListRow } from '@/components/list-row'
import { Money } from '@/components/money'
import { PageHeader } from '@/components/page-header'
import { RowActions } from '@/components/row-actions'
import { StatusChip } from '@/components/status-chip'
import { When } from '@/components/when'
import { ManageBranchesDialog } from '@/features/staff/components/manage-branches-dialog'
import { addressLine, cashDifferenceTone, MAX_HISTORY_DAYS, num, stageLabel, stageTone } from './format'
import { LastSeen, PresenceChip } from './index'
import { RenameRiderDialog } from './rename-rider-dialog'
import { TimelineDialog } from './timeline-dialog'
import { useRiderPage } from './use-rider-page'

export const route = getRouteApi('/_authenticated/riders/$userId')

export const columnHelper = createAppColumnHelper<RiderDeliveryRow>()

/** Where it stands for this rider; one taken from them says when, and to whom */
export function StageCell({ row }: { row: RiderDeliveryRow }) {
  const t = useT()
  return (
    <div className='flex flex-col items-start gap-1'>
      <StatusChip tone={stageTone(row.stage)}>{t(stageLabel(row.stage))}</StatusChip>
      {row.stillWithRider === false && (
        <span className='text-muted-foreground text-xs'>
          {row.givenToRiderName && <>{t('riderGivenTo', { name: row.givenToRiderName })} · </>}
          {row.takenFromRiderAt && <When value={row.takenFromRiderAt} mode='dateTime' />}
        </span>
      )}
      {row.stage === 'Failed' && row.failureReason && (
        <span className='text-muted-foreground text-xs'>“{row.failureReason}”</span>
      )}
    </div>
  )
}

/** What they handed in, and how it stood against what was due: short in red, over in amber */
export function CashCell({ row }: { row: RiderDeliveryRow }) {
  const t = useT()
  if (row.cashCollected == null) {
    return <span className='text-muted-foreground'>—</span>
  }
  const tone = cashDifferenceTone(row.cashDifference)
  const difference = Math.abs(num(row.cashDifference))
  return (
    <Money
      value={row.cashCollected}
      sub={
        tone === 'short' ? (
          <span className='text-destructive font-medium'>{t('riderShort', { amount: formatEgp(difference) })}</span>
        ) : tone === 'over' ? (
          <span className='font-medium text-amber-600 dark:text-amber-400'>
            {t('riderOver', { amount: formatEgp(difference) })}
          </span>
        ) : (
          t('riderEven')
        )
      }
    />
  )
}

/**
 * One rider: where they stand now, what is out with them, and every
 * delivery they were given in a window (those taken from them too), a page
 * at a time, with the window's figures. A row's Timeline shows each step of
 * that delivery, with who took it.
 */
export function RiderPage(props: { userId: string }) {
  const { userId } = props
  const {
    t,
    search,
    navigate,
    timelineOrder,
    setTimelineOrder,
    overview,
    rider,
    renaming,
    setRenaming,
    isOwner,
    choosingBranches,
    setChoosingBranches,
    account,
    current,
    openNow,
    dayWindow,
    ready,
    tooWide,
    history,
    summary,
    table,
  } = useRiderPage(props)
  if (overview.data && !rider) {
    return (
      <Main>
        <PageHeader back={{ to: '/riders' }} title={t('ridersNav')} />
        <EmptyState icon={Motorbike} title={t('riderNotFound')} />
      </Main>
    )
  }

  const average = summary?.averageMinutesOutToDelivered
  const differenceTone = cashDifferenceTone(summary?.cashDifferenceTotal)

  return (
    <Main>
      <PageHeader
        back={{ to: '/riders' }}
        title={rider?.name ?? '…'}
        badge={rider && <PresenceChip status={rider.status} />}
        actions={
          rider && (
            <RowActions
              actions={[
                {
                  label: t('riderRenameAction'),
                  icon: Pencil,
                  onSelect: () => setRenaming(true),
                },
                {
                  label: t('assignedBranches'),
                  icon: Store,
                  hidden: !isOwner,
                  disabled: !account.data,
                  onSelect: () => setChoosingBranches(true),
                },
              ]}
            />
          )
        }
      >
        {rider && (
          <div className='text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm'>
            <span>{t('riderLastSeen')}:</span>
            <LastSeen rider={rider} />
            {rider.enabled === false && (
              <>
                <Dot />
                <span>{t('riderDisabled')}</span>
              </>
            )}
          </div>
        )}
      </PageHeader>
      {rider && (
        <RenameRiderDialog open={renaming} onOpenChange={setRenaming} userId={userId} name={rider.name ?? ''} />
      )}
      <ManageBranchesDialog
        user={choosingBranches ? (account.data ?? null) : null}
        onOpenChange={(open) => {
          if (!open) setChoosingBranches(false)
        }}
      />

      {/* What is out with them right now */}
      <Card className='mb-4'>
        <CardHeader>
          <CardTitle className='text-base'>{t('riderNow')}</CardTitle>
        </CardHeader>
        <CardContent>
          {current.isError ? (
            <ErrorState size='section' error={current.error} onRetry={current.refetch} />
          ) : openNow.length === 0 ? (
            <p className='text-muted-foreground text-sm'>{current.isLoading ? '…' : t('riderNothingNow')}</p>
          ) : (
            <ul className='divide-y'>
              {openNow.map((row) => (
                <li key={num(row.orderNumber)} className='py-2 first:pt-0 last:pb-0'>
                  <ListRow
                    title={
                      <span className='tabular-nums'>
                        #{num(row.orderNumber)}
                        {row.customerName && <span className='font-normal'> · {row.customerName}</span>}
                      </span>
                    }
                    meta={
                      <>
                        <span className='truncate'>{addressLine(row) || '—'}</span>
                        <Dot />
                        <When value={row.outAt ?? row.assignedAt} />
                      </>
                    }
                    trailing={<Money value={row.total} strong />}
                    trailingMeta={<StatusChip tone={stageTone(row.stage)}>{t(stageLabel(row.stage))}</StatusChip>}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className='mb-4 flex flex-wrap items-center gap-2'>
        <h2 className='me-auto text-lg font-semibold'>{t('riderHistory')}</h2>
        <DateRangePicker
          search={search}
          dayWindow={dayWindow}
          compact
          onChange={(next) =>
            navigate({
              search: (prev) => ({ ...prev, ...next, page: undefined }),
            })
          }
        />
      </div>

      {tooWide ? (
        <EmptyState compact title={t('riderWindowTooWide', { days: MAX_HISTORY_DAYS })} />
      ) : history.isError ? (
        <ErrorState
          size='section'
          title={t('riderHistoryLoadFailed')}
          error={history.error}
          onRetry={history.refetch}
        />
      ) : (
        <>
          {/* The window's figures: only what stayed theirs counts */}
          <MetricStrip className='mb-4'>
            <MetricTile
              label={t('riderSummaryDelivered')}
              loading={history.isLoading}
              value={num(summary?.delivered)}
              hint={t('riderSummaryHint')}
            />
            <MetricTile label={t('riderSummaryFailed')} loading={history.isLoading} value={num(summary?.failed)} />
            <MetricTile label={t('riderSummaryReturned')} loading={history.isLoading} value={num(summary?.returned)} />
            <MetricTile
              label={t('riderSummaryCash')}
              loading={history.isLoading}
              value={formatEgp(summary?.cashCollected)}
            />
            <MetricTile
              label={t('riderSummaryDifference')}
              loading={history.isLoading}
              value={
                <span
                  className={cn(
                    differenceTone === 'short' && 'text-destructive',
                    differenceTone === 'over' && 'text-amber-600 dark:text-amber-400'
                  )}
                >
                  {formatEgp(summary?.cashDifferenceTotal, true)}
                </span>
              }
            />
            <MetricTile
              label={t('riderSummaryAverage')}
              loading={history.isLoading}
              value={average == null ? '—' : t('riderMinutes', { n: num(average) })}
            />
          </MetricStrip>

          <DataTable
            table={table}
            isLoading={history.isLoading || !ready}
            emptyMessage={t('riderHistoryEmpty')}
            onRowClick={(row) => setTimelineOrder(num(row.original.orderNumber))}
            mobileRow={({ original: row }) => (
              <ListRow
                title={
                  <span className='tabular-nums'>
                    #{num(row.orderNumber)}
                    {row.customerName && <span className='font-normal'> · {row.customerName}</span>}
                  </span>
                }
                meta={
                  <>
                    <When value={row.assignedAt} mode='dateTime' />
                    {row.stillWithRider === false && row.givenToRiderName && (
                      <>
                        <Dot />
                        <span>{t('riderGivenTo', { name: row.givenToRiderName })}</span>
                      </>
                    )}
                  </>
                }
                trailing={<Money value={row.total} strong />}
                trailingMeta={<StatusChip tone={stageTone(row.stage)}>{t(stageLabel(row.stage))}</StatusChip>}
              />
            )}
          />

          <DataTablePagination table={table} />
        </>
      )}

      <TimelineDialog orderId={timelineOrder} onOpenChange={(open) => !open && setTimelineOrder(null)} />
    </Main>
  )
}
