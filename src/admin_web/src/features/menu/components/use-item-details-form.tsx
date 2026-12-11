import { useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type CatalogItemDto, type UpdateCatalogItemRequest } from '@ninja/api/catalog'
import { allOf } from '@ninja/web-core/query-keys'
import { useCurrencyLabel } from '@/lib/currency'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import {
  fromLocalizedValue,
  isBlank,
  toLocalizedValue,
  type Lang,
  useDefaultLang,
  useOnlyLang,
} from '@/components/localized-input'
import {
  halfFilled,
  hasText,
  useCustomizationsAssist,
  LOCALIZE_MENU_ITEM,
  useLocalizeAssist,
} from '@/features/assistant/public'
import {
  createCustomizationMutation,
  createItemMutation,
  deleteItemPictureMutation,
  updateItemMutation,
  uploadItemPictureMutation,
} from '../api/mutations'
import { getItemCustomizationsQueryKey, getPriceChangesQueryKey, listItemsQueryKey } from '../api/queries'
import { itemPictureUrl } from '../pictures'
import { bodyFromDraft, fromProposal, type DraftGroup } from './customization-draft'
import {
  A_SUNDAY,
  type FormState,
  type ItemDetailsFormProps,
  type Suggested,
  nothingSuggested,
  withLocalized,
} from './item-details-form'

