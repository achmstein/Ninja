import {
  ArrowRightLeft,
  ArrowUpCircle,
  CalendarPlus,
  KeyRound,
  LogIn,
  Mail,
  MoreHorizontal,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Undo2,
  UserCheck,
  DatabaseZap,
  ImagePlus,
} from 'lucide-react'
import {
  canBringBack,
  canConvert,
  canDestroy,
  canForget,
  canImpersonate,
  canProvision,
  canResume,
  canSecure,
  canStart,
  canStop,
  canUpgrade,
  planLabelKey,
  subscriptionStatus,
} from '@/lib/tenant'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { PageHeader } from '@/components/page-header'
import { KindBadge, StatusBadge, SubscriptionBadge, UpdateBadge } from '@/components/tenant-badges'
import { JobLabel } from '@/features/platform/queue-table'
import {
  BringBackDialog,
  ConvertDialog,
  DestroyDialog,
  ExtendDialog,
  ForgetDialog,
  MoveDialog,
  RollbackDialog,
  RotateDialog,
  UpgradeDialog,
} from './dialogs'
import type { tenantView } from './tenant-page-view'
import type { useTenantPage } from './use-tenant-page'

type F = { f: ReturnType<typeof useTenantPage> }

type V = { v: ReturnType<typeof tenantView> }

/** The dialogs the header's actions open */
export function TenantDialogs({ f, v }: F & V) {
  return (
    <>
      <ExtendDialog
        open={f.dialog === 'extend'}
        onOpenChange={(v) => f.setDialog(v ? 'extend' : null)}
        isPending={f.extend.isPending}
        onConfirm={(days) => f.extend.mutate({ ...v.path, body: { days } })}
      />
      <UpgradeDialog
        open={f.dialog === 'upgrade'}
        onOpenChange={(v) => f.setDialog(v ? 'upgrade' : null)}
        isPending={f.upgrade.isPending}
        currentTag={v.tenant.imageTag}
        update={v.tenant.update}
        onConfirm={(imageTag) => f.upgrade.mutate({ ...v.path, body: imageTag ? { imageTag } : null })}
      />
      <ConvertDialog
        open={f.dialog === 'convert'}
        onOpenChange={(v) => f.setDialog(v ? 'convert' : null)}
        isPending={f.convert.isPending}
        name={v.name}
        currentPlan={v.tenant.record.plan}
        onConfirm={(plan, paidThrough) =>
          f.convert.mutate({ ...v.path, body: { plan, paidThrough: new Date(paidThrough).toISOString() } })
        }
      />
      <RollbackDialog
        open={f.dialog === 'rollback'}
        onOpenChange={(v) => f.setDialog(v ? 'rollback' : null)}
        isPending={f.rollback.isPending}
        previousTag={v.tenant.previousImageTag ?? ''}
        backupId={v.tenant.upgradeBackupId}
        onConfirm={() => f.rollback.mutate(v.path)}
      />
      <MoveDialog
        open={f.dialog === 'move'}
        onOpenChange={(v) => f.setDialog(v ? 'move' : null)}
        isPending={f.move.isPending}
        name={v.name}
        currentNodeId={Number(v.tenant.nodeId ?? 1)}
        onConfirm={(nodeId) => f.move.mutate({ ...v.path, body: { nodeId, force: false } })}
      />
      <RotateDialog
        open={f.dialog === 'rotate'}
        onOpenChange={(v) => f.setDialog(v ? 'rotate' : null)}
        isPending={f.secure.isPending}
        name={v.name}
        onConfirm={() => f.secure.mutate({ ...v.path, query: { rotate: true } })}
      />
      <DestroyDialog
        open={f.dialog === 'destroy'}
        onOpenChange={(v) => f.setDialog(v ? 'destroy' : null)}
        isPending={f.destroy.isPending}
        slug={v.tenant.slug}
        name={v.name}
        onConfirm={() => f.destroy.mutate(v.path)}
      />
      <BringBackDialog
        open={f.dialog === 'bringBack'}
        onOpenChange={(v) => f.setDialog(v ? 'bringBack' : null)}
        isPending={f.bringBack.isPending}
        slug={v.tenant.slug}
        name={v.name}
        onConfirm={(body) => f.bringBack.mutate({ ...v.path, body })}
      />
      <ForgetDialog
        open={f.dialog === 'forget'}
        onOpenChange={(v) => f.setDialog(v ? 'forget' : null)}
        isPending={f.forget.isPending}
        name={v.name}
        onConfirm={() => f.forget.mutate(v.path)}
      />
    </>
  )
}

