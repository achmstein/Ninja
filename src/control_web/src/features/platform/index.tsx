import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { AlertTriangle, ArrowUpCircle, Mail, MailX, Plus } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { Badge } from '@ninja/ui/badge'
import { Button } from '@ninja/ui/button'
import { Label } from '@ninja/ui/label'
import { useFormat } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { billingStanding, isBusy, needsPayment, tenantStatus } from '@/lib/tenant'
import { toast } from '@/lib/toast'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/page-header'
import { FleetUpgradeDialog } from '@/features/tenants/public'
import { AiSettings } from './ai-settings'
import { fleetUpgradeMutation } from './api/mutations'
import {
  getPlatformBackupsOptions,
  getPlatformCapacityOptions,
  getPlatformJobsOptions,
  getPlatformMailOptions,
  getPlatformOptions,
  listLeadsOptions,
  listTenantsOptions,
  listTenantsQueryKey,
} from './api/queries'
import { AuditTable } from './audit-table'
import { CapacityStrip } from './capacity-strip'
import { CapacityTable } from './capacity-table'
import { FirebaseSettings } from './firebase-settings'
import { TenantsTable } from './index-parts'
import { LeadsTable, waitingLeads } from './leads-table'
import { MapsSettings } from './maps-settings'
import { NodesTable } from './nodes-table'
import { PlatformBackups } from './platform-backups'
import { QueueSummary, QueueTable } from './queue-table'
import { TeamTable } from './team-table'
import { WhatsAppSettings } from './whatsapp-settings'

const route = getRouteApi('/_authenticated/')

type Tab =
  | 'tenants'
  | 'requests'
  | 'queue'
  | 'capacity'
  | 'nodes'
  | 'backups'
  | 'audit'
  | 'team'
  | 'ai'
  | 'maps'
  | 'whatsapp'
  | 'firebase'

/**
 * The platform in one page: the box's headroom always in view, then the
 * tenants, the per-stack usage and the audit trail as tabs in the URL.
 */
