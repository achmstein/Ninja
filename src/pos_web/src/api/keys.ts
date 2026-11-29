// Query keys for the server data the generated client does not cover (the hand-written
// clients): one function per key's first part, so a refresh names the same key its query does.
// Called bare it is that first part alone, which refreshes everything under it.

export const customerLookupKey = (...parts: unknown[]) => ['customerLookup', ...parts] as const

export const customerTopItemsKey = (...parts: unknown[]) => ['customerTopItems', ...parts] as const

export const identityUserSearchKey = (...parts: unknown[]) => ['identityUserSearch', ...parts] as const

export const itemPreferenceForCustomerKey = (...parts: unknown[]) => ['itemPreferenceForCustomer', ...parts] as const

export const printConnectorStatusKey = (...parts: unknown[]) => ['print-connector-status', ...parts] as const

export const tillStaffKey = (...parts: unknown[]) => ['tillStaff', ...parts] as const