/** The tenant's name, status and plan, with the actions its state allows */
export function TenantHeader({ f, v }: F & V) {
  return (
    <>
      <PageHeader
        back={{ to: '/' }}
        title={v.name}
        badge={
          <>
            <StatusBadge status={v.tenant.status} />
            <KindBadge kind={v.tenant.kind} isDrill={v.tenant.isDrill} />
            <Badge variant='outline'>{f.t(planLabelKey[v.tenant.record.plan])}</Badge>
            {!['Active', 'Trialing'].includes(subscriptionStatus(v.tenant.subscription.status)) && (
              <SubscriptionBadge status={v.tenant.subscription.status} />
            )}
            {v.tenant.update?.behind && (
              <UpdateBadge services={v.tenant.update.services} newerTag={v.tenant.update.newerTag} />
            )}
            {v.tenant.jobs.map((job) => (
              <Badge key={job.id} variant='outline' className='gap-1.5'>
                <Spinner className='size-3' />
                <JobLabel job={job} />
                <span className='text-muted-foreground'>
                  ·{' '}
                  {job.status === 'Running'
                    ? f.t('laneRunning')
                    : f.t('positionInLine', { position: job.position ?? 0 })}
                </span>
              </Badge>
            ))}
            <span className='text-muted-foreground font-mono text-xs' dir='ltr'>
              {v.tenant.slug}
            </span>
          </>
        }
        actions={
          <>
            {canProvision(v.status) && (
              <Button size='sm' disabled={v.busy} onClick={() => f.provision.mutate(v.path)}>
                {v.status === 'Failed' ? <RotateCw /> : <Play />}
                {v.status === 'Failed' ? f.t('retryProvision') : f.t('provision')}
              </Button>
            )}
            {canBringBack(v.status, v.tenant.isDrill) && (
              <Button size='sm' disabled={v.busy} onClick={() => f.setDialog('bringBack')}>
                <RotateCcw />
                {f.t('bringBack')}
              </Button>
            )}
            {canStop(v.status) && (
              <Button size='sm' variant='outline' disabled={v.busy} onClick={() => f.stop.mutate(v.path)}>
                <Square />
                {f.t('stop')}
              </Button>
            )}
            {canStart(v.status) && (
              <Button size='sm' disabled={v.busy} onClick={() => f.start.mutate(v.path)}>
                <Play />
                {f.t('start')}
              </Button>
            )}
            {canResume(v.status) && (
              <Button size='sm' disabled={v.busy || f.resume.isPending} onClick={() => f.resume.mutate(v.path)}>
                <Play />
                {f.t('resume')}
              </Button>
            )}
            {/* Behind: the upgrade is a button, not a menu item */}
            {v.tenant.update?.behind && canUpgrade(v.status) && (
              <Button size='sm' disabled={v.busy} onClick={() => f.setDialog('upgrade')}>
                <ArrowUpCircle />
                {f.t('upgrade')}
              </Button>
            )}
            {canImpersonate(v.status) && (
              <Button size='sm' variant='outline' disabled={f.impersonate.isPending} onClick={f.signInAsOwner}>
                {f.impersonate.isPending ? <Spinner /> : <LogIn />}
                {f.t('signInAsOwner')}
              </Button>
            )}
            {v.showMore && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size='icon' variant='outline' className='size-9' aria-label={f.t('more')}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  {v.kind === 'Demo' && v.alive && (
                    <DropdownMenuItem onSelect={() => f.setDialog('extend')}>
                      <CalendarPlus />
                      {f.t('extend')}
                    </DropdownMenuItem>
                  )}
                  {v.kind === 'Demo' && v.status === 'Running' && (
                    <DropdownMenuItem
                      disabled={v.busy || f.fillDemo.isPending}
                      onSelect={() => f.fillDemo.mutate(v.path)}
                    >
                      <DatabaseZap />
                      {f.t('fillDemoData')}
                    </DropdownMenuItem>
                  )}
                  {v.status === 'Running' && (
                    <DropdownMenuItem disabled={f.photos.isPending} onSelect={() => f.photos.mutate(v.path)}>
                      <ImagePlus />
                      {f.t('generateItemPhotos')}
                    </DropdownMenuItem>
                  )}
                  {canUpgrade(v.status) && (
                    <DropdownMenuItem disabled={v.busy} onSelect={() => f.setDialog('upgrade')}>
                      <ArrowUpCircle />
                      {f.t('upgrade')}
                    </DropdownMenuItem>
                  )}
                  {v.tenant.previousImageTag && (v.status === 'Running' || v.status === 'Failed') && (
                    <DropdownMenuItem disabled={v.busy} onSelect={() => f.setDialog('rollback')}>
                      <Undo2 />
                      {f.t('rollbackTo', { tag: v.tenant.previousImageTag })}
                    </DropdownMenuItem>
                  )}
                  {f.nodeCount > 1 &&
                    (v.status === 'Running' || v.status === 'Stopped') &&
                    v.tenant.hasOwnCredentials && (
                      <DropdownMenuItem disabled={v.busy} onSelect={() => f.setDialog('move')}>
                        <ArrowRightLeft />
                        {f.t('moveToNode')}
                      </DropdownMenuItem>
                    )}
                  {canImpersonate(v.status) && (
                    <DropdownMenuItem
                      disabled={f.resendWelcome.isPending}
                      onSelect={() => f.resendWelcome.mutate(v.path)}
                    >
                      <Mail />
                      {f.t('resendWelcome')}
                    </DropdownMenuItem>
                  )}
                  {canSecure(v.status) && v.tenant.hasOwnCredentials && (
                    <DropdownMenuItem disabled={v.busy} onSelect={() => f.setDialog('rotate')}>
                      <KeyRound />
                      {f.t('rotateCredentials')}
                    </DropdownMenuItem>
                  )}
                  {canConvert(v.kind, v.status) && (
                    <DropdownMenuItem onSelect={() => f.setDialog('convert')}>
                      <UserCheck />
                      {f.t('convert')}
                    </DropdownMenuItem>
                  )}
                  {canDestroy(v.status) && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant='destructive' disabled={v.busy} onSelect={() => f.setDialog('destroy')}>
                        <Trash2 />
                        {f.t('destroy')}
                      </DropdownMenuItem>
                    </>
                  )}
                  {canForget(v.status) && (
                    <DropdownMenuItem
                      variant='destructive'
                      disabled={f.forget.isPending}
                      onSelect={() => f.setDialog('forget')}
                    >
                      <Trash2 />
                      {f.t('forget')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />
    </>
  )
}
