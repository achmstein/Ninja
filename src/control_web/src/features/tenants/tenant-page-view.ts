import {
  canConvert,
  canDestroy,
  canForget,
  canImpersonate,
  canSecure,
  canUpgrade,
  isBusy,
  tenantKind,
  tenantStatus,
} from '@/lib/tenant'
import type { useTenantPage } from './use-tenant-page'

type Page = ReturnType<typeof useTenantPage>
type Tenant = NonNullable<Page['query']['data']>

/** What the tenant page shows once the tenant has loaded: its status and kind, its name, whether an
 * action is running, and whether the More menu has anything in it */
export function tenantView(tenant: Tenant, f: Page, slug: string) {
  const status = tenantStatus(tenant.status)
  const kind = tenantKind(tenant.kind)
  const name = tenant.nameEn || tenant.nameAr || tenant.slug
  const busy =
    isBusy(status) ||
    tenant.jobs.some((j) => j.lane === 'Stamp') ||
    f.provision.isPending ||
    f.stop.isPending ||
    f.start.isPending ||
    f.upgrade.isPending ||
    f.secure.isPending ||
    f.destroy.isPending ||
    f.bringBack.isPending
  const path = { path: { slug } }
  const alive = status !== 'Destroying' && status !== 'Destroyed'
  const showMore =
    (kind === 'Demo' && alive) ||
    canUpgrade(status) ||
    canConvert(kind, status) ||
    canDestroy(status) ||
    canForget(status) ||
    canSecure(status) ||
    canImpersonate(status)
  return { tenant, status, kind, name, busy, path, alive, showMore }
}
