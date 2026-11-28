import { Link } from '@tanstack/react-router'
import type { TenantSummary, TenantUsage } from '@ninja/api/control'
import { megabytes, useFormat } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { billingStanding, planLabelKey, type BillingTone } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { KindBadge, StatusBadge, SubscriptionBadge, UpdateBadge } from '@/components/tenant-badges'

const COLUMNS = 10

// The date column speaks in the same colours as the badges: rose is stopped,
// red needs chasing, amber is about to lapse, quiet is fine.
const dueToneClass: Record<BillingTone, string> = {
  stopped: 'text-rose-700 dark:text-rose-400',
  overdue: 'text-destructive',
  soon: 'text-amber-700 dark:text-amber-400',
  ok: 'text-muted-foreground',
  none: 'text-muted-foreground',
}

/**
 * The day a tenant runs out and how far off that is. A bare date makes the
 * reader compare every row against today; the line underneath is the part
 * that can actually be scanned, and it stays quiet while there is nothing
 * to say.
 */
function DueCell({ tenant }: { tenant: TenantSummary }) {
  const t = useT()
  const format = useFormat()
  const { due, days, tone } = billingStanding(tenant)

  if (!due) return <span className='text-muted-foreground'>—</span>
  const loud = tone !== 'ok' && tone !== 'none' && days !== null

  return (
    <div className='flex flex-col'>
      <span className='text-muted-foreground'>{format.date(due)}</span>
      {loud && (
        <span className={cn('tabular-nums', dueToneClass[tone])}>
          {days < 0 ? t('overdueDays', { count: -days }) : days === 0 ? t('dueToday') : t('dueInDays', { count: days })}
        </span>
      )}
    </div>
  )
}

type TenantsTableProps = {
  tenants: TenantSummary[]
  /** Per-stack usage from the capacity snapshot, matched by slug */
  usage: TenantUsage[]
  loading: boolean
}

/** Every tenant, newest first, with what its stack takes in memory. */
export function TenantsTable({ tenants, usage, loading }: TenantsTableProps) {
  const t = useT()

  const memoryBySlug = new Map(usage.filter((u) => u.slug).map((u) => [u.slug, Number(u.memoryMb)]))

  if (!loading && tenants.length === 0) {
    return (
      <Empty className='border'>
        <EmptyHeader>
          <EmptyTitle>{t('noTenants')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className='rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('name')}</TableHead>
            <TableHead>{t('slug')}</TableHead>
            <TableHead>{t('kind')}</TableHead>
            <TableHead>{t('plan')}</TableHead>
            <TableHead>{t('status')}</TableHead>
            {/* The money, as two columns side by side: where it stands, and until when */}
            <TableHead>{t('subscriptionStatus')}</TableHead>
            <TableHead>{t('expiresOrPaidThrough')}</TableHead>
            <TableHead>{t('memory')}</TableHead>
            <TableHead>{t('customerUrl')}</TableHead>
            <TableHead>{t('lastError')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={COLUMNS}>
                  <Skeleton className='h-5 w-full' />
                </TableCell>
              </TableRow>
            ))}
          {tenants.map((tenant) => {
            const name = tenant.nameEn || tenant.nameAr || tenant.slug
            const memory = memoryBySlug.get(tenant.slug)
            return (
              <TableRow key={tenant.slug}>
                <TableCell className='font-medium'>
                  <Link
                    to='/t/$slug'
                    params={{ slug: tenant.slug }}
                    className='inline-flex items-center gap-2 hover:underline'
                  >
                    {/* The business's mark on a white tile, the way its app icon is cut; the initial until a stack serves one */}
                    <Avatar className='ring-border rounded-md bg-white ring-1'>
                      <AvatarImage src={tenant.logoUrl ?? undefined} alt='' className='object-contain p-0.5' />
                      <AvatarFallback className='bg-muted rounded-md font-semibold'>
                        {name.trim().charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {name}
                  </Link>
                </TableCell>
                <TableCell className='text-muted-foreground font-mono text-xs'>{tenant.slug}</TableCell>
                <TableCell>
                  <KindBadge kind={tenant.kind} isDrill={tenant.isDrill} />
                </TableCell>
                <TableCell className='text-xs'>{t(planLabelKey[tenant.plan])}</TableCell>
                {/* What the stack is doing */}
                <TableCell>
                  <div className='flex flex-wrap gap-1'>
                    <StatusBadge status={tenant.status} />
                    {tenant.update?.behind && (
                      <UpdateBadge services={tenant.update.services} newerTag={tenant.update.newerTag} />
                    )}
                  </div>
                </TableCell>
                {/* Where it stands on money, its own column so it reads down the page */}
                <TableCell>
                  <SubscriptionBadge status={tenant.subscription} />
                </TableCell>
                <TableCell className='text-xs'>
                  <DueCell tenant={tenant} />
                </TableCell>
                <TableCell className='text-muted-foreground text-xs tabular-nums'>
                  {memory !== undefined ? megabytes(memory) : ''}
                </TableCell>
                <TableCell>
                  <a
                    href={tenant.customerUrl}
                    target='_blank'
                    rel='noreferrer'
                    className='text-muted-foreground hover:text-foreground text-xs hover:underline'
                  >
                    {tenant.customerUrl.replace(/^https?:\/\//, '')}
                  </a>
                </TableCell>
                <TableCell className='text-destructive max-w-64 truncate text-xs' title={tenant.lastError ?? undefined}>
                  {tenant.lastError}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
