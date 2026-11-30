import { AccountScreen, ProfileScreen } from '@/features/account/screens'
import { ClaimScreen } from '@/features/auth/screens'
import { BillsScreen, ReceiptScreen } from '@/features/bills/screens'
import { ShareLocationScreen } from '@/features/delivery/screens'
import { LoyaltyScreen } from '@/features/loyalty/screens'
import { ItemScreen, MenuScreen } from '@/features/menu/screens'
import { PayOrderScreen, PayReturnScreen } from '@/features/pay/screens'
import { PlacesScreen, ReadingScreen, StaysScreen } from '@/features/places/screens'
import { SettingsScreen } from '@/features/settings/screens'
import { NinjaFrame } from '@/features/shell/screens'
import type { Screens, Theme } from '../types'

/** Ninja: the default theme, and the one every other falls back to for a page it does not draw */
export const ninja = {
  key: 'ninja',
  name: { en: 'Ninja', ar: 'نينجا' },
  screens: {
    frame: NinjaFrame,
    menu: MenuScreen,
    item: ItemScreen,
    receipt: ReceiptScreen,
    stays: StaysScreen,
    loyalty: LoyaltyScreen,
    account: AccountScreen,
    bills: BillsScreen,
    placeLink: ReadingScreen,
    shareLocation: ShareLocationScreen,
    payOrder: PayOrderScreen,
    payReturn: PayReturnScreen,
    profile: ProfileScreen,
    settings: SettingsScreen,
    claim: ClaimScreen,
    places: PlacesScreen,
  },
} satisfies Theme & { screens: Screens }
