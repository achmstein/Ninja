import { useEffect, useEffectEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { Button } from './button'

/**
 * Where Keycloak sends the browser back after signing in: a spinner until the
 * session is read, then on to the page the sign-in started from (kept in
 * sessionStorage as `auth_redirect`), or the failure with a way back to the
 * sign-in. The app's route gives the words and how to navigate.
 */
export function AuthCallback({
  failedTitle,
  retryLabel,
  onSignedIn,
  onRetry,
}: {
  failedTitle: string
  retryLabel: string
  /** Goes to the page the sign-in started from ('/' when none was kept) */
  onSignedIn: (to: string) => void
  onRetry: () => void
}) {
  const auth = useAuth()
  const signedIn = useEffectEvent(() => {
    const redirect = sessionStorage.getItem('auth_redirect')
    sessionStorage.removeItem('auth_redirect')
    onSignedIn(redirect || '/')
  })

  useEffect(() => {
    if (auth.isAuthenticated) signedIn()
  }, [auth.isAuthenticated])

  if (auth.error) {
    return (
      <div className='flex h-svh flex-col items-center justify-center gap-4'>
        <h1 className='text-2xl font-bold'>{failedTitle}</h1>
        <p className='text-muted-foreground'>{auth.error.message}</p>
        <Button size='lg' onClick={onRetry}>
          {retryLabel}
        </Button>
      </div>
    )
  }

  return (
    <div className='flex h-svh items-center justify-center'>
      <Loader2 className='h-8 w-8 animate-spin' />
    </div>
  )
}
