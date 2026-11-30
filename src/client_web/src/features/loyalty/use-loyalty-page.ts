import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { allOf } from '@ninja/web-core/query-keys'
import { getAccountQueryKey } from '@/api/queries'
import { useLanguage, useT, type TranslationKey } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { createAccountMutation } from './api/mutations'
import { getAccountOptions, getTransactionsOptions } from './api/queries'
import { TIER_KEYS, useTierProgress } from './loyalty'

const transactionTypeKeys: Record<string, TranslationKey> = {
  purchase: 'transactionTypePurchase',
  bonus: 'transactionTypeBonus',
  referral: 'transactionTypeReferral',
  promotion: 'transactionTypePromotion',
  redemption: 'transactionTypeRedemption',
  adjustment: 'transactionTypeAdjustment',
}

/**
 * The customer's points, as any theme draws them: still finding out whether they have an account
 * (so the card never flashes at 0 before the way to join appears), the way to join when they have
 * none, else the balance, the tier, the way to the next one and the recent moves, each worded.
 */
export function useLoyaltyPage() {
  const t = useT()
  const auth = useAuth()
  const queryClient = useQueryClient()
  const language = useLanguage((s) => s.language)
  const userId = auth.user?.profile?.sub ?? ''

  // As the app words it: relative for the first week, then "MMM d"
  const [nowMs] = useState(() => Date.now())
  const relativeDate = (iso: string) => {
    const date = new Date(iso)
    const days = Math.floor((nowMs - date.getTime()) / 86_400_000)
    if (days <= 0) return t('today')
    if (days === 1) return t('yesterday')
    if (days < 7) return t('daysAgo', { days })
    return date.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric' })
  }

  const accountQuery = useQuery({ ...getAccountOptions({ path: { userId } }), enabled: !!userId, retry: false })
  const account = accountQuery.data
  const hasAccount = !accountQuery.isError && account != null

  const { data: transactions = [] } = useQuery({
    ...getTransactionsOptions({ path: { userId }, query: { max: 50 } }),
    enabled: hasAccount && !!userId,
  })

  const joinProgram = useMutation({
    ...createAccountMutation(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: allOf(getAccountQueryKey) }),
    onError: () => toast.error(t('anErrorOccurred')),
  })

  const lifetime = Number(account?.lifetimePoints ?? 0)
  const { nextTier, progress } = useTierProgress(lifetime, hasAccount)
  const tier = (account?.currentTier ?? 'Bronze').toLowerCase()

  return {
    status: accountQuery.isLoading
      ? ('loading' as const)
      : accountQuery.isError
        ? ('join' as const)
        : ('member' as const),
    join: () => joinProgram.mutate({ body: { userId } }),
    joining: joinProgram.isPending,
    points: Number(account?.pointsBalance ?? 0),
    lifetime,
    /** How far to the next tier, 0 to 1 */
    progress,
    tierName: TIER_KEYS[tier] ? t(TIER_KEYS[tier]) : (account?.currentTier ?? ''),
    /** "120 points to Gold", while there is a tier above */
    toNextTier: nextTier
      ? t('pointsToNextTier', { points: Number(nextTier.pointsRequired) - lifetime, tier: nextTier.name })
      : null,
    moves: transactions.map((tx) => {
      const typeKey = transactionTypeKeys[(tx.type ?? '').toLowerCase()]
      return {
        id: String(tx.id),
        points: Number(tx.points ?? 0),
        label: typeKey ? t(typeKey) : (tx.type ?? ''),
        detail: [tx.createdAt && relativeDate(tx.createdAt), tx.description].filter(Boolean).join(' · '),
      }
    }),
  }
}

export type LoyaltyPage = ReturnType<typeof useLoyaltyPage>
