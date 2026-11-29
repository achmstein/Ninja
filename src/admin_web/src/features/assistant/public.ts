// What other features use of assistant: they import it from here, never from its files
export { assistErrorMessage, assistRetryAfter } from './assist/errors'
export { FormFillButton } from './assist/form-fill-button'
export { halfFilled, hasText } from './assist/helpers'
export { useAiAvailable } from './assist/use-ai-available'
export { useCustomizationsAssist } from './assist/use-customizations-assist'
export { localizedFields, mergeLocalized, type FillField } from './assist/use-form-fill'
export {
  LOCALIZE_CATEGORY,
  LOCALIZE_MENU_ITEM,
  LOCALIZE_STOCK_ITEM,
  useLocalizeAssist,
} from './assist/use-localize-assist'
export { useNameAssist } from './assist/use-name-assist'
export { usePairingsAssist } from './assist/use-pairings-assist'
