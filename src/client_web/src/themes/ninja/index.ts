import { AccountScreen } from '@/features/account/public'
import { ReceiptScreen } from '@/features/bills/public'
import { LoyaltyScreen } from '@/features/loyalty/public'
import { ItemScreen, MenuScreen } from '@/features/menu/public'
import { StaysScreen } from '@/features/places/public'
import type { Screens, Theme } from '../types'

/** Ninja: the default theme, and the one every other falls back to for a page it does not draw */
export const ninja = {
  key: 'ninja',
  name: { en: 'Ninja', ar: 'نينجا' },
  screens: {
    menu: MenuScreen,
    item: ItemScreen,
    receipt: ReceiptScreen,
    stays: StaysScreen,
    loyalty: LoyaltyScreen,
    account: AccountScreen,
  },
} satisfies Theme & { screens: Screens }
