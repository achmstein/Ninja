import { createStaffBrand } from '@ninja/web-core/brand'
import { applyBrandTheme } from '@ninja/web-core/staff-brand-theme'
import { useLanguage } from '@/lib/i18n'

export { useBrandName, useFeatures } from '@ninja/web-core/brand'

// The kitchen display: the business's name, mark and icons
export const { bootBrand, useBrandEffects } = createStaffBrand({
  useLanguage,
  app: 'kds',
  onApply: () => applyBrandTheme(null),
})
