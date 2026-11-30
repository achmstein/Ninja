import { useMutation, useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { myProfileKey } from '@/api/keys'
import { useGuestStore } from '@/stores/guest-store'
import { useBranches, useSelectedBranch } from '@/lib/branch'
import { useFeatures } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { getMyProfile } from '@/lib/services/identity'
import { unregisterPush } from '@/lib/use-push'
import { closedAt, useMyBills } from '@/features/bills/public'
import { useInstallAction } from '@/features/install/public'
import { getAccountOptions, TIER_KEYS, useTierProgress } from '@/features/loyalty/public'
import { useAtBranch } from '@/features/places/public'
import { getMyAccountOptions } from './api/queries'

/**
 * The You tab, as any theme draws it: who the visitor is (signed in, a guest by what they gave at
 * their last checkout, or nobody yet), a member's points, what they come back to (their bills this
 * month, their tab, their points), the branch (changed here, not while they are at one), the ways to
 * call, install and sign out.
 */
export function useProfilePage() {
  const t = useT()
  const localized = useLocalized()
  const auth = useAuth()
  const guest = useGuestStore((s) => s.contact)
  const features = useFeatures()
  const branch = useSelectedBranch()
  const { data: branches = [] } = useBranches()
  const atBranch = useAtBranch()
  // Installing the app, for anyone who let the island's offer go by
  const install = useInstallAction()
  const signedIn = auth.isAuthenticated
  const profile = auth.user?.profile
  const userId = profile?.sub ?? ''

  const myProfile = useQuery({ queryKey: myProfileKey(), queryFn: getMyProfile, enabled: signedIn, retry: false })
  const loyaltyQuery = useQuery({
    ...getAccountOptions({ path: { userId } }),
    enabled: features.loyalty && signedIn && !!userId,
    retry: false,
  })
  const loyalty = loyaltyQuery.isError ? null : loyaltyQuery.data
  const houseAccount = useQuery({ ...getMyAccountOptions(), enabled: features.tabs && signedIn, retry: false })
  const lifetime = Number(loyalty?.lifetimePoints ?? 0)
  const { nextTier, progress } = useTierProgress(lifetime, !!loyalty)
  const tier = (loyalty?.currentTier ?? '').toLowerCase()

  // How many visits this month closed a bill: what the bills row says it holds
  const { data: bills = [] } = useMyBills()
  const now = new Date()
  const monthVisits = bills.filter((bill) => {
    const closed = closedAt(bill)
    return closed != null && closed.getMonth() === now.getMonth() && closed.getFullYear() === now.getFullYear()
  }).length

  // Pending while push unregisters
  const signOut = useMutation({
    mutationFn: async () => {
      await unregisterPush()
      void auth.signoutRedirect()
    },
  })

  return {
    signedIn,
    /** What a guest gave at their last checkout, remembered in this browser */
    guest,
    name: signedIn ? myProfile.data?.name || profile?.name || profile?.preferred_username || '' : (guest?.name ?? ''),
    phone: signedIn ? (myProfile.data?.phoneNumber ?? null) : (guest?.phone ?? null),
    features,
    /** A member's points; null for no account, or no loyalty here */
    loyalty: loyalty
      ? {
          points: Number(loyalty.pointsBalance ?? 0),
          /** How far to the next tier, 0 to 1 */
          progress,
          tierName: TIER_KEYS[tier] ? t(TIER_KEYS[tier]) : (loyalty.currentTier ?? ''),
          toNextTier: nextTier
            ? t('pointsToNextTier', { points: Number(nextTier.pointsRequired) - lifetime, tier: nextTier.name })
            : null,
        }
      : null,
    /** Loyalty is on but the customer has no account yet: the row says how to join */
    mayJoinLoyalty: loyaltyQuery.isError,
    /** Owed on the tab when above nothing, in credit below */
    houseBalance: houseAccount.isError ? 0 : Number(houseAccount.data?.balance ?? 0),
    monthVisits,
    branchName: localized(branch?.name),
    canChangeBranch: branches.length > 1 && !atBranch,
    /** Where a delivery goes is kept on the account: only where the business and some branch deliver */
    keepsAddresses: signedIn && features.delivery && branches.some((b) => b.isDeliveryEnabled),
    branchPhone: branch?.phone ?? null,
    install,
    signOut: () => signOut.mutate(),
    signingOut: signOut.isPending,
  }
}

export type ProfilePage = ReturnType<typeof useProfilePage>
