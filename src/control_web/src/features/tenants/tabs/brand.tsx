import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Info } from 'lucide-react'
import type { BrandDto, TenantDetail } from '@ninja/api/control'
import { Alert, AlertDescription } from '@ninja/ui/alert'
import { Badge } from '@ninja/ui/badge'
import { Button } from '@ninja/ui/button'
import { Card, CardContent } from '@ninja/ui/card'
import { ContrastNotice } from '@ninja/ui/contrast-notice'
import { type BrandThemeInput } from '@ninja/web-core/brand-theme'
import { imageOf, imagesFromUrls, VARIANT_SLOTS, type ImageSlot } from '@/lib/brand-slots'
import { useT } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { tenantStatus } from '@/lib/tenant'
import { toast } from '@/lib/toast'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ColorField } from '@/components/brand/color-field'
import { DockField } from '@/components/brand/dock-field'
import { ImageSlotGrid, SLOT_LABELS } from '@/components/brand/image-slots'
import { LivePreview } from '@/components/brand/live-preview'
import { useLogoCleanup } from '@/components/brand/logo-cleanup'
import { PhonePreview, PreviewToggles, usePreviewState, type PreviewDraft } from '@/components/brand/phone-preview'
import { LocalizedInput } from '@/components/localized-input'
import { deleteTenantBrandImageMutation, uploadTenantBrandImageMutation } from '../api/mutations'
import { getTenantBrandOptions, getTenantBrandQueryKey } from '../api/queries'
import { DefaultThemeField } from '../new-tenant-business'
import { RecordBrandForm } from '../record-brand-form'
import { imagesOf } from './brand-model'
import { BrandDarkFields, BrandStyleFields } from './brand-sections'
import { useBrandForm } from './use-tenant-brand-form'

