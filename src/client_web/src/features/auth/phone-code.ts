import { provePhone, signInByCode, type CodeAnswer } from '@/lib/phone-session'
import { mergeIntoProvedNumber } from '@/lib/services/identity'

/** A number, or the number and its code (and the name a new account takes), sent to the sign-in */
export async function sendPhoneCode(
  fields: { phone: string; code?: string; first_name?: string; last_name?: string },
  language: string
): Promise<CodeAnswer> {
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
  const answer = await provePhone(fields, language)
  if (answer === 'proved') return 'ok'
  if (answer === 'joined') return signInByCode({ phone: fields.phone, code: fields.code ?? '' }, language)
  if (answer === 'merge') {
    if (!(await mergeIntoProvedNumber())) return 'taken'
    return signInByCode({ phone: fields.phone, code: fields.code ?? '' }, language)
  }
  return answer
}
