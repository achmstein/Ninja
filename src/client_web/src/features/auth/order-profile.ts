/** The order's read of the profile; marked stale once a number is proved, to be read again */
export const ORDER_PROFILE = ['order-profile'] as const

/** One account's read of it, under the key every account's is found by */
export const orderProfileKey = (account: string | undefined) => [...ORDER_PROFILE, account] as const