export function PlatformPage() {
  const t = useT()
  const format = useFormat()
  const { tab } = route.useSearch()
  const navigate = route.useNavigate()
  const queryClient = useQueryClient()
  const [fleet, setFleet] = useState(false)
  const fleetUpgrade = useMutation({
    ...fleetUpgradeMutation(),
    onSuccess: (r) => {
      toast.success(t('fleetUpgradeQueued', { count: r.queued }))
      setFleet(false)
      queryClient.invalidateQueries({ queryKey: listTenantsQueryKey() })
    },
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })

  const platform = useQuery({
    ...getPlatformOptions(),
    refetchInterval: 30_000,
  })
  const capacity = useQuery({
    ...getPlatformCapacityOptions({ query: { refresh: false } }),
    refetchInterval: 30_000,
  })
  // Only the stale flag is read here; the tab shows the rest
  const platformBackups = useQuery({ ...getPlatformBackupsOptions(), refetchInterval: 60_000 })
  const mail = useQuery({ ...getPlatformMailOptions(), refetchInterval: 60_000 })
  // What the lanes are on, always in view: a stamp in flight explains a tenant that reads "Upgrading"
  const jobs = useQuery({ ...getPlatformJobsOptions({ query: { take: 1 } }), refetchInterval: 10_000 })
  // The list keeps itself fresh while any stack is mid-change; otherwise
  // it is as static as the platform is.
  const tenants = useQuery({
    ...listTenantsOptions(),
    refetchInterval: (query) => (query.state.data?.some((x) => isBusy(tenantStatus(x.status))) ? 10_000 : false),
  })

  // Only the count is read here: who is still waiting for an answer
  const leads = useQuery({ ...listLeadsOptions(), refetchInterval: 60_000 })
  const waiting = waitingLeads(leads.data)

  const running = (tenants.data ?? []).filter((x) => tenantStatus(x.status) === 'Running')
  // Destroyed tenants are history: off the list unless asked for
  const [showDestroyed, setShowDestroyed] = useState(false)
  const listed = (tenants.data ?? []).filter((x) => showDestroyed || tenantStatus(x.status) !== 'Destroyed')
  const destroyedCount =
    (tenants.data ?? []).length - (tenants.data ?? []).filter((x) => tenantStatus(x.status) !== 'Destroyed').length
  const behindCount = (tenants.data ?? []).filter((x) => x.update?.behind).length
  // Money that wants chasing today; a destroyed stack owes nobody anything
  const needsPaymentCount = (tenants.data ?? []).filter(
    (x) => tenantStatus(x.status) !== 'Destroyed' && needsPayment(billingStanding(x).tone)
  ).length

  return (
    <div className='flex flex-col gap-4'>
      <PageHeader
        title={t('tenants')}
        badge={
          <>
            {platform.data?.dryRun && (
              <Badge
                variant='outline'
                className='border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400'
              >
                {t('dryRun')}
              </Badge>
            )}
            {behindCount > 0 && (
              <Badge variant='outline' className='border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-400'>
                {t('behindCount', { count: behindCount })}
              </Badge>
            )}
            {needsPaymentCount > 0 && (
              <Badge variant='outline' className='border-transparent bg-rose-500/15 text-rose-700 dark:text-rose-400'>
                {t('needsPaymentCount', { count: needsPaymentCount })}
              </Badge>
            )}
          </>
        }
        actions={
          <>
            <Button
              variant='outline'
              onClick={() => setFleet(true)}
              disabled={!tenants.data?.some((x) => tenantStatus(x.status) === 'Running')}
            >
              <ArrowUpCircle className='size-4' />
              {t('upgradeAll')}
            </Button>
            <Button asChild>
              <Link to='/new'>
                <Plus className='size-4' />
                {t('newTenant')}
              </Link>
            </Button>
          </>
        }
      />

      <FleetUpgradeDialog
        open={fleet}
        onOpenChange={setFleet}
        isPending={fleetUpgrade.isPending}
        tenants={running.map((x) => ({
          slug: x.slug,
          name: x.nameEn || x.nameAr || x.slug,
          behind: x.update?.behind ?? false,
        }))}
        onConfirm={(imageTag, canary, slugs) => fleetUpgrade.mutate({ body: { imageTag, canary, slugs } })}
      />

      <CapacityStrip capacity={capacity.data} loading={capacity.isLoading} />

      <QueueSummary lanes={jobs.data?.lanes} />

      {mail.data && (
        <div className='text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm'>
          {mail.data.configured ? <Mail className='size-3.5' /> : <MailX className='size-3.5' />}
          {mail.data.configured ? (
            <>
              <span>{t('mailConfigured', { host: mail.data.host ?? '' })}</span>
              <span>·</span>
              <span>
                {mail.data.lastSentAt
                  ? t('lastSent', { time: format.dateTime(mail.data.lastSentAt) })
                  : t('nothingSentYet')}
              </span>
              {mail.data.lastError && <span className='text-destructive'>· {mail.data.lastError}</span>}
            </>
          ) : (
            <span>{t('mailNotConfigured')}</span>
          )}
        </div>
      )}

      {/* What the watchdog found and has not seen clear: one line each, red, until it clears */}
      {platform.data && platform.data.warnings.length > 0 && (
        <Alert variant='destructive'>
          <AlertTriangle />
          <AlertTitle>{t('platformWarnings', { count: platform.data.warnings.length })}</AlertTitle>
          <AlertDescription>
            <ul className='list-disc ps-4'>
              {platform.data.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {platformBackups.data?.stale && !platform.data?.dryRun && (
        <Alert variant='destructive'>
          <AlertTriangle />
          <AlertTitle>{t('platformBackupStale')}</AlertTitle>
          <AlertDescription>{t('platformBackupStaleNote')}</AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Tab }, replace: true })}>
        {/* Nine tabs are wider than a phone: the list scrolls sideways in
            its own box rather than pushing the page past the screen, as the
            tenant page's tabs do */}
        <div className='max-w-full [scrollbar-width:none] overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden'>
          <TabsList>
            <TabsTrigger value='tenants'>{t('tabTenants')}</TabsTrigger>
            <TabsTrigger value='requests'>
              {t('tabRequests')}
              {waiting > 0 && (
                <Badge
                  variant='outline'
                  className='border-transparent bg-sky-500/15 px-1.5 text-sky-700 tabular-nums dark:text-sky-400'
                >
                  {waiting}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value='queue'>{t('tabQueue')}</TabsTrigger>
            <TabsTrigger value='capacity'>{t('tabCapacity')}</TabsTrigger>
            <TabsTrigger value='nodes'>{t('tabNodes')}</TabsTrigger>
            <TabsTrigger value='backups'>{t('tabBackups')}</TabsTrigger>
            <TabsTrigger value='audit'>{t('tabAudit')}</TabsTrigger>
            <TabsTrigger value='team'>{t('tabTeam')}</TabsTrigger>
            <TabsTrigger value='ai'>{t('tabAi')}</TabsTrigger>
            <TabsTrigger value='maps'>{t('tabMaps')}</TabsTrigger>
            <TabsTrigger value='whatsapp'>{t('tabWhatsApp')}</TabsTrigger>
            <TabsTrigger value='firebase'>{t('tabFirebase')}</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value='tenants'>
          {destroyedCount > 0 && (
            <div className='mb-3 flex items-center justify-end gap-2'>
              <Switch id='show-destroyed' checked={showDestroyed} onCheckedChange={setShowDestroyed} />
              <Label htmlFor='show-destroyed' className='text-muted-foreground text-sm'>
                {t('showDestroyed')} ({destroyedCount})
              </Label>
            </div>
          )}
          <TenantsTable tenants={listed} usage={capacity.data?.tenants ?? []} loading={tenants.isLoading} />
        </TabsContent>
        <TabsContent value='requests'>
          <LeadsTable />
        </TabsContent>
        <TabsContent value='queue'>
          <QueueTable />
        </TabsContent>
        <TabsContent value='capacity'>
          <CapacityTable capacity={capacity.data} loading={capacity.isLoading} />
        </TabsContent>
        <TabsContent value='nodes'>
          <NodesTable />
        </TabsContent>
        <TabsContent value='backups'>
          <PlatformBackups />
        </TabsContent>
        <TabsContent value='audit'>
          <AuditTable />
        </TabsContent>
        <TabsContent value='team'>
          <TeamTable />
        </TabsContent>
        <TabsContent value='ai'>
          <AiSettings />
        </TabsContent>
        <TabsContent value='maps'>
          <MapsSettings />
        </TabsContent>
        <TabsContent value='whatsapp'>
          <WhatsAppSettings />
        </TabsContent>
        <TabsContent value='firebase'>
          <FirebaseSettings />
        </TabsContent>
      </Tabs>
    </div>
  )
}
