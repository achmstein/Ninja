import { type TranslationKey } from '@/lib/i18n'
import { isValidPhone } from '@/lib/phone'

/** What stops a profile being saved, as the words to say; null when it may go */
export function profileProblem(first: string, last: string, phone: string, country: string): TranslationKey | null {
  if (!first.trim() || !last.trim()) return 'fillAllFields'
  if (!isValidPhone(phone, country)) return 'invalidPhone'
  return null
}

/** The fewest characters a new password may have, as the identity server takes it */
const PASSWORD_MIN = 8

/** What stops a new password being set, as the words to say; null when it may go */
export function passwordProblem(password: string, confirm: string): TranslationKey | null {
  if (password.length < PASSWORD_MIN) return 'passwordMustBe8Chars'
  if (password !== confirm) return 'passwordsDontMatch'
  return null
}
