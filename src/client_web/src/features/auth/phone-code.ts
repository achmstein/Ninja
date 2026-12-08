import { create } from 'zustand'
import { provePhone, signInByCode, type CodeAnswer } from '@/lib/phone-session'
import { mergeIntoProvedNumber } from '@/lib/services/identity'

/**
 * The steps of signing in by phone looked at without a sign-in to answer them: a development build
 * only, with `?preview-sign-in` (kept for the tab). Any number is "sent" a code; 000000 is the wrong
 * one, any other the right one, and the first right one asks for a name. Google and Apple pretend too:
 * in at once, with a number no code has shown yet, so Send turns to proving it first. Signed in this
 * way is only said so here (`signedIn`): nothing is signed in, and the order's button sends nothing.
 */
export const useSignInPreview = create<{
  on: boolean
  signedIn: boolean
  /** In by pretend Google or Apple, and the number not proved yet */
  mustProve: boolean
  sent: boolean
}>(() => ({
  on: import.meta.env.DEV && asked(),
  signedIn: false,
  mustProve: false,
  // The order's button pressed while pretending: its sheet says "sent" for a moment, and it starts over
  sent: false,
}))

/** The preview's Google or Apple: in at once, as their window would leave them, the number still to prove */
export function pretendSocial() {
  useSignInPreview.setState({ signedIn: true, mustProve: true })
}

/** The preview's Send: nothing is sent; the sheet shows what a sent order says, then the preview starts over */
export function pretendSend() {
  useSignInPreview.setState({ sent: true })
  window.setTimeout(() => useSignInPreview.setState({ sent: false, signedIn: false, mustProve: false }), 2400)
}

function asked(): boolean {
  try {
    if (new URLSearchParams(location.search).has('preview-sign-in')) sessionStorage.setItem('nj_preview_sign_in', '1')
    return sessionStorage.getItem('nj_preview_sign_in') === '1'
  } catch {
    return false
  }
}

/** A number, or the number and its code (and the name a new account takes), sent to the sign-in */
export async function sendPhoneCode(
  fields: { phone: string; code?: string; first_name?: string; last_name?: string },
  language: string
): Promise<CodeAnswer> {
  if (useSignInPreview.getState().on) {
    await new Promise((done) => setTimeout(done, 600))
    if (!fields.code) return 'sent'
    if (fields.code === '000000') return 'wrong'
    if (!fields.first_name || !fields.last_name) return 'nameNeeded'
    useSignInPreview.setState({ signedIn: true })
    return 'ok'
  }
  const sent: Record<string, string> = {}
  for (const [key, value] of Object.entries(fields)) if (value) sent[key] = value
  return signInByCode(sent, language)
}

/**
 * The same for a customer already signed in (by Google or Apple) whose number no code has shown is theirs
 * yet, answered in the sign-in's own words: 'ok' once the number is proved on their account. A number
 * that already had an account takes this sign-in's empty new one into it, and the number is signed in with
 * the code just typed. One whose account is used too is the same person twice: this account is folded
 * into the number's (orders, points, their Google or Apple) and the number signed in the same way; 'taken'
 * only when that is refused.
 */
export async function provePhoneCode(
  fields: { phone: string; code?: string },
  language: string
): Promise<CodeAnswer | 'taken'> {
  if (useSignInPreview.getState().on) {
    await new Promise((done) => setTimeout(done, 600))
    if (!fields.code) return 'sent'
    if (fields.code === '000000') return 'wrong'
    useSignInPreview.setState({ mustProve: false })
    return 'ok'
  }
  const answer = await provePhone(fields, language)
  if (answer === 'proved') return 'ok'
  if (answer === 'joined') return signInByCode({ phone: fields.phone, code: fields.code ?? '' }, language)
  if (answer === 'merge') {
    if (!(await mergeIntoProvedNumber())) return 'taken'
    return signInByCode({ phone: fields.phone, code: fields.code ?? '' }, language)
  }
  return answer
}
