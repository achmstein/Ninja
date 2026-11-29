import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { BrandDto } from '@ninja/api/control'
import { ARABIC_FONTS, knownFont, LATIN_FONTS } from '@ninja/web-core/brand-fonts'
import { useT } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { isHexColor } from '@/lib/tenant'
import { toast } from '@/lib/toast'
import { dockOf, type Dock } from '@/components/brand/dock-field'
import { type PreviewDraft } from '@/components/brand/phone-preview'
import { fromLocalizedValue, isBlank, toLocalizedValue } from '@/components/localized-input'
import { updateTenantBrandMutation } from '../api/mutations'
import { getTenantBrandQueryKey } from '../api/queries'
import { type DefaultTheme } from '../new-tenant-business'
import { DEFAULT, imagesOf, menuLayoutOf, placesLayoutOf } from './brand-model'

/** The tenant's brand as edited from the console: colours, fonts and images, what changed, and saving */
export function useBrandForm({
  slug,
  brand,
  onDraft,
  onQuietSave,
}: {
  slug: string
  brand: BrandDto
  onDraft: (draft: PreviewDraft | null) => void
  /** A version saved by a style picked on its own, before it lands */
  onQuietSave: (version: string) => void
}) {
  const t = useT()
  const queryClient = useQueryClient()

  const [name, setName] = useState(toLocalizedValue(brand.name))
  const [primary, setPrimary] = useState(brand.primaryColor ?? '')
  const [accent, setAccent] = useState(brand.theme.accent ?? '')
  const [surface, setSurface] = useState(brand.theme.surface ?? '')
  const [radius, setRadius] = useState(brand.theme.radius ?? DEFAULT)
  const [headerSize, setHeaderSize] = useState(brand.theme.headerSize ?? DEFAULT)
  const [fontLatin, setFontLatin] = useState(knownFont(brand.theme.fontLatin, LATIN_FONTS) ?? DEFAULT)
  const [fontArabic, setFontArabic] = useState(knownFont(brand.theme.fontArabic, ARABIC_FONTS) ?? DEFAULT)
  const [darkPrimary, setDarkPrimary] = useState(brand.theme.dark?.primary ?? '')
  const [darkAccent, setDarkAccent] = useState(brand.theme.dark?.accent ?? '')
  const [darkSurface, setDarkSurface] = useState(brand.theme.dark?.surface ?? '')
  const [dock, setDock] = useState<Dock>(dockOf(brand.theme.slab))
  const [menuLayout, setMenuLayout] = useState(menuLayoutOf(brand.theme.layout?.menuItem))
  const [placesLayout, setPlacesLayout] = useState(placesLayoutOf(brand.theme.layout?.places))
  const savedMode: DefaultTheme =
    brand.theme.mode === 'light' || brand.theme.mode === 'dark' ? brand.theme.mode : 'device'
  const [mode, setMode] = useState<DefaultTheme>(savedMode)

  const orNull = (v: string) => (v.trim() ? v.trim().toLowerCase() : null)

  const save = useMutation({
    ...updateTenantBrandMutation(),
    onSuccess: (saved) => {
      queryClient.setQueryData(getTenantBrandQueryKey({ path: { slug } }), saved)
      toast.success(t('brandSaved'))
    },
    onError: (e) => toast.error(problemDetail(e) || t('brandSaveFailed')),
  })

  // The menu's style and the Book tab's are seen at once in the app, so each is saved as it is picked: the
  // brand as it is saved, with that one part of its layout changed. The form's other edits stay drafts
  const saveLayout = useMutation({
    ...updateTenantBrandMutation(),
    onSuccess: (saved) => {
      onQuietSave(String(saved.version))
      queryClient.setQueryData(getTenantBrandQueryKey({ path: { slug } }), saved)
      toast.success(t('brandSaved'))
    },
    onError: (e) => {
      setMenuLayout(menuLayoutOf(brand.theme.layout?.menuItem))
      setPlacesLayout(placesLayoutOf(brand.theme.layout?.places))
      toast.error(problemDetail(e) || t('brandSaveFailed'))
    },
  })
  const pickLayout = (part: 'menuItem' | 'places', value: string) => {
    if (part === 'menuItem') setMenuLayout(value)
    else setPlacesLayout(value)
    const layout = brand.theme.layout ?? {
      menuItem: null,
      categories: null,
      header: null,
      buttons: null,
      surface: null,
      density: null,
      places: null,
    }
    saveLayout.mutate({
      path: { slug },
      body: {
        name: brand.name,
        primaryColor: brand.primaryColor ?? null,
        customerUrl: brand.customerUrl ?? null,
        features: brand.features,
        theme: { ...brand.theme, layout: { ...layout, [part]: value === DEFAULT ? null : value } },
        locale: brand.locale,
      },
    })
  }

  const themeOf = (f: {
    accent: string
    surface: string
    radius: string
    headerSize: string
    fontLatin: string
    fontArabic: string
    darkPrimary: string
    darkAccent: string
    darkSurface: string
    dock: Dock
    menuLayout: string
    placesLayout: string
  }) => {
    const dark = { primary: orNull(f.darkPrimary), accent: orNull(f.darkAccent), surface: orNull(f.darkSurface) }
    // The menu's style and the Book tab's are this tab's; the layout's other parts go back as they came (the stack replaces the whole theme)
    const kept = brand.theme.layout ?? {
      menuItem: null,
      categories: null,
      header: null,
      buttons: null,
      surface: null,
      density: null,
      places: null,
    }
    const layout = {
      ...kept,
      menuItem: f.menuLayout === DEFAULT ? null : f.menuLayout,
      places: f.placesLayout === DEFAULT ? null : f.placesLayout,
    }
    return {
      accent: orNull(f.accent),
      surface: orNull(f.surface),
      radius: f.radius === DEFAULT ? null : f.radius,
      headerSize: f.headerSize === DEFAULT ? null : f.headerSize,
      fontLatin: f.fontLatin === DEFAULT ? null : f.fontLatin,
      fontArabic: f.fontArabic === DEFAULT ? null : f.fontArabic,
      dark: dark.primary || dark.accent || dark.surface ? dark : null,
      // Ninja is the only style for now, worn whole
      style: 'ninja',
      slab: f.dock === 'neutral' ? 'neutral' : null,
      layout: Object.values(layout).some(Boolean) ? layout : null,
    }
  }
  const theme = useMemo(
    () =>
      themeOf({
        accent,
        surface,
        radius,
        headerSize,
        fontLatin,
        fontArabic,
        darkPrimary,
        darkAccent,
        darkSurface,
        dock,
        menuLayout,
        placesLayout,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      accent,
      surface,
      radius,
      headerSize,
      fontLatin,
      fontArabic,
      darkPrimary,
      darkAccent,
      darkSurface,
      dock,
      menuLayout,
      placesLayout,
    ]
  )
  const draft = useMemo<PreviewDraft>(
    () => ({
      name: { en: name.en, ar: name.ar },
      primaryColor: orNull(primary),
      theme,
      images: imagesOf(brand),
      currency: brand.locale.currency,
    }),
    [name, primary, theme, brand]
  )
  const saved = useMemo(
    () => ({
      name: toLocalizedValue(brand.name),
      primaryColor: orNull(brand.primaryColor ?? ''),
      theme: themeOf({
        accent: brand.theme.accent ?? '',
        surface: brand.theme.surface ?? '',
        radius: brand.theme.radius ?? DEFAULT,
        headerSize: brand.theme.headerSize ?? DEFAULT,
        fontLatin: knownFont(brand.theme.fontLatin, LATIN_FONTS) ?? DEFAULT,
        fontArabic: knownFont(brand.theme.fontArabic, ARABIC_FONTS) ?? DEFAULT,
        darkPrimary: brand.theme.dark?.primary ?? '',
        darkAccent: brand.theme.dark?.accent ?? '',
        darkSurface: brand.theme.dark?.surface ?? '',
        dock: dockOf(brand.theme.slab),
        menuLayout: menuLayoutOf(brand.theme.layout?.menuItem),
        placesLayout: placesLayoutOf(brand.theme.layout?.places),
      }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [brand]
  )
  const dirty =
    JSON.stringify({ name: draft.name, primaryColor: draft.primaryColor, theme: draft.theme }) !== JSON.stringify(saved)
  const changed = dirty || mode !== savedMode
  useEffect(() => onDraft(dirty ? draft : null), [dirty, draft, onDraft])
  useEffect(() => () => onDraft(null), [onDraft])

  const colorOk = (v: string) => v === '' || isHexColor(v)
  const canSubmit =
    changed &&
    !isBlank(name) &&
    [primary, accent, surface, darkPrimary, darkAccent, darkSurface].every(colorOk) &&
    !save.isPending

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    save.mutate({
      path: { slug },
      body: {
        name: fromLocalizedValue(name),
        primaryColor: orNull(primary),
        // Where customers go is the record's domain (Connections), the switches the Plan tab's: both go back as they are
        customerUrl: brand.customerUrl ?? null,
        features: brand.features,
        theme: { ...theme, mode: mode === 'device' ? null : mode },
        locale: brand.locale,
      },
    })
  }
  return {
    t,
    queryClient,
    name,
    setName,
    primary,
    setPrimary,
    accent,
    setAccent,
    surface,
    setSurface,
    radius,
    setRadius,
    headerSize,
    setHeaderSize,
    fontLatin,
    setFontLatin,
    fontArabic,
    setFontArabic,
    darkPrimary,
    setDarkPrimary,
    darkAccent,
    setDarkAccent,
    darkSurface,
    setDarkSurface,
    dock,
    setDock,
    menuLayout,
    setMenuLayout,
    placesLayout,
    setPlacesLayout,
    savedMode,
    mode,
    setMode,
    orNull,
    save,
    saveLayout,
    pickLayout,
    themeOf,
    theme,
    draft,
    saved,
    dirty,
    changed,
    colorOk,
    canSubmit,
    submit,
  }
}
