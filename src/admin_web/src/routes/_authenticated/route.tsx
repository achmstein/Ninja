import { useEffect, useRef } from 'react'
import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/app/layout/authenticated-layout'
import { getRealmRoles } from '@/config/oidc-config'
import { useAuth } from 'react-oidc-context'
import { BootSplash } from '@ninja/ui/boot-splash'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/error-state'

const ALLOWED_ROLES = ['Admin', 'Owner']

export const Route = createFileRoute('/_authenticated')({
  component: AuthenticatedRoute,
})

function AuthenticatedRoute() {
  const t = useT()
  const auth = useAuth()
  const navigate = useNavigate()
  const router = useRouter()
  const sentToSignIn = useRef(false)
  const needsSignIn = !auth.isLoading && !auth.isAuthenticated

  // Hand off to the sign-in exactly once, as the till and the console do. A <Navigate> here re-fired on
  // every render (it compares its props by identity) while this gate stayed mounted through the
  // /sign-in transition, folding the half-applied URL back into `redirect` each round until the tab
  // locked up: admin opened by anyone not signed in froze. The location is read inside the effect
  useEffect(() => {
    if (!needsSignIn || sentToSignIn.current) return
    sentToSignIn.current = true
    navigate({ to: '/sign-in', search: { redirect: router.state.location.href }, replace: true })
  }, [needsSignIn, navigate, router])

  if (auth.isLoading || needsSignIn) {
    return <BootSplash />
  }

  const roles = getRealmRoles(auth.user)
  if (!ALLOWED_ROLES.some((role) => roles.includes(role))) {
    return (
      <ErrorState
        size='screen'
        code={403}
        title={t('accessDenied')}
        description={t('accessDeniedDescription')}
        actions={
          <Button variant='outline' onClick={() => auth.signoutRedirect()}>
            {t('signOut')}
          </Button>
        }
      />
    )
  }

  return <AuthenticatedLayout />
}