/** The item form's state: its fields as typed, the photo and its uploads, the category, prices per branch and saving it */
export function useItemDetailsForm({ item, categories, defaultCategoryId, onSaved }: ItemDetailsFormProps) {
  const t = useT()
  const currency = useCurrencyLabel()
  const locale = useLocale()
  const weekdayName = (day: number) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(A_SUNDAY + day * 86_400_000))
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const isEditing = !!item
  const [studioOpen, setStudioOpen] = useState(false)

  const base = item?.base ?? item
  const [form, setForm] = useState<FormState>({
    name: toLocalizedValue(item?.name),
    description: toLocalizedValue(item?.description),
    price: base?.price != null ? String(Number(base.price)) : '',
    catalogTypeId: Number(item?.catalogTypeId ?? defaultCategoryId ?? categories[0]?.id ?? 0),
    isPopular: item?.isPopular ?? false,
    isOnOffer: base?.isOnOffer ?? false,
    offerPrice: base?.offerPrice != null ? String(Number(base.offerPrice)) : '',
    offerWeekdays: Number(base?.offerWeekdays ?? 0),
    offerFrom: base?.offerFrom ?? '',
    offerTo: base?.offerTo ?? '',
    preparationTimeMinutes: item?.preparationTimeMinutes != null ? String(Number(item.preparationTimeMinutes)) : '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  // A picked file waits for Save; `remove` deletes the stored photo on Save
  const [picture, setPicture] = useState<
    { kind: 'keep' } | { kind: 'file'; file: File; url: string } | { kind: 'remove' }
  >({ kind: 'keep' })

  // One button asks the assistant for everything the item is missing: the
  // other language of the name, a description (translated when half there,
  // written when absent), a category on a new item nobody has picked one
  // for — and, still on a new item, the option groups it is ordered with,
  // which wait below the form and are saved with it. The form flips to the
  // language it filled so what came back is in view.
  const assist = useLocalizeAssist()
  const customizations = useCustomizationsAssist()
  const only = useOnlyLang()
  const [lang, setLang] = useState<Lang>(useDefaultLang())
  const [suggested, setSuggested] = useState<Suggested>(nothingSuggested)
  const [categoryTouched, setCategoryTouched] = useState(false)
  const [proposals, setProposals] = useState<DraftGroup[]>([])
  const wantCategory = !isEditing && defaultCategoryId == null && !categoryTouched
  const nameTyped = hasText(form.name.en) || hasText(form.name.ar)
  // A business in one language has no name to translate, only its description to write
  const wantsLocalize = only
    ? !hasText(form.description[only]) || wantCategory
    : !!halfFilled(form.name) || !(hasText(form.description.en) && hasText(form.description.ar)) || wantCategory
  const fillBlocker: 'assistNeedsName' | 'assistNothingMissing' | null = !nameTyped
    ? 'assistNeedsName'
    : isEditing && !wantsLocalize
      ? 'assistNothingMissing'
      : null
  const filling = assist.isPending || customizations.isPending

  const fillWithAssistant = async () => {
    let next = form
    try {
      if (wantsLocalize) {
        const result = await assist.localize({
          kind: LOCALIZE_MENU_ITEM,
          name: form.name,
          description: form.description,
          catalogTypeId: form.catalogTypeId || null,
          suggestCategory: wantCategory,
          suggestDescription: true,
        })
        const filled = new Set(result.filled)
        next = withLocalized(form, result, wantCategory)
        setForm((prev) => withLocalized(prev, result, wantCategory))
        setSuggested({
          name: { en: filled.has('name.en'), ar: filled.has('name.ar') },
          description: {
            en: filled.has('description.en'),
            ar: filled.has('description.ar'),
          },
          category: filled.has('catalogTypeId') && wantCategory,
        })
        // Show the language that was just filled in; a description written
        // in both stays on the one the user is typing in
        const source = halfFilled(form.name)
        if (source && !only) setLang(source === 'en' ? 'ar' : 'en')
        for (const warning of result.warnings) toast.warning(warning)
      }
      if (!isEditing) {
        const result = await customizations.suggest({
          name: next.name,
          description: next.description,
          catalogTypeId: next.catalogTypeId || null,
          price: parseFloat(next.price) || 0,
        })
        setProposals(result.groups.map(fromProposal))
        if (result.groups.length === 0) toast.info(t('assistNothingToSuggest'))
        for (const warning of result.warnings) toast.warning(warning)
      }
    } catch {
      // toasted by the hooks
    }
  }

  const uploadPicture = useMutation(uploadItemPictureMutation())
  const deletePicture = useMutation(deleteItemPictureMutation())
  const createItem = useMutation(createItemMutation())
  const updateItem = useMutation(updateItemMutation())
  const createGroup = useMutation(createCustomizationMutation())
  const isSaving =
    createItem.isPending ||
    updateItem.isPending ||
    createGroup.isPending ||
    uploadPicture.isPending ||
    deletePicture.isPending

  const storedUrl = item?.pictureUri ? itemPictureUrl(item.id, item.pictureUri, 320) : null
  const preview = picture.kind === 'file' ? picture.url : picture.kind === 'remove' ? null : storedUrl

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    const price = parseFloat(form.price)
    const offer = parseFloat(form.offerPrice)
    if (isBlank(form.name)) next.name = t('nameIsRequired')
    if (!(price >= 0)) next.price = t('priceMustBePositive')
    if (form.isOnOffer) {
      if (!(offer > 0)) next.offerPrice = t('offerPriceRequired')
      else if (offer >= price) next.offerPrice = t('offerPriceMustBeLess')
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const body: UpdateCatalogItemRequest = {
      name: fromLocalizedValue(form.name),
      description: fromLocalizedValue(form.description),
      price: parseFloat(form.price),
      catalogTypeId: form.catalogTypeId,
      isAvailable: base?.isAvailable ?? true,
      isPopular: form.isPopular,
      isOnOffer: form.isOnOffer,
      offerPrice: form.isOnOffer ? parseFloat(form.offerPrice) : null,
      offerWeekdays: form.offerWeekdays || null,
      offerFrom: form.offerFrom && form.offerTo ? form.offerFrom : null,
      offerTo: form.offerFrom && form.offerTo ? form.offerTo : null,
      preparationTimeMinutes: form.preparationTimeMinutes ? parseInt(form.preparationTimeMinutes) : null,
    }

    let itemId = Number(item?.id ?? 0)
    try {
      if (isEditing) {
        await updateItem.mutateAsync({
          path: { id: itemId },
          body,
        })
      } else {
        const created = await createItem.mutateAsync({
          body: { ...body, name: fromLocalizedValue(form.name) },
        })
        itemId = Number((created as CatalogItemDto | undefined)?.id ?? 0)
      }
    } catch {
      toast.error(t('failedToSaveItem'))
      return
    }

    // The item is saved at this point — a problem with its option groups or
    // its photo must not read as a failed save.
    const invalidate = () => {
      // A saved price shows in the item's price changes at once
      queryClient.invalidateQueries({ queryKey: allOf(getPriceChangesQueryKey) })
      return queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
    }
    if (proposals.length > 0) {
      try {
        if (!itemId) throw new Error('no item id')
        for (const [index, draft] of proposals.entries()) {
          await createGroup.mutateAsync({
            path: { id: itemId },
            body: bodyFromDraft(itemId, draft, index),
          })
        }
        queryClient.invalidateQueries({
          queryKey: allOf(getItemCustomizationsQueryKey),
        })
      } catch {
        invalidate()
        toast.error(t('itemSavedCustomizationsFailed'))
        onSaved(itemId)
        return
      }
    }
    if (picture.kind !== 'keep') {
      if (!itemId) {
        invalidate()
        toast.error(t('itemSavedPhotoUploadFailed'))
        onSaved(itemId)
        return
      }
      try {
        if (picture.kind === 'file') {
          await uploadPicture.mutateAsync({
            path: { id: itemId },
            body: { file: picture.file },
          })
        } else {
          await deletePicture.mutateAsync({
            path: { id: itemId },
          })
        }
      } catch (error) {
        const detail = isAxiosError(error) && (error.response?.data as { detail?: string } | undefined)?.detail
        invalidate()
        toast.error(detail ? t('itemSavedPhotoRejected', { detail }) : t('itemSavedPhotoUploadFailed'))
        onSaved(itemId)
        return
      }
    }

    invalidate()
    toast.success(t('itemSaved'))
    setPicture({ kind: 'keep' })
    onSaved(itemId)
  }

  const nameForStudio = !!(form.name.en?.trim() || form.name.ar?.trim())
  return {
    t,
    currency,
    locale,
    weekdayName,
    localized,
    queryClient,
    isEditing,
    studioOpen,
    setStudioOpen,
    base,
    form,
    setForm,
    errors,
    setErrors,
    picture,
    setPicture,
    assist,
    customizations,
    only,
    lang,
    setLang,
    suggested,
    setSuggested,
    categoryTouched,
    setCategoryTouched,
    proposals,
    setProposals,
    wantCategory,
    nameTyped,
    wantsLocalize,
    fillBlocker,
    filling,
    fillWithAssistant,
    uploadPicture,
    deletePicture,
    createItem,
    updateItem,
    createGroup,
    isSaving,
    storedUrl,
    preview,
    set,
    validate,
    handleSubmit,
    nameForStudio,
  }
}
