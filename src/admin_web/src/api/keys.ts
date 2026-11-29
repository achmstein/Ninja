// Query keys for the server data the generated client does not cover (the hand-written
// clients): one function per key's first part, so a refresh names the same key its query does.
// Called bare it is that first part alone, which refreshes everything under it.

export const accountsKey = (...parts: unknown[]) => ['accounts', ...parts] as const

export const announcementsKey = (...parts: unknown[]) => ['announcements', ...parts] as const

export const customerLookupKey = (...parts: unknown[]) => ['customerLookup', ...parts] as const

export const loyaltyAccountKey = (...parts: unknown[]) => ['loyaltyAccount', ...parts] as const

export const serviceRequestsKey = (...parts: unknown[]) => ['service-requests', ...parts] as const

export const staffKey = (...parts: unknown[]) => ['staff', ...parts] as const

export const usersKey = (...parts: unknown[]) => ['users', ...parts] as const
