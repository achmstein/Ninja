import { createI18n, createLanguageStore, type Message } from '@ninja/web-core/i18n'
// The whole POS dictionary. Same mechanism as admin_web's i18n.ts (small
// zustand-backed dictionary, no framework), and the same voice as the rest
// of the back office.
import { appMessages } from './app'
import { availabilityMessages } from './availability'
import { branchMessages } from './branch'
import { callCentreMessages } from './call-centre'
import { commonMessages } from './common'
import { componentsMessages } from './components'
import { computedMessages } from './computed'
import { customerMessages } from './customer'
import { deliveriesMessages } from './deliveries'
import { floorMessages } from './floor'
import { hooksMessages } from './hooks'
import { libMessages } from './lib'
import { offlineMessages } from './offline'
import { ordersMessages } from './orders'
import { placesMessages } from './places'
import { printingMessages } from './printing'
import { receiptMessages } from './receipt'
import { receiptsMessages } from './receipts'
import { requestsMessages } from './requests'
import { routesMessages } from './routes'
import { saleMessages } from './sale'
import { sendingMessages } from './sending'
import { sharedMessages } from './shared'
import { shiftMessages } from './shift'
import { ticketMessages } from './ticket'

// Each area keeps its own strings beside the others (lib/i18n/<area>.ts)
const dictionary = {
  ...appMessages,
  ...availabilityMessages,
  ...branchMessages,
  ...callCentreMessages,
  ...commonMessages,
  ...componentsMessages,
  ...computedMessages,
  ...customerMessages,
  ...deliveriesMessages,
  ...floorMessages,
  ...hooksMessages,
  ...libMessages,
  ...offlineMessages,
  ...ordersMessages,
  ...placesMessages,
  ...printingMessages,
  ...receiptMessages,
  ...receiptsMessages,
  ...requestsMessages,
  ...routesMessages,
  ...saleMessages,
  ...sendingMessages,
  ...sharedMessages,
  ...shiftMessages,
  ...ticketMessages,
} satisfies Record<string, Message>

export type TranslationKey = keyof typeof dictionary

export type { Language } from '@ninja/web-core/i18n'

export const useLanguage = createLanguageStore({ storageKey: 'ninja-pos-language', followDirection: true })

export const { useT, translate, useLocalized, useLocale } = createI18n(dictionary, useLanguage)
