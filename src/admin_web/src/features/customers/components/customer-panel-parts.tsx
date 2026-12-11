import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { When } from '@/components/when'
import {
  AdjustPointsDialog,
  EarnPointsDialog,
  LoyaltyTransactionList,
  tierNameKeys,
  loyaltyKeys,
  useEnrolCustomer,
  useLoyaltyTransactions,
  loyaltyService,
  tierColors,
  type LoyaltyAccount,
  type LoyaltyTier,
} from '@/features/loyalty/public'
import { formatEgp, getOrderStatus, relativeTime } from '@/features/orders/public'
import { getCustomerTopItemsOptions, listItemsOptions, getOrdersByUserIdOptions } from '../api/queries'
import { customersKeys } from '../hooks/use-customers'
import { customersService } from '../services/customers-service'
import { type Customer } from '../types'

/**
 * What they have ordered, in one line under the name: when last, how many
 * and what it came to, and what they usually have.
 */
export function OrderFacts({ customerId }: { customerId: string }) {
  const t = useT()
  const locale = useLocale()
  const [nowMs] = useState(() => Date.now())
  // The list's own read: already here when the page was opened from it
  const summaries = useQuery({
    queryKey: customersKeys.orderSummaries(),
    queryFn: () => customersService.getOrderSummaries(),
  })
  const summary = summaries.data?.find((o) => o.customerId === customerId)

  return (
    <div className='flex flex-none flex-wrap items-center gap-x-6 gap-y-1 text-sm'>
      {summaries.isLoading ? (
        <Skeleton className='h-4 w-56' />
      ) : summary ? (
        <>
          <span>
            {t('customerLastOrdered', {
              when: relativeTime(summary.lastOrderAt, nowMs, t, locale),
            })}
          </span>
          <span className='tabular-nums'>
            {t('customerOrdersSpent', {
              count: summary.orderCount,
              spent: formatEgp(summary.totalSpent),
            })}
          </span>
          <UsualOrder customerId={customerId} />
        </>
      ) : (
        <span className='text-muted-foreground'>{t('noOrdersYet')}</span>
      )}
    </div>
  )
}

/**
 * Inside a card: where the customer stands, large, with what can be done
 * about it beside it, then the lines that led there.
 */