const withScheme = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`)

/**
 * The business's brand as its running stack holds it: name, colours, theme,
 * features and images, next to the real customer app in a phone. Off a
 * running stack there is nothing to edit, so a mock shows what is on record.
 */
export function BrandTab({ tenant }: { tenant: TenantDetail }) {
  const t = useT()
  const preview = usePreviewState()
  // What the form holds while it differs from the saved brand; null once they match
  const [draft, setDraft] = useState<PreviewDraft | null>(null)
  // The form starts over from each version saved, except one a style picked on its own saved: that leaves
  // the rest of the form's edits where they are
  const quietVersions = useRef(new Set<string>())
  const [formKey, setFormKey] = useState<string | null>(null)
  const running = tenantStatus(tenant.status) === 'Running'

  const brand = useQuery({
    ...getTenantBrandOptions({ path: { slug: tenant.slug } }),
    enabled: running,
    retry: false,
  })

  if (!running || brand.isError) {
    return (
      <div className='flex flex-col gap-6 lg:flex-row lg:items-start'>
        <div className='flex flex-1 flex-col gap-4'>
          <Alert>
            <Info />
            <AlertDescription>{(brand.isError && problemDetail(brand.error)) || t('brandNotRunning')}</AlertDescription>
          </Alert>
          {/* The parts the record keeps, so they can change while the stack is down; it takes them when it runs */}
          <RecordBrandForm
            key={`${tenant.nameEn}-${tenant.nameAr}-${tenant.primaryColor}-${tenant.slab}-${tenant.defaultTheme}`}
            tenant={tenant}
          />
        </div>
        <div className='flex flex-col items-center gap-3'>
          <PreviewToggles
            language={preview.language}
            scheme={preview.scheme}
            onLanguage={preview.setLanguage}
            onScheme={preview.setScheme}
          />
          <PhonePreview
            draft={{
              name: { en: tenant.nameEn ?? '', ar: tenant.nameAr ?? '' },
              primaryColor: tenant.primaryColor,
              theme: null,
              images: imagesFromUrls({}),
              currency: tenant.locale.currency,
            }}
            language={preview.language}
            scheme={preview.scheme}
          />
        </div>
      </div>
    )
  }

  if (!brand.data) {
    return (
      <div className='grid gap-6 xl:grid-cols-[1fr_20rem]'>
        <Skeleton className='h-96 w-full' />
        <Skeleton className='mx-auto h-[36rem] w-72' />
      </div>
    )
  }

  const data = brand.data
  const version = String(data.version)
  if (version !== formKey && !quietVersions.current.has(version)) setFormKey(version)
  // The phone starts over on the versions the form does: a style picked on its own (saved at once) is posted
  // into the app as it stands instead, so the page being looked at (the Book tab) changes in place rather than
  // the app reloading onto its menu
  const frameVersion = formKey ?? version
  const savedQuietly = version !== frameVersion
  return (
    <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]'>
      <div className='flex flex-col gap-6'>
        <BrandForm
          key={formKey ?? version}
          slug={tenant.slug}
          brand={data}
          onDraft={setDraft}
          onQuietSave={(saved) => quietVersions.current.add(saved)}
        />
        <BrandImagesCard slug={tenant.slug} brand={data} />
      </div>
      {/* The real app in the phone, painted with the draft while it differs from what is saved */}
      <div className='flex flex-col items-center gap-3 xl:sticky xl:top-4 xl:self-start'>
        <div className='flex items-center gap-2'>
          <PreviewToggles
            language={preview.language}
            scheme={preview.scheme}
            onLanguage={preview.setLanguage}
            onScheme={preview.setScheme}
          />
          <Badge variant={draft ? 'secondary' : 'outline'}>{t(draft ? 'previewDraft' : 'previewLive')}</Badge>
        </div>
        <LivePreview
          customerUrl={withScheme(data.customerUrl ?? tenant.hosts.customer)}
          version={frameVersion}
          language={preview.language}
          scheme={preview.scheme}
          draft={
            draft
              ? { primaryColor: draft.primaryColor, theme: draft.theme }
              : savedQuietly
                ? { primaryColor: data.primaryColor ?? null, theme: data.theme }
                : null
          }
        />
      </div>
    </div>
  )
}

function BrandForm(props: {
  slug: string
  brand: BrandDto
  onDraft: (draft: PreviewDraft | null) => void
  /** A version saved by a style picked on its own, before it lands */
  onQuietSave: (version: string) => void
}) {
  const { brand } = props
  const f = useBrandForm(props)
  return (
    <Card>
      <CardContent>
        <form onSubmit={f.submit} className='flex flex-col gap-5'>
          <LocalizedInput label={f.t('name')} value={f.name} onChange={f.setName} />
          <ColorField
            id='brand-primary'
            label={f.t('brandColor')}
            value={f.primary}
            onChange={f.setPrimary}
            swatchesFrom={brand.logoUrl}
            eyedropper
            hint={f.t('brandColorHint')}
          />
          <DockField value={f.dock} onChange={f.setDock} color={f.primary} />
          <DefaultThemeField value={f.mode} onChange={f.setMode} />
          <BrandStyleFields f={f} />
          <BrandDarkFields f={f} />
          <ContrastNotice
            t={f.t}
            input={{ primaryColor: f.orNull(f.primary), theme: f.theme } satisfies BrandThemeInput}
          />
          <div className='flex justify-end'>
            <Button type='submit' disabled={!f.canSubmit}>
              {f.save.isPending && <Spinner />}
              {f.t('save')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function BrandImagesCard({ slug, brand }: { slug: string; brand: BrandDto }) {
  const t = useT()
  const queryClient = useQueryClient()
  const images = imagesOf(brand)
  const key = getTenantBrandQueryKey({ path: { slug } })

  const upload = useMutation({
    ...uploadTenantBrandImageMutation(),
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
    onError: (e, vars) =>
      toast.error(problemDetail(e) || t('imageUploadFailed', { slot: t(SLOT_LABELS[vars.path.slot as ImageSlot]) })),
  })
  const remove = useMutation({
    ...deleteTenantBrandImageMutation(),
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })

  // One after the other, a logo and the dark one made from it: each answer is the whole brand, so the last
  // to land must be the last saved
  const logoCleanup = useLogoCleanup({
    onUse: async (picked) => {
      for (const { slot, file } of picked) {
        try {
          await upload.mutateAsync({ path: { slug, slot }, body: { file } })
        } catch {
          return // said by the mutation's own onError
        }
      }
    },
    hasImage: (slot) => imageOf(images, slot) !== null,
  })

  const busySlot = upload.isPending
    ? (upload.variables?.path.slot as ImageSlot)
    : remove.isPending
      ? (remove.variables?.path.slot as ImageSlot)
      : logoCleanup.busySlot

  return (
    <Card>
      <CardContent>
        <ImageSlotGrid
          srcOf={(slot) => imageOf(images, slot)}
          busySlot={busySlot}
          onUpload={logoCleanup.pick}
          onRemove={(slot) => remove.mutate({ path: { slug, slot } })}
          defaultOpen={VARIANT_SLOTS.some((slot) => imageOf(images, slot) !== null)}
        />
        {logoCleanup.dialog}
      </CardContent>
    </Card>
  )
}
