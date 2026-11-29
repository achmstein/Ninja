// What other features use of loyalty: they import it from here, never from its files
export { AdjustPointsDialog } from './components/adjust-points-dialog'
export { EarnPointsDialog } from './components/earn-points-dialog'
export { LoyaltyTransactionList } from './components/loyalty-transaction-list'
export { tierNameKeys } from './components/tier-name'
export {
  loyaltyKeys,
  useEnrolCustomer,
  useLoyaltyAccounts,
  useLoyaltyStats,
  useLoyaltyTransactions,
} from './hooks/use-loyalty'
export { loyaltyService } from './services/loyalty-service'
export { tierColors, type LoyaltyAccount, type LoyaltyTier } from './types'
