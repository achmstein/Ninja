import { AuditTable } from '@/features/platform/public'

/** The platform's audit trail, this tenant's entries only. */
export function AuditTab({ slug }: { slug: string }) {
  return <AuditTable slug={slug} />
}
