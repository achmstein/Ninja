// Query keys for the server data the generated client does not cover (the hand-written
// clients): one function per key's first part, so a refresh names the same key its query does.
// Called bare it is that first part alone, which refreshes everything under it.

export const claimPreviewKey = (...parts: unknown[]) => ['claimPreview', ...parts] as const

export const myProfileKey = (...parts: unknown[]) => ['my-profile', ...parts] as const

export const myServiceRequestsKey = (...parts: unknown[]) => ['my-service-requests', ...parts] as const

export const myTopItemsKey = (...parts: unknown[]) => ['myTopItems', ...parts] as const

export const notificationPreferencesKey = (...parts: unknown[]) => ['notification-preferences', ...parts] as const

export const roomAvailabilitySubscriptionKey = (...parts: unknown[]) => ['room-availability-subscription', ...parts] as const

// The address form's own copy of the profile, under the key it has always used: a separate cache entry
// from myProfileKey ('my-profile'), so saving the profile does not refresh it
export const addressFormProfileKey = (...parts: unknown[]) => ['myProfile', ...parts] as const
