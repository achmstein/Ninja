import { create } from 'zustand'
import { signInByCode, type CodeAnswer } from '@/lib/session'

/**
 * The steps of signing in by phone looked at without a sign-in to answer them: a development build
 * only, with `?preview-sign-in` (kept for the tab). Any number is "sent" a code; 000000 is the wrong
 * one, any other the right one, and the first right one asks for a name. Signed in this way is only
 * said so here (`signedIn`): nothing is signed in, and the order's button sends nothing.
 */
export const useSignInPreview = create<{ on: boolean; signedIn: boolean; sent: boolean }>(() => ({
  on: import.meta.env.DEV && asked(),
  signedIn: false,
  // The order's button pressed while pretending: its sheet says "sent" for a moment, and it starts over
  sent: false,
}))

/** The preview's Send: nothing is sent; the sheet shows what a sent order says, then the preview starts over */
export function pretendSend() {
  useSignInPreview.setState({ sent: true })
  window.setTimeout(() => useSignInPreview.setState({ sent: false, signedIn: false }), 2400)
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
