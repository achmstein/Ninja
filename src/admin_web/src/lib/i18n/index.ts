import { createI18n, createLanguageStore, type TranslateParams } from '@ninja/web-core/i18n'
import { messages } from '../i18n.gen'
// Strings that only exist on the admin web (the mobile admin app has no
// equivalent screens or phrasing). Same voice as the ARBs.
import { accountsMessages } from './accounts'
import { announcementsMessages } from './announcements'
import { apiMessages } from './api'
import { appMessages } from './app'
import { appsMessages } from './apps'
import { assistantMessages } from './assistant'
import { authMessages } from './auth'
import { branchesMessages } from './branches'
import { brandMessages } from './brand'
import { commonMessages } from './common'
import { componentsMessages } from './components'
import { computedMessages } from './computed'
import { couriersMessages } from './couriers'
import { customersMessages } from './customers'
import { dashboardMessages } from './dashboard'
import { errorsMessages } from './errors'
import { financeMessages } from './finance'
import { hooksMessages } from './hooks'
import { inventoryMessages } from './inventory'
import { inventoryCorrectionMessages } from './inventory-corrections'
import { libMessages } from './lib'
import { loyaltyMessages } from './loyalty'
import { menuMessages } from './menu'
import { menuBulkMessages } from './menu-bulk'
import { ordersMessages } from './orders'
import { paymentsMessages } from './payments'
import { payrollMessages } from './payroll'
import { placesMessages } from './places'
import { promotionsMessages } from './promotions'
import { recipesMessages } from './recipes'
import { requestsMessages } from './requests'
import { ridersMessages } from './riders'
import { routesMessages } from './routes'
import { settingsMessages } from './settings'
import { sharedMessages } from './shared'
import { staffMessages } from './staff'
import { summaryMessages } from './summary'
import { talabatMessages } from './talabat'
import { tillMessages } from './till'

// Each area keeps its own strings beside the others (lib/i18n/<area>.ts)
const webExtras = {
  ...accountsMessages,
  ...announcementsMessages,
  ...apiMessages,
  ...appMessages,
  ...appsMessages,
  ...assistantMessages,
  ...authMessages,
  ...branchesMessages,
  ...brandMessages,
  ...commonMessages,
  ...componentsMessages,
  ...computedMessages,
  ...couriersMessages,
  ...customersMessages,
  ...dashboardMessages,
  ...errorsMessages,
  ...financeMessages,
  ...hooksMessages,
  ...inventoryMessages,
  ...inventoryCorrectionMessages,
  ...libMessages,
  ...loyaltyMessages,
  ...menuMessages,
  ...menuBulkMessages,
  ...ordersMessages,
  ...paymentsMessages,
  ...payrollMessages,
  ...placesMessages,
  ...promotionsMessages,
  ...recipesMessages,
  ...requestsMessages,
  ...ridersMessages,
  ...routesMessages,
  ...settingsMessages,
  ...sharedMessages,
  ...staffMessages,
  ...summaryMessages,
  ...talabatMessages,
  ...tillMessages,
}

const dictionary = { ...messages, ...webExtras }

export type TranslationKey = keyof typeof dictionary

export type { Language, TranslateParams } from '@ninja/web-core/i18n'

/** The `t` function shape shared by `useT()` and `translate` */
export type Translate = (key: TranslationKey, params?: TranslateParams) => string

export const useLanguage = createLanguageStore({ storageKey: 'ninja-admin-language' })

export const { useT, translate, bilingual, useLocalized, useLocale } = createI18n(dictionary, useLanguage)
