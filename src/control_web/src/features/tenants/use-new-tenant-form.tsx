import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { type CreateTenantRequest, type LeadDto } from '@ninja/api/control'
import type { BusinessType } from '@ninja/api/control'
import { IMAGE_SLOTS } from '@/lib/brand-slots'
import { useT } from '@/lib/i18n'
import type { Language } from '@/lib/language'
import { isArabic, leadOrigin } from '@/lib/lead'
import { countryOf, type Country } from '@/lib/locale'
import { problemDetail } from '@/lib/problem'
import {
  SEED_DEFAULT,
  isHexColor,
  isValidSlug,
  moduleName,
  type ModuleName,
  slugFrom,
  type TenantKindName,
  type TenantPlanName,
  type TenantSeedName,
} from '@/lib/tenant'
import { toast } from '@/lib/toast'
import { type Dock } from '@/components/brand/dock-field'
import { SLOT_LABELS } from '@/components/brand/image-slots'
import { useLogoCleanup } from '@/components/brand/logo-cleanup'
import { fromLocalizedValue, isBlank, type LocalizedValue } from '@/components/localized-input'
import {
  createTenantMutation,
  putTenantSeedMenuMutation,
  updateLeadMutation,
  uploadTenantSeedImageMutation,
} from './api/mutations'
import {
  getPlansOptions,
  getPlatformCapacityOptions,
  getPlatformOptions,
  listTenantsQueryKey,
  listLeadsQueryKey,
} from './api/queries'
import { includedCount, toImportRequest, type DropCategory } from './menu-review'
import { SlotFiles } from './new-tenant'
import { SUGGESTED_MODULES, type ArabicStyle, type DefaultTheme } from './new-tenant-business'
import { type ContentLanguagesValue } from './new-tenant-locale'
import { FIRST_COUNTRY, useObjectUrls } from './new-tenant-model'