export function Pane({
  standing,
  actions,
  children,
}: {
  standing?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className='space-y-4 px-5 pt-3 pb-5'>
      {(standing || actions) && (
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='min-w-0'>{standing}</div>
          {actions && <div className='flex flex-wrap gap-2'>{actions}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

const tierPointsRequired: Record<LoyaltyTier, number> = {
  bronze: 0,
  silver: 1000,
  gold: 5000,
  platinum: 10000,
}

const tierOrder: LoyaltyTier[] = ['bronze', 'silver', 'gold', 'platinum']

/** Points as the hero, tier and the road to the next one, add or adjust */
export function LoyaltySection({ customer }: { customer: Customer }) {
  const t = useT()
  const locale = useLocale()
  const [earnOpen, setEarnOpen] = useState(false)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const enrol = useEnrolCustomer()

  // 404 means not a member; no point retrying it
  const account = useQuery<LoyaltyAccount>({
    queryKey: loyaltyKeys.account(customer.id),
    queryFn: () => loyaltyService.getAccount(customer.id),
    retry: false,
  })
  const member = account.isError ? null : account.data
  const transactions = useLoyaltyTransactions(member ? customer.id : '')

  if (account.isLoading) {
    return (
      <Pane>
        <Skeleton className='h-16' />
      </Pane>
    )
  }

  if (!member) {
    return (
      <Pane>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <p className='text-muted-foreground text-sm'>{t('notInLoyaltyProgram')}</p>
          <Button variant='outline' size='sm' disabled={enrol.isPending} onClick={() => enrol.mutate(customer.id)}>
            {enrol.isPending ? <Spinner /> : <Plus />}
            {t('enrolInLoyalty')}
          </Button>
        </div>
      </Pane>
    )
  }

  const tier = member.currentTier
  const tierIndex = tierOrder.indexOf(tier)
  const nextTier = tierIndex >= 0 ? tierOrder[tierIndex + 1] : undefined
  const nextPoints = nextTier ? tierPointsRequired[nextTier] : null

  return (
    <Pane
      actions={
        <>
          <Button size='sm' onClick={() => setEarnOpen(true)}>
            <Plus />
            {t('addPoints')}
          </Button>
          <Button size='sm' variant='ghost' className='text-muted-foreground' onClick={() => setAdjustOpen(true)}>
            {t('adjust')}
          </Button>
        </>
      }
      standing={
        <div>
          <div className='flex flex-wrap items-baseline gap-x-2'>
            <span className='text-2xl font-semibold tracking-tight tabular-nums'>
              {member.pointsBalance.toLocaleString(locale)}
            </span>
            <span className='text-muted-foreground text-sm'>{t('pointsUnit', { count: member.pointsBalance })}</span>
            <span className='ms-1 text-sm font-medium' style={{ color: tierColors[tier] }}>
              {t(tierNameKeys[tier])}
            </span>
          </div>
          {nextTier && nextPoints && (
            <p className='text-muted-foreground text-xs tabular-nums'>
              {nextPoints - member.lifetimePoints > 0
                ? t('pointsToTier', {
                    count: nextPoints - member.lifetimePoints,
                    points: (nextPoints - member.lifetimePoints).toLocaleString(locale),
                    tier: t(tierNameKeys[nextTier]),
                  })
                : t('eligibleForTier', { tier: t(tierNameKeys[nextTier]) })}
            </p>
          )}
        </div>
      }
    >
      <LoyaltyTransactionList
        transactions={transactions.data}
        isLoading={transactions.isLoading}
        userId={customer.id}
      />

      <EarnPointsDialog open={earnOpen} onOpenChange={setEarnOpen} userId={customer.id} />
      <AdjustPointsDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        userId={customer.id}
        currentBalance={member.pointsBalance}
      />
    </Pane>
  )
}

/** The menu items this customer orders most, by name */
function UsualOrder({ customerId }: { customerId: string }) {
  const t = useT()
  const localized = useLocalized()
  const top = useQuery(
    getCustomerTopItemsOptions({
      path: { userId: customerId },
    })
  )
  const catalog = useQuery(listItemsOptions())
  const names = useMemo(() => {
    const byId = new Map((catalog.data ?? []).map((item) => [toNumber(item.id), item]))
    return (top.data ?? []).map((id) => localized(byId.get(toNumber(id))?.name)).filter(Boolean)
  }, [top.data, catalog.data, localized])

  if (top.isLoading || catalog.isLoading) return <Skeleton className='h-4 w-40' />
  if (names.length === 0) return null
  return (
    <span className='min-w-0'>
      <span className='text-muted-foreground'>{t('usualOrder')}: </span>
      {names.join(', ')}
    </span>
  )
}

/** The last few orders: the history page has the rest */
export function RecentOrders({ customerId }: { customerId: string }) {
  const t = useT()
  const orders = useQuery(
    getOrdersByUserIdOptions({
      path: { userId: customerId },
      query: { pageIndex: 0, pageSize: 5 },
    })
  )
  const rows = orders.data?.items ?? []

  return (
    <div className='px-5 pt-2 pb-4'>
      {orders.isLoading ? (
        <div className='space-y-2'>
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className='h-8' />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className='text-muted-foreground text-sm'>{t('noOrdersYet')}</p>
      ) : (
        <ul className='divide-y text-sm'>
          {rows.map((order) => {
            const status = getOrderStatus(order.status)
            return (
              <li key={String(order.orderNumber)} className='flex items-center justify-between gap-2 py-2'>
                {/* Two flex items, so the bidi algorithm never merges the
                    order number's digits into the date's in RTL */}
                <div className='flex min-w-0 items-baseline gap-2'>
                  <span className='font-medium' dir='ltr'>
                    #{order.orderNumber}
                  </span>
                  {order.date && <When value={order.date} className='text-muted-foreground text-xs' />}
                </div>
                <div className='flex shrink-0 items-center gap-2'>
                  {status && <Badge variant={status.variant}>{t(status.key)}</Badge>}
                  <span className='font-medium tabular-nums'>{formatEgp(order.total)}</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
