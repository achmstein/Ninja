import { apiClient } from '../api-client'
import { renewSession } from '../session'

// Handwritten client for Identity.API (no OpenAPI document is emitted for
// it). Mirrors client_app/lib/features/settings/services/settings_service.dart.

const BASE = '/api/identity'

export type MyProfile = {
  name?: string | null
  firstName?: string | null
  lastName?: string | null
  email?: string | null
  phoneNumber?: string | null
  /** The number was shown to be theirs by a code sent to it; absent from a server that does not say */
  phoneProved?: boolean
}

/** First and last name to fill a form with: the profile's own, or a whole name split at its first space */
export function namePartsOf(profile: MyProfile | null | undefined, fallbackName?: string | null): [string, string] {
  if (profile?.firstName || profile?.lastName) return [profile.firstName?.trim() ?? '', profile.lastName?.trim() ?? '']
  const whole = (profile?.name || fallbackName || '').trim()
  const space = whole.indexOf(' ')
  return space < 0 ? [whole, ''] : [whole.slice(0, space), whole.slice(space + 1).trim()]
}

/**
 * Whether the profile holds both a first and a last name. An Apple account can
 * come without either (Apple gives the name on the first sign-in only, and the
 * browser's sign-in never passes it on), so it is asked for what it lacks.
 */
export function hasWholeName(profile: MyProfile | null | undefined): boolean {
  return !!profile?.firstName?.trim() && !!profile?.lastName?.trim()
}

export async function getMyProfile(): Promise<MyProfile> {
  const response = await apiClient.get<MyProfile>(`${BASE}/my-profile`)
  return response.data
}

export async function updateProfile(firstName: string, lastName: string, phoneNumber: string): Promise<void> {
  await apiClient.post(`${BASE}/update-profile`, { firstName, lastName, phoneNumber })
  // The token carries the name every order and bill is made under: renewed
  // now, the next one says the new name rather than the old one until it
  // runs out. Saved either way; a renewal that fails is left to the next.
  await renewSession(true).catch(() => {})
}

/**
 * The signed-in account folded into the account of the number it proved a moment ago (the sign-in answered
 * 'merge'): its orders, points and Google or Apple go over, and it is switched off and signed out. False
 * when Identity refused (the proof gone, or the number on a staff login): nothing was changed.
 */
export async function mergeIntoProvedNumber(): Promise<boolean> {
  try {
    await apiClient.post(`${BASE}/me/merge-into-proved`)
    return true
  } catch {
    return false
  }
}

export async function changePassword(newPassword: string): Promise<void> {
  await apiClient.post(`${BASE}/change-password`, { newPassword })
}

export async function deleteAccount(): Promise<void> {
  await apiClient.delete(`${BASE}/delete-account`)
}
