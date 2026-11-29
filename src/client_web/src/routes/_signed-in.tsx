import { createFileRoute, Outlet, useMatches } from '@tanstack/react-router'
import type { FeatureKey } from '@/lib/brand'
import { RequireFeature } from '@/components/require-feature'
import { RequireAuth } from '@/features/auth/components/require-auth'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** The module a page belongs to: with it off, the page is not there (RequireFeature) */
    feature?: FeatureKey
  }
}

/**
 * The pages that need a signed-in customer (the house tab, the points, the stays): one layout asks
 * for the sign-in instead of each page. A page's module is checked first, as before: with it off a
 * link from before goes home, signed in or not. Browsing stays public everywhere else.
 */
export const Route = createFileRoute('/_signed-in')({
  component: SignedInLayout,
})

function SignedInLayout() {
  const feature = useMatches({ select: (matches) => matches.at(-1)?.staticData.feature })
  const page = (
    <RequireAuth>
      <Outlet />
    </RequireAuth>
  )
  return feature ? <RequireFeature feature={feature}>{page}</RequireFeature> : page
}
