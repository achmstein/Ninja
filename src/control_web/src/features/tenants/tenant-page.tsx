import { lazy, Suspense } from 'react'
import { AxiosError } from 'axios'
import { Link } from '@tanstack/react-router'
import { AlertCircle, KeyRound, Undo2 } from 'lucide-react'
import { type TranslationKey } from '@/lib/i18n'
import { isBusy, isStamped } from '@/lib/tenant'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AppTab } from './tabs/app'
import { AuditTab } from './tabs/audit'
import { BackupsTab } from './tabs/backups'
import { BusinessTab } from './tabs/business'
import { ConnectionsTab } from './tabs/connections'
import { HealthTab } from './tabs/health'
import { OverviewTab } from './tabs/overview'
import { SubscriptionTab } from './tabs/subscription'
import { TenantDialogs, TenantHeader } from './tenant-page-sections'
import { tenantView } from './tenant-page-view'
import { useTenantPage } from './use-tenant-page'

// Recharts and the brand editor only load once their tab opens
const BrandTab = lazy(() => import('./tabs/brand').then((m) => ({ default: m.BrandTab })))
const MetricsTab = lazy(() => import('./tabs/metrics').then((m) => ({ default: m.MetricsTab })))

export const TENANT_TABS = [
  'overview',
  'business',
  'brand',
  'subscription',
  'connections',
  'app',
  'health',
  'metrics',
  'backups',
  'audit',
] as const
export type TenantTab = (typeof TENANT_TABS)[number]

const TAB_LABELS: Record<TenantTab, TranslationKey> = {
  overview: 'tabOverview',
  business: 'tabBusiness',
  brand: 'tabBrand',
  connections: 'tabConnections',
  app: 'tabApp',
  subscription: 'tabSubscription',
  health: 'tabHealth',
  metrics: 'tabMetrics',
  backups: 'tabBackups',
  audit: 'tabAudit',
}

export type OpenDialog =
  'extend' | 'upgrade' | 'destroy' | 'forget' | 'bringBack' | 'convert' | 'rotate' | 'rollback' | 'move' | null

function Loading() {
  return (
    <div className='flex items-center justify-center py-24'>
      <Spinner className='size-8' />
    </div>
  )
}

/**
 * One tenant: its name, state and the actions its status allows on top;
 * the rest behind tabs the URL remembers. Polls while the stack is moving.
 */
export function TenantPage(props: { slug: string; tab: TenantTab }) {
  const { slug, tab } = props
  const f = useTenantPage(props)
  if (f.query.isLoading) return <Loading />

  const data = f.query.data
  if (!data) {
    const notFound = f.query.error instanceof AxiosError && f.query.error.response?.status === 404
    return (
      <div className='flex flex-col items-center justify-center gap-4 py-24'>
        <h1 className='text-2xl font-bold'>{notFound ? f.t('notFound') : f.t('somethingWentWrong')}</h1>
        <Button asChild variant='outline'>
          <Link to='/'>{f.t('backToTenants')}</Link>
        </Button>
      </div>
    )
  }

  const v = tenantView(data, f, slug)

  return (
    <div className='flex flex-col gap-6'>
      <TenantHeader f={f} v={v} />

      {/* Stamped before tenants had a role and a broker user of their own: on the shared superuser until secured */}
      {!v.tenant.hasOwnCredentials && isStamped(v.status) && !isBusy(v.status) && (
        <Alert className='border-amber-500/40 bg-amber-500/10 [&>svg]:text-amber-600'>
          <KeyRound />
          <AlertTitle>{f.t('sharedCredentials')}</AlertTitle>
          <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
            <span>{f.t('sharedCredentialsNote')}</span>
            <Button
              size='sm'
              variant='outline'
              disabled={v.busy}
              onClick={() => f.secure.mutate({ ...v.path, query: { rotate: false } })}
            >
              {f.t('secureNow')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Running, with a story: an upgrade that did not take and was rolled back. It stays until read. */}
      {v.tenant.lastError && v.status === 'Running' && (
        <Alert className='border-amber-500/40 bg-amber-500/10 [&>svg]:text-amber-600'>
          <Undo2 />
          <AlertTitle>{f.t('rolledBack')}</AlertTitle>
          <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
            <span className='font-mono text-xs break-all' dir='ltr'>
              {v.tenant.lastError}
            </span>
            <Button
              size='sm'
              variant='outline'
              disabled={v.busy || f.dismiss.isPending}
              onClick={() => f.dismiss.mutate(v.path)}
            >
              {f.t('dismiss')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {v.tenant.lastError && v.status === 'Failed' && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertTitle>{f.t('lastError')}</AlertTitle>
          <AlertDescription className='font-mono text-xs break-all' dir='ltr'>
            {v.tenant.lastError}
          </AlertDescription>
        </Alert>
      )}

      <Tabs
        value={tab}
        onValueChange={(v) =>
          f.navigate({
            to: '/t/$slug',
            params: { slug },
            search: { tab: v as TenantTab },
            replace: true,
          })
        }
      >
        {/* The list scrolls sideways on a phone; its wrapper keeps the active
            tab's underline (drawn below the list) inside the scroll box */}
        <div className='max-w-full [scrollbar-width:none] overflow-x-auto overflow-y-hidden pb-2 [&::-webkit-scrollbar]:hidden'>
          <TabsList variant='line'>
            {TENANT_TABS.map((key) => (
              <TabsTrigger key={key} value={key}>
                {f.t(TAB_LABELS[key])}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value='overview' className='pt-2'>
          <OverviewTab tenant={v.tenant} onExtend={() => f.setDialog('extend')} />
        </TabsContent>
        <TabsContent value='business' className='pt-2'>
          <BusinessTab tenant={v.tenant} />
        </TabsContent>
        <TabsContent value='connections' className='pt-2'>
          <ConnectionsTab tenant={v.tenant} />
        </TabsContent>
        <TabsContent value='brand' className='pt-2'>
          <Suspense fallback={<Loading />}>
            <BrandTab tenant={v.tenant} />
          </Suspense>
        </TabsContent>
        <TabsContent value='app' className='pt-2'>
          <AppTab tenant={v.tenant} />
        </TabsContent>
        <TabsContent value='subscription' className='pt-2'>
          <SubscriptionTab tenant={v.tenant} />
        </TabsContent>
        <TabsContent value='health' className='pt-2'>
          <HealthTab tenant={v.tenant} />
        </TabsContent>
        <TabsContent value='metrics' className='pt-2'>
          <Suspense fallback={<Loading />}>
            <MetricsTab tenant={v.tenant} />
          </Suspense>
        </TabsContent>
        <TabsContent value='backups' className='pt-2'>
          <BackupsTab tenant={v.tenant} />
        </TabsContent>
        <TabsContent value='audit' className='pt-2'>
          <AuditTab slug={slug} />
        </TabsContent>
      </Tabs>

      <TenantDialogs f={f} v={v} />
    </div>
  )
}
