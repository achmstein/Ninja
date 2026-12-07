import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { usePhoneRule } from '@/lib/brand'
import { useLanguage, useT } from '@/lib/i18n'
import { getAuthority, loginPageParams } from '@/lib/oidc'
import { normalizePhone } from '@/lib/phone'
import { useTheme } from '@/context/theme-provider'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useSignInPreview } from '../phone-code'
import { PhoneSteps } from './phone-steps'

/**
 * Whether this visit sees the dock's preview panel (lib/dock-preview): only
 * in a development build, and only when the address asks for it
 * (`?preview-account`, kept for the tab).
 */
export function accountPreview(): boolean {
  if (!import.meta.env.DEV) return false
  return asked('preview-account', 'nj_preview_account')
}

/** The cache key of the business's answer, by its sign-in's address */
const phoneSignInKey = (authority: string) => ['phone-sign-in', authority] as const

/** What the business's sign-in last said: whether a code can go out now */
let phoneLive = false

/**
 * Whether customers sign in with their phone: the business's sign-in says so
 * (GET {realm}/phone-sign-in/status, src/keycloak-phone), true while the platform's
 * WhatsApp is switched on, so the control panel shows or hides the phone
 * with no new build. A visit can still turn it on for itself with
 * `?phone-account`, kept for the tab, to try it with a test number.
 */
export function usePhoneSignIn(): boolean {
  const status = useQuery({
    queryKey: phoneSignInKey(getAuthority()),
    queryFn: async () => {
      const response = await fetch(`${getAuthority()}/phone-sign-in/status`)
      if (!response.ok) return false
      const body = (await response.json()) as { available?: boolean }
      // Kept for phoneAccountOn(), which the order's sending asks outside a component
      phoneLive = body.available === true
      return phoneLive
    },
    staleTime: 60_000,
    retry: false,
  })
  const preview = useSignInPreview((p) => p.on)
  return status.data === true || preview || asked('phone-account', 'nj_phone_account')
}

/** The same, outside a component: what the sign-in last said, or the visit's own `?phone-account` */
export function phoneAccountOn(): boolean {
  return phoneLive || asked('phone-account', 'nj_phone_account')
}

function asked(param: string, key: string): boolean {
  try {
    if (new URLSearchParams(location.search).has(param)) sessionStorage.setItem(key, '1')
    return sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/** Set as the customer leaves to prove their number, so the order they were sending is open when they are back */
const RESUME_KEY = 'nj_order_after_sign_in'

/** Leaving to sign in from the open order, by any way in: it is open again when they are back */
export function keepOrderOpen() {
  try {
    sessionStorage.setItem(RESUME_KEY, '1')
  } catch {
    // They come back to the menu instead of the open order
  }
}

/** Whether the customer left to sign in from an order about to be sent; asked once */
export function takeOrderResume(): boolean {
  try {
    const waiting = sessionStorage.getItem(RESUME_KEY) === '1'
    sessionStorage.removeItem(RESUME_KEY)
    return waiting
  } catch {
    return false
  }
}

/**
 * The account a customer makes with their number, outside the order (the You page's card): a small
 * window with the same steps the order's foot walks (PhoneSteps): the number, the code sent to it,
 * a name for an account made now. Proving the number is the sign-in's own business either way; a
 * business whose sign-in does not take a number on the page yet sends the customer to its own page
 * with the number named (`signInWith`), back signed in with their order open as they left it.
 *
 * Returns `signInByPhone()`, which opens the window (with a number the order already knows filled
 * in), and the window to render.
 */
export function usePhoneGate() {
  const t = useT()
  const auth = useAuth()
  const { resolvedTheme } = useTheme()
  const language = useLanguage((s) => s.language)
  const country = usePhoneRule().country
  const [open, setOpen] = useState<{ phone?: string } | null>(null)

  const signInWith = (phone: string) => {
    keepOrderOpen()
    void auth.signinRedirect({
      login_hint: normalizePhone(phone, country),
      extraQueryParams: loginPageParams(resolvedTheme, language).extraQueryParams,
    })
  }

  const signInByPhone = (orderKnows: { phone?: string } = {}) => setOpen(orderKnows)

  // Signed in, the window has nothing left to ask
  const shown = open != null && !auth.isAuthenticated
  const dialog = (
    <Dialog open={shown} onOpenChange={(o) => !o && setOpen(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('phoneGateTitle')}</DialogTitle>
          <DialogDescription className='sr-only'>{t('phoneGateHint')}</DialogDescription>
        </DialogHeader>
        {shown && <PhoneSteps initialPhone={open.phone} onElsewhere={signInWith} autoFocus />}
      </DialogContent>
    </Dialog>
  )
  return { signInByPhone, signInWith, phoneGateDialog: dialog }
}
