import type { ComponentType } from 'react'
import type { AccountPage, ProfilePage } from '@/features/account/screens'
import type { ClaimPage } from '@/features/auth/screens'
import type { BillsPage, ReceiptPage } from '@/features/bills/screens'
import type { ShareLocationPage } from '@/features/delivery/screens'
import type { LoyaltyPage } from '@/features/loyalty/screens'
import type { HomeProps, ItemPage } from '@/features/menu/screens'
import type { PayOrderPage, PayReturnPage } from '@/features/pay/screens'
import type { PlaceLinkPage, PlacesPage, StaysPage } from '@/features/places/screens'
import type { SettingsPage } from '@/features/settings/screens'
import type { FrameProps } from '@/features/shell/screens'

/**
 * What a theme draws: one screen per page of the customer website. Each takes the page's data and
 * callbacks from the feature's hook (the rules stay there), so a theme is only how a page looks and
 * moves. See docs/customer-themes-plan.md.
 */
export type Screens = {
  /** Round every page: the column, the tabs, what floats over the pages */
  frame: ComponentType<FrameProps>
  menu: ComponentType<HomeProps>
  item: ComponentType<ItemPage>
  receipt: ComponentType<ReceiptPage>
  stays: ComponentType<StaysPage>
  loyalty: ComponentType<LoyaltyPage>
  account: ComponentType<AccountPage>
  bills: ComponentType<BillsPage>
  placeLink: ComponentType<PlaceLinkPage>
  shareLocation: ComponentType<ShareLocationPage>
  payOrder: ComponentType<PayOrderPage>
  payReturn: ComponentType<PayReturnPage>
  profile: ComponentType<ProfilePage>
  settings: ComponentType<SettingsPage>
  claim: ComponentType<ClaimPage>
  places: ComponentType<PlacesPage>
}

export type ThemeKey = 'ninja'

export type Theme = {
  key: ThemeKey
  /** As the owner's picker names it */
  name: { en: string; ar: string }
  /** The screens it draws; a page it leaves out is drawn by Ninja */
  screens: Partial<Screens>
}
