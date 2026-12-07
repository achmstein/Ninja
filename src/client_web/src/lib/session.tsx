import { useEffect, type ReactNode } from 'react'
import { ErrorResponse, User, UserManager, type UserManagerSettings } from 'oidc-client-ts'
import { AuthProvider, type AuthProviderNoUserManagerProps } from 'react-oidc-context'

/*
 * The sign-in kept alive, one renewal at a time for the whole browser.
 *
 * Keycloak rotates the refresh token on each renewal: the renewal that uses
 * it gets a new one, a stolen one is useless once the app has renewed, and
 * one used past its single allowed reuse ends the session.
 * Two tabs of the same app share one stored sign-in, so left to themselves
 * they would renew at the same moment with the same token and the second
 * would sign both out. Renewals therefore take a browser-wide lock, and the
 * one that gets it second finds the sign-in already renewed by the first and
 * takes that instead. A tab hears of another's renewal (or sign-out) through
 * the storage event, so it never holds a spent token.
 *
 * A renewal Keycloak refuses is not retried: the session has ended (signed
 * out, another account signed in on this browser, the token reused), so the
 * stored sign-in is dropped and the app signs in afresh. One that fails for
 * want of a network is left for the next attempt.
 */

let manager: UserManager | null = null

/** The one UserManager behind the app, made on first use from its settings */
function sessionManager(settings: UserManagerSettings): UserManager {
  manager ??= new UserManager({ ...settings, automaticSilentRenew: false })
  return manager
}

/** Fresh enough to use: more than a minute left on the access token */
const fresh = (expiresIn: number | undefined) => (expiresIn ?? 0) > 60

/**
 * Renews the sign-in unless another tab just did. Resolves true with a
 * usable sign-in, false with none; rejects with the renewal's error (an
 * ErrorResponse when Keycloak refused it, by which time it is dropped).
 * Forced, it renews a sign-in that is still fresh too: for a token that must
 * say something new, as the name after the customer changed it.
 */
export async function renewSession(force = false): Promise<boolean> {
  const um = manager
  if (!um) return false
  const run = async () => {
    // Read from storage, where another tab's renewal lands, and hand it to this tab
    const stored = await um.getUser(true)
    if (!stored) return false
    if (!force && !stored.expired && fresh(stored.expires_in)) return true
    try {
      await um.signinSilent()
      return true
    } catch (error) {
      if (error instanceof ErrorResponse) await um.removeUser()
      throw error
    }
  }
  const lock = `oidc-renew:${um.settings.authority}:${um.settings.client_id}`
  return navigator.locks ? navigator.locks.request(lock, run) : run()
}

/** Renews before the token runs out, and keeps this tab in step with the others */
function SessionKeeper() {
  useEffect(() => {
    const um = manager
    if (!um) return
    const renew = () => void renewSession().catch(() => {})
    const offExpiring = um.events.addAccessTokenExpiring(renew)
    const offExpired = um.events.addAccessTokenExpired(renew)
    const key = `oidc.user:${um.settings.authority}:${um.settings.client_id}`
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return
      if (event.newValue) void um.getUser(true)
      else void um.removeUser()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      offExpiring()
      offExpired()
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  return null
}

/** The app's sign-in: Keycloak through one shared UserManager, kept alive by SessionKeeper */
export function SessionProvider({ config, children }: { config: AuthProviderNoUserManagerProps; children: ReactNode }) {
  const { onSigninCallback, skipSigninCallback, matchSignoutCallback, onSignoutCallback, onRemoveUser, ...settings } =
    config
  return (
    <AuthProvider
      userManager={sessionManager(settings)}
      onSigninCallback={onSigninCallback}
      skipSigninCallback={skipSigninCallback}
      matchSignoutCallback={matchSignoutCallback}
      onSignoutCallback={onSignoutCallback}
      onRemoveUser={onRemoveUser}
    >
      <SessionKeeper />
      {children}
    </AuthProvider>
  )
}

/** What the sign-in answered to a phone number, or to the number and its code */
export type CodeAnswer =
  'ok' | 'sent' | 'tooSoon' | 'tooMany' | 'unavailable' | 'invalid' | 'wrong' | 'gone' | 'nameNeeded' | 'failed'

/** The sign-in's own words for each (src/keycloak-phone PhoneDirectGrant) */
const CODE_ANSWERS: Record<string, CodeAnswer> = {
  phone_code_sent: 'sent',
  phone_too_soon: 'tooSoon',
  phone_too_many: 'tooMany',
  phone_unavailable: 'unavailable',
  phone_invalid: 'invalid',
  phone_code_wrong: 'wrong',
  phone_code_gone: 'gone',
  phone_name_needed: 'nameNeeded',
}

/** What a token says of its owner: the middle part of it, read */
function claimsOf(token: string): Record<string, unknown> {
  const part = token.split('.')[1] ?? ''
  const bytes = Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>
}

/**
 * Signing in by a phone number and the code sent to it, on the app's own page: the route the customers'
 * phone app takes (Keycloak's token endpoint, the number's fields in a password's place). `phone` alone
 * has a code sent; with `code` the right one signs the number's account in, made the first time with
 * `first_name` and `last_name` ('nameNeeded' asks for them, the code still good). Keycloak keeps and
 * counts the code and issues its ordinary tokens; this page only carries what was typed. 'failed' is
 * anything else: no network, or a business whose sign-in does not take this route yet.
 */
export async function signInByCode(fields: Record<string, string>, language: string): Promise<CodeAnswer> {
  const um = manager
  const endpoint = um?.settings.metadata?.token_endpoint
  if (!um || !endpoint) return 'failed'
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept-Language': language },
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: um.settings.client_id,
        scope: um.settings.scope ?? 'openid',
        ...fields,
      }),
    })
    const body = (await response.json()) as Record<string, unknown>
    if (!response.ok) return CODE_ANSWERS[String(body.error_description)] ?? 'failed'
    const idToken = typeof body.id_token === 'string' ? body.id_token : undefined
    const accessToken = String(body.access_token)
    const user = new User({
      id_token: idToken,
      session_state: typeof body.session_state === 'string' ? body.session_state : null,
      access_token: accessToken,
      refresh_token: typeof body.refresh_token === 'string' ? body.refresh_token : undefined,
      token_type: String(body.token_type ?? 'Bearer'),
      scope: typeof body.scope === 'string' ? body.scope : undefined,
      profile: claimsOf(idToken ?? accessToken) as User['profile'],
      expires_at: Math.floor(Date.now() / 1000) + Number(body.expires_in ?? 0),
    })
    // Kept as any other sign-in is, and the app told: every page is signed in from here
    await um.storeUser(user)
    await um.events.load(user)
    return 'ok'
  } catch {
    return 'failed'
  }
}
