import { useQuery } from '@tanstack/react-query'
import { identityUserSearchKey } from '@/api/keys'
import { apiClient } from '@/lib/api-client'
import { digitCount, normalizePhone } from '@/lib/phone'
import { useDebounced } from '@/lib/use-debounced'
import { type SaleCustomer } from '@/features/sale/cart'
import { MIN_PHONE_DIGITS } from '@/features/sale/sale-delivery'
import { getKnownDeliveryAddressesOptions } from './api/queries'
import { SUGGEST_PHONE_DIGITS } from './phone-delivery-form'

// Keycloak user as the identity route returns it (see sale/customer-dialog)
type IdentityUser = {
  id: string
  username?: string
  firstName?: string
  lastName?: string
  phoneNumber?: string
  enabled?: boolean
}

const toCustomer = (user: IdentityUser): SaleCustomer => ({
  id: user.id,
  name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || '',
  phone: user.phoneNumber ?? null,
})

/**
 * Who the number belongs to, as it is typed: the customer account that has
 * exactly this number, and until there is one, the few customers whose
 * numbers hold the digits typed so far, a tap away.
 */
export function useAccountByPhone(phone: string, country: string, enabled: boolean) {
  const typed = digitCount(phone) >= SUGGEST_PHONE_DIGITS ? phone.trim() : ''
  const search = useDebounced(typed, 300)
  const query = useQuery({
    queryKey: identityUserSearchKey(search, 'deliveryPhone'),
    queryFn: async () =>
      (
        await apiClient.get<IdentityUser[]>('/api/identity/users', {
          params: { search, excludeRole: 'Admin,Owner,Cashier', merged: false, max: 5 },
        })
      ).data,
    enabled: enabled && search !== '',
    staleTime: 60_000,
  })
  const none = { account: null, suggestions: [] as SaleCustomer[], searching: false }
  if (!enabled || typed === '') return none
  if (search !== typed || query.isLoading) return { ...none, searching: true }
  const wanted = normalizePhone(phone, country)
  const users = (query.data ?? []).filter((u) => u.enabled !== false && !!u.phoneNumber)
  const exact = users.find((u) => normalizePhone(u.phoneNumber!, country) === wanted)
  return {
    account: exact ? toCustomer(exact) : null,
    suggestions: exact ? [] : users.slice(0, 4).map(toCustomer),
    searching: false,
  }
}

/**
 * Where this customer had deliveries before, and the addresses they saved in
 * the app: by their account when they have one, and by their number.
 */
export function useKnownAddresses(customerId: string | null, phone: string, country: string) {
  const lookupPhone = useDebounced(digitCount(phone) >= MIN_PHONE_DIGITS ? normalizePhone(phone, country) : '', 400)
  const known = useQuery({
    ...getKnownDeliveryAddressesOptions({
      query: { customerUserId: customerId ?? undefined, phone: lookupPhone || undefined },
    }),
    enabled: !!customerId || lookupPhone !== '',
  })
  return { known, addresses: known.data ?? [], lookupPhone }
}
