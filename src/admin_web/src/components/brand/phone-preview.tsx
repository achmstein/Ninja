import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { type BrandThemeInput } from '@ninja/web-core/brand-theme'
import { useTheme } from '@ninja/web-core/theme'
import type { Brand } from '@/lib/brand'
import { type Scheme } from '@/lib/brand-slots'
import { useLanguage, useT, type Language } from '@/lib/i18n'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export type PreviewDraft = BrandThemeInput & {
  name: { en: string; ar: string }
  /** The saved brand, for its images; the draft has no images of its own */
  brand: Brand
  currency: string
}

/** The two switches above a preview: the customer's language and the phone's scheme. */
export function PreviewToggles({
  language,
  scheme,
  onLanguage,
  onScheme,
}: {
  language: Language
  scheme: Scheme
  onLanguage: (l: Language) => void
  onScheme: (s: Scheme) => void
}) {
  const t = useT()
  return (
    <div className='flex items-center justify-center gap-2'>
      <ToggleGroup
        type='single'
        variant='outline'
        size='sm'
        value={language}
        onValueChange={(v) => v && onLanguage(v as Language)}
        aria-label={t('language')}
      >
        <ToggleGroupItem value='en' aria-label={t('english')}>
          EN
        </ToggleGroupItem>
        <ToggleGroupItem value='ar' aria-label={t('arabic')}>
          ع
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        type='single'
        variant='outline'
        size='sm'
        value={scheme}
        onValueChange={(v) => v && onScheme(v as Scheme)}
        aria-label={t('theme')}
      >
        <ToggleGroupItem value='light' aria-label={t('light')}>
          <Sun />
        </ToggleGroupItem>
        <ToggleGroupItem value='dark' aria-label={t('dark')}>
          <Moon />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}

/** The preview's own language and scheme, starting from the app's. */
export function usePreviewState() {
  const uiLanguage = useLanguage((s) => s.language)
  const { resolvedTheme } = useTheme()
  const [language, setLanguage] = useState<Language>(uiLanguage)
  const [scheme, setScheme] = useState<Scheme>(resolvedTheme)
  return { language, scheme, setLanguage, setScheme }
}
