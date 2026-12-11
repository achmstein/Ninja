import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Undo2 } from 'lucide-react'
import { type TenantFeatures } from '@ninja/api/tenant'
import { brandQueryKey, useCustomerOrigin, useIsCloudKitchen, type Brand } from '@/lib/brand'
import { imageOf, isMark, isPhoto, type ImageSlot } from '@/lib/brand-slots'
import { contentLanguagesOf, type ContentLanguages } from '@/lib/content-languages'
import { useT, type TranslationKey } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { useLogoCleanup } from '@/components/brand/logo-cleanup'
import { usePreviewState, type PreviewDraft } from '@/components/brand/phone-preview'
import { ImageField } from '@/components/image-field'
import { fromLocalizedValue, isBlank, toLocalizedValue, type LocalizedValue } from '@/components/localized-input'
import {
  deleteTenantImageMutation,
  restorePreviousTenantImageMutation,
  restorePreviousTenantLookMutation,
  updateTenantMutation,
  uploadTenantImageMutation,
} from './api/mutations'
import { type ThemeForm, type TillItems, fromThemeForm, problemDetail, tillItemsOf, toThemeForm } from './brand-model'

/** The brand page's form: name, colours, fonts, images and layouts as edited, what changed, and saving */
export function useBrandForm({ brand }: { brand: Brand }) {
  const t = useT()
  const queryClient = useQueryClient()

  const [arabicStyle, setArabicStyle] = useState<string>(brand.locale.arabicStyle ?? 'egyptian')
  const [contentLanguages, setContentLanguages] = useState<ContentLanguages>(
    contentLanguagesOf(brand.locale.contentLanguages)
  )
  const [name, setName] = useState<LocalizedValue>(toLocalizedValue(brand.name))
  const [color, setColor] = useState(brand.primaryColor ?? '')
  const [theme, setTheme] = useState<ThemeForm>(toThemeForm(brand.theme))
  const [customerUrl, setCustomerUrl] = useState(brand.customerUrl ?? '')
  const [features, setFeatures] = useState<TenantFeatures>(brand.features)
  const cloudKitchen = useIsCloudKitchen()
  const [tillItems, setTillItems] = useState<TillItems>(tillItemsOf(brand.tillItems))
  const [hideSoldOutItems, setHideSoldOutItems] = useState(brand.hideSoldOutItems ?? false)
  const [error, setError] = useState<string | null>(null)

  const put = (next: Brand) => queryClient.setQueryData(brandQueryKey(), next)
  const saved = (data: Brand) => {
    put(data)
    toast.success(t('brandSaved'))
  }

  const update = useMutation({
    ...updateTenantMutation(),
    onSuccess: saved,
    onError: (e) => toast.error(problemDetail(e) || t('brandSaveFailed')),
  })
  const uploadImage = useMutation({
    ...uploadTenantImageMutation(),
    onSuccess: saved,
    onError: (e) => toast.error(problemDetail(e) || t('logoRejected')),
  })
  const deleteImage = useMutation({
    ...deleteTenantImageMutation(),
    onSuccess: saved,
    onError: () => toast.error(t('brandSaveFailed')),
  })
  // The image a slot held before its last replacement or removal comes back; the two change places
  const restoreImage = useMutation({
    ...restorePreviousTenantImageMutation(),
    onSuccess: (data: Brand) => {
      put(data)
      toast.success(t('previousPhotoBack'))
    },
    onError: (e) => toast.error(problemDetail(e) || t('failedToRestore')),
  })
  // The name, colour and theme as they were before the last save that changed them
  const restoreLook = useMutation({
    ...restorePreviousTenantLookMutation(),
    onSuccess: (data: Brand) => {
      put(data)
      toast.success(t('previousLookBack'))
    },
    onError: (e) => toast.error(problemDetail(e) || t('failedToRestore')),
  })
  // The platform's own look: no colour, an empty theme. Staged like any edit, until Save
  const resetLook = () => {
    setColor('')
    // Every theme field blank is the platform's default
    setTheme((current) => Object.fromEntries(Object.keys(current).map((key) => [key, ''])) as ThemeForm)
  }
  // One slot is busy at a time: the one whose request is in flight
  // One after the other, a logo and the dark one made from it: each answer is the whole brand, so the last
  // to land must be the last saved
  const logoCleanup = useLogoCleanup({
    onUse: async (picked) => {
      for (const { slot, file } of picked) {
        try {
          await uploadImage.mutateAsync({ path: { slot }, body: { file } })
        } catch {
          return // said by the mutation's own onError
        }
      }
    },
    hasImage: (slot) => imageOf(brand, slot) !== null,
  })
  const busySlot =
    (uploadImage.isPending && uploadImage.variables?.path.slot) ||
    (deleteImage.isPending && deleteImage.variables?.path.slot) ||
    (restoreImage.isPending && restoreImage.variables?.path.slot) ||
    logoCleanup.busySlot
  // A mark is square, a wordmark wide, the cover a cropped photo; an SVG is
  // drawn as a PNG before it is uploaded, and a photo is never a vector
  const imageSlot = ({ slot, label, hint }: { slot: ImageSlot; label: TranslationKey; hint?: TranslationKey }) => (
    <ImageField
      key={slot}
      label={t(label)}
      hint={hint && t(hint)}
      src={imageOf(brand, slot)?.url ?? null}
      shape={isPhoto(slot) ? 'photo' : isMark(slot) ? 'square' : 'wide'}
      contain={!isPhoto(slot)}
      accept={isPhoto(slot) ? undefined : 'image/png,image/jpeg,image/webp,image/svg+xml'}
      busy={busySlot === slot}
      onFile={(file) => logoCleanup.pick(slot, file)}
      onRemove={() => deleteImage.mutate({ path: { slot } })}
      removeLabel={t('removeLogo')}
      removeQuestion={t('removeBrandImageQuestion', { what: t(label) })}
      extra={
        brand.previousImages?.includes(slot) ? (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={Boolean(busySlot)}
            onClick={() => restoreImage.mutate({ path: { slot } })}
          >
            <Undo2 />
            {t('bringBackPrevious')}
          </Button>
        ) : undefined
      }
    />
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isBlank(name)) {
      setError(t('nameRequired'))
      return
    }
    setError(null)
    update.mutate({
      body: {
        name: fromLocalizedValue(name),
        primaryColor: color.trim() || null,
        customerUrl: customerUrl.trim() || null,
        features,
        tillItems,
        hideSoldOutItems,
        theme: fromThemeForm(theme),
        locale: { ...brand.locale, arabicStyle, contentLanguages },
      },
    })
  }

  // The real app in the phone, painted with the draft while it differs from
  // what is saved: what you are changing, on what customers actually use
  const preview = usePreviewState()
  const customerOrigin = useCustomerOrigin()
  const draft = useMemo<PreviewDraft>(
    () => ({
      name: { en: name.en, ar: name.ar },
      primaryColor: color.trim() || null,
      theme: fromThemeForm(theme),
      brand,
      currency: brand.locale.currency,
    }),
    [name, color, theme, brand]
  )
  const savedDraft = useMemo(
    () => ({
      name: toLocalizedValue(brand.name),
      primaryColor: brand.primaryColor ?? null,
      theme: fromThemeForm(toThemeForm(brand.theme)),
    }),
    [brand]
  )
  const dirty =
    JSON.stringify({
      name: draft.name,
      primaryColor: draft.primaryColor,
      theme: draft.theme,
    }) !== JSON.stringify(savedDraft)
  return {
    t,
    queryClient,
    arabicStyle,
    setArabicStyle,
    contentLanguages,
    setContentLanguages,
    name,
    setName,
    color,
    setColor,
    theme,
    setTheme,
    customerUrl,
    setCustomerUrl,
    features,
    setFeatures,
    cloudKitchen,
    tillItems,
    setTillItems,
    hideSoldOutItems,
    setHideSoldOutItems,
    error,
    setError,
    put,
    saved,
    update,
    uploadImage,
    deleteImage,
    restoreLook,
    resetLook,
    logoCleanup,
    busySlot,
    imageSlot,
    handleSubmit,
    preview,
    customerOrigin,
    draft,
    savedDraft,
    dirty,
  }
}
