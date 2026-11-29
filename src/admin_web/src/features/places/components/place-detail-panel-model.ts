import type { KeycloakUser } from '@/features/accounts/public'

export const HISTORY_PAGE = 20

export function displayName(user: KeycloakUser): string {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ')
  return fullName || user.username
}
