import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AuthCallback } from '@ninja/ui/auth-callback'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/auth/callback')({
  component: Callback,
})

function Callback() {
  const t = useT()
  const navigate = useNavigate()
  return (
    <AuthCallback
      failedTitle={t('signInFailed')}
      retryLabel={t('retry')}
      onSignedIn={(to) => navigate({ to, replace: true })}
      onRetry={() => navigate({ to: '/sign-in', replace: true })}
    />
  )
}
