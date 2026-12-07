import { User } from 'oidc-client-ts'
import { currentSessionManager } from './session'

// Signing in by a phone number's code, and proving a number, on the app's own pages: the calls to the
// business's sign-in (src/keycloak-phone) that the phone's steps make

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
  const um = currentSessionManager()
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

/** What the sign-in answered to a signed-in customer proving their number (keycloak-phone, prove) */
export type ProveAnswer =
  | 'sent'
  | 'tooSoon'
  | 'tooMany'
  | 'unavailable'
  | 'invalid'
  | 'wrong'
  | 'gone'
  | 'proved'
  | 'joined'
  | 'merge'
  | 'taken'
  | 'failed'

const PROVE_ANSWERS: Record<string, ProveAnswer> = {
  sent: 'sent',
  too_soon: 'tooSoon',
  too_many: 'tooMany',
  unavailable: 'unavailable',
  invalid: 'invalid',
  wrong: 'wrong',
  gone: 'gone',
  proved: 'proved',
  joined: 'joined',
  merge: 'merge',
  taken: 'taken',
}

/**
 * A signed-in customer (in by Google or Apple) showing their number is theirs: `phone` alone has a code
 * sent, with `code` the right one marks the number proved on their account. 'joined' means the number
 * already had an account and this sign-in's empty new one was folded into it: the caller signs the number
 * in with the same code (signInByCode), left good for that. 'merge' means the number has an account of
 * its own and this one is used too: Identity folds this one into the number's (mergeIntoProvedNumber),
 * then the number is signed in with the same code.
 */
export async function provePhone(fields: { phone: string; code?: string }, language: string): Promise<ProveAnswer> {
  const um = currentSessionManager()
  const user = await um?.getUser()
  if (!um || !user?.access_token) return 'failed'
  try {
    const response = await fetch(`${um.settings.authority}/phone-sign-in/prove`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept-Language': language,
        Authorization: `Bearer ${user.access_token}`,
      },
      body: new URLSearchParams(fields.code ? { phone: fields.phone, code: fields.code } : { phone: fields.phone }),
    })
    if (!response.ok) return 'failed'
    const body = (await response.json()) as { result?: string }
    return PROVE_ANSWERS[body.result ?? ''] ?? 'failed'
  } catch {
    return 'failed'
  }
}