/** The new tenant form's state: the business, its owner, plan and address as typed, the checks on them, and creating it */
export function useNewTenantForm({ lead }: { lead: LeadDto | null }) {
  const t = useT()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const platform = useQuery(getPlatformOptions())
  const capacity = useQuery(getPlatformCapacityOptions({ query: { refresh: false } }))

  // Identity
  const [name, setName] = useState<LocalizedValue>(() =>
    lead
      ? isArabic(lead.business)
        ? { en: '', ar: lead.business }
        : { en: lead.business, ar: '' }
      : { en: '', ar: '' }
  )
  const [ownerEmail, setOwnerEmail] = useState('')
  const [kind, setKind] = useState<TenantKindName>('Demo')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [seed, setSeed] = useState<TenantSeedName>(SEED_DEFAULT.Demo)
  const [seedTouched, setSeedTouched] = useState(false)
  const [customerDomain, setCustomerDomain] = useState('')
  const [demoDays, setDemoDays] = useState('')
  const [contactName, setContactName] = useState(lead?.name ?? '')
  const [phone, setPhone] = useState(lead?.phone ?? '')
  const [address, setAddress] = useState('')
  const [plan, setPlan] = useState<TenantPlanName>('Free')
  const [addons, setAddons] = useState<ModuleName[]>(SUGGESTED_MODULES[lead?.businessType ?? 'CoffeeShop'])
  const [addonsTouched, setAddonsTouched] = useState(false)
  const [business, setBusiness] = useState<BusinessType>(lead?.businessType ?? 'CoffeeShop')
  const [arabicStyle, setArabicStyle] = useState<ArabicStyle>(FIRST_COUNTRY.code === 'EG' ? 'egyptian' : 'standard')
  const [arabicTouched, setArabicTouched] = useState(false)
  const [defaultTheme, setDefaultTheme] = useState<DefaultTheme>('device')
  const plans = useQuery(getPlansOptions())
  const planRow = plans.data?.plans.find((p) => p.plan === plan)
  const included = new Set((planRow?.included ?? []).map(moduleName))
  const [notes, setNotes] = useState(() => {
    const origin = lead ? leadOrigin(lead) : null
    return origin ? `Asked on the site. Came from: ${origin}` : lead ? 'Asked on the site.' : ''
  })

  // Locale
  const [countryCode, setCountryCode] = useState(FIRST_COUNTRY.code)
  const [currency, setCurrency] = useState(FIRST_COUNTRY.currency)
  const [currencyTouched, setCurrencyTouched] = useState(false)
  const [timeZone, setTimeZone] = useState(FIRST_COUNTRY.timeZones[0])
  const [timeZoneTouched, setTimeZoneTouched] = useState(false)
  const [defaultLanguage, setDefaultLanguage] = useState<Language>(FIRST_COUNTRY.language)
  const [contentLanguages, setContentLanguages] = useState<ContentLanguagesValue>('both')
  const [languageTouched, setLanguageTouched] = useState(false)

  // Brand
  const [color, setColor] = useState('')
  const [dock, setDock] = useState<Dock>('brand')
  const [social, setSocial] = useState(false)
  // Off unless asked for: every search is billed to Ninja
  const [maps, setMaps] = useState(false)
  const [files, setFiles] = useState<SlotFiles>({})
  const objectUrls = useObjectUrls(files)
  const logoCleanup = useLogoCleanup({
    onUse: (images) => setFiles((prev) => ({ ...prev, ...Object.fromEntries(images.map((i) => [i.slot, i.file])) })),
    hasImage: (slot) => Boolean(files[slot]),
  })

  // Capacity
  const [force, setForce] = useState(false)

  const effectiveSlug = slugTouched ? slug : slugFrom(name.en)
  const defaultDemoDays = Number(platform.data?.demoDays ?? 14)
  const dialCode = countryOf(countryCode)?.dialCode
  const noRoom = capacity.data != null && Number(capacity.data.roomFor) === 0

  const uploadImage = useMutation(uploadTenantSeedImageMutation())
  const putMenu = useMutation(putTenantSeedMenuMutation())
  const closeLead = useMutation(updateLeadMutation())
  // The menu read beside the form, ticked and priced; it goes with the business once it is created
  const [menu, setMenu] = useState<DropCategory[] | null>(null)

  const create = useMutation({
    ...createTenantMutation(),
    onSuccess: async (tenant) => {
      queryClient.invalidateQueries({ queryKey: listTenantsQueryKey() })
      const picked = IMAGE_SLOTS.flatMap((slot) => {
        const file = files[slot]
        return file ? [{ slot, file }] : []
      })
      const results = await Promise.allSettled(
        picked.map(({ slot, file }) =>
          uploadImage.mutateAsync({
            path: { slug: tenant.slug, slot },
            body: { file },
          })
        )
      )
      results.forEach((result, i) => {
        if (result.status === 'rejected') toast.error(t('imageUploadFailed', { slot: t(SLOT_LABELS[picked[i].slot]) }))
      })
      if (includedCount(menu) > 0) {
        try {
          await putMenu.mutateAsync({ path: { slug: tenant.slug }, body: toImportRequest(menu!) })
        } catch (e) {
          toast.error(problemDetail(e) || t('menuDropSaveFailed'))
        }
      }
      // The request has its demo: it says which, and stops waiting
      if (lead) {
        try {
          await closeLead.mutateAsync({
            path: { id: Number(lead.id) },
            body: { status: 'DemoCreated', note: lead.note, tenantSlug: tenant.slug },
          })
          queryClient.invalidateQueries({ queryKey: listLeadsQueryKey() })
        } catch (e) {
          toast.error(problemDetail(e) || t('somethingWentWrong'))
        }
      }
      toast.success(t('tenantCreated'))
      navigate({ to: '/t/$slug', params: { slug: tenant.slug } })
    },
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })

  const canSubmit =
    !isBlank(name) &&
    ownerEmail.includes('@') &&
    isValidSlug(effectiveSlug) &&
    (color === '' || isHexColor(color)) &&
    !(noRoom && !force) &&
    !create.isPending

  const pickKind = (next: TenantKindName) => {
    setKind(next)
    if (!seedTouched) setSeed(SEED_DEFAULT[next])
  }

  // The kind of place ticks the add-ons it usually needs, until someone picks their own
  const pickBusiness = (next: BusinessType) => {
    setBusiness(next)
    if (!addonsTouched) setAddons(SUGGESTED_MODULES[next])
  }

  const pickCountry = (country: Country) => {
    setCountryCode(country.code)
    // An Egyptian business speaks Egyptian; anywhere else, Standard — until chosen
    if (!arabicTouched) setArabicStyle(country.code === 'EG' ? 'egyptian' : 'standard')
    if (!currencyTouched) setCurrency(country.currency)
    if (!timeZoneTouched) setTimeZone(country.timeZones[0])
    if (!languageTouched && contentLanguages === 'both') setDefaultLanguage(country.language)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    const localized = fromLocalizedValue(name)
    const body: CreateTenantRequest = {
      nameEn: localized.en,
      nameAr: localized.ar,
      ownerEmail: ownerEmail.trim(),
      kind,
      seed,
      country: countryCode,
      currency,
      timeZone,
      defaultLanguage,
      contentLanguages,
      slug: effectiveSlug,
      primaryColor: color ? color.toLowerCase() : null,
      slab: dock === 'neutral' ? 'neutral' : null,
      socialSignIn: social,
      googleMaps: maps,
      customerDomain: kind === 'Customer' ? customerDomain.trim() || null : null,
      demoDays: kind === 'Demo' && demoDays.trim() !== '' ? Number(demoDays) : null,
      contactName: contactName.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      plan,
      addons: addons.filter((m) => !included.has(m)),
      businessType: business,
      arabicStyle,
      defaultTheme: defaultTheme === 'device' ? null : defaultTheme,
      notes: notes.trim() || null,
      provision: true,
      force,
    }
    create.mutate({ body })
  }
  return {
    t,
    navigate,
    queryClient,
    platform,
    capacity,
    name,
    setName,
    ownerEmail,
    setOwnerEmail,
    kind,
    setKind,
    slug,
    setSlug,
    slugTouched,
    setSlugTouched,
    seed,
    setSeed,
    seedTouched,
    setSeedTouched,
    customerDomain,
    setCustomerDomain,
    demoDays,
    setDemoDays,
    contactName,
    setContactName,
    phone,
    setPhone,
    address,
    setAddress,
    plan,
    setPlan,
    addons,
    setAddons,
    addonsTouched,
    setAddonsTouched,
    business,
    setBusiness,
    arabicStyle,
    setArabicStyle,
    arabicTouched,
    setArabicTouched,
    defaultTheme,
    setDefaultTheme,
    plans,
    planRow,
    included,
    notes,
    setNotes,
    countryCode,
    setCountryCode,
    currency,
    setCurrency,
    currencyTouched,
    setCurrencyTouched,
    timeZone,
    setTimeZone,
    timeZoneTouched,
    setTimeZoneTouched,
    defaultLanguage,
    setDefaultLanguage,
    contentLanguages,
    setContentLanguages,
    languageTouched,
    setLanguageTouched,
    color,
    setColor,
    dock,
    setDock,
    social,
    setSocial,
    maps,
    setMaps,
    files,
    setFiles,
    objectUrls,
    logoCleanup,
    force,
    setForce,
    effectiveSlug,
    defaultDemoDays,
    dialCode,
    noRoom,
    uploadImage,
    putMenu,
    closeLead,
    menu,
    setMenu,
    create,
    canSubmit,
    pickKind,
    pickBusiness,
    pickCountry,
    submit,
  }
}
