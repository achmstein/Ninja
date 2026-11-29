import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { TriangleAlert } from 'lucide-react'
import { type LeadDto } from '@ninja/api/control'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { Button } from '@ninja/ui/button'
import { Label } from '@ninja/ui/label'
import { type ImageSlot } from '@/lib/brand-slots'
import { megabytes } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Checkbox } from '@/components/ui/checkbox'
import { Spinner } from '@/components/ui/spinner'
import { PageHeader } from '@/components/page-header'
import { getLeadPhoto } from './api/mutations'
import { getLeadOptions } from './api/queries'
import { MenuDrop } from './menu-drop'
import {
  BusinessTypeCard,
  BusinessCard,
  SubscriptionCard,
  LocaleCard,
  BrandCard,
  ConnectionsCard,
} from './new-tenant-sections'
import { useNewTenantForm } from './use-new-tenant-form'

export type SlotFiles = Partial<Record<ImageSlot, File>>

const route = getRouteApi('/_authenticated/new')

/**
 * One form, one call. The slug follows the English name until it is edited (a business named in Arabic only types its own)
 * by hand; the seed follows the kind and the money, clock and first
 * language follow the country, each until touched. The images picked here
 * are uploaded right after the 201: provisioning is queued, so they land
 * before the stack step reads them. Beside the form, the business's menu
 * is read from a PDF or photos and reviewed; what is ticked goes in after the
 * brand, once the stack is up (the menu step).
 */
export function NewTenantPage() {
  const t = useT()
  const { lead: leadId } = route.useSearch()
  const lead = useQuery({ ...getLeadOptions({ path: { id: leadId ?? 0 } }), enabled: leadId != null, retry: false })
  if (leadId != null && lead.isLoading)
    return (
      <div className='grid min-h-64 place-items-center'>
        <Spinner />
      </div>
    )
  return (
    <>
      {leadId != null && lead.isError && (
        <Alert variant='destructive' className='mb-4'>
          <TriangleAlert />
          <AlertTitle>{t('leadNotFound')}</AlertTitle>
        </Alert>
      )}
      {/* The form starts from the request, so it is made once the request is here */}
      <NewTenantForm key={lead.data?.id ?? 'blank'} lead={lead.data ?? null} />
    </>
  )
}

/** The menu photos a request came with, fetched as files the menu reader takes. */
async function leadPhotoFiles(lead: LeadDto): Promise<File[]> {
  return Promise.all(
    lead.photos.map(async (photoId, i) => {
      const { data } = await getLeadPhoto({
        path: { id: Number(lead.id), photoId: Number(photoId) },
        responseType: 'blob',
        throwOnError: true,
      })
      const blob = data as Blob
      return new File([blob], `menu-${i + 1}.${blob.type.split('/')[1] ?? 'jpg'}`, { type: blob.type })
    })
  )
}

function NewTenantForm(props: { lead: LeadDto | null }) {
  const { lead } = props
  const f = useNewTenantForm(props)
  return (
    <div className='flex flex-col gap-6'>
      <PageHeader back={{ to: '/' }} title={f.t('newTenant')} />

      {lead && (
        <Alert>
          <AlertTitle>{f.t('leadFor', { name: lead.name })}</AlertTitle>
          <AlertDescription>{f.t('leadForNote')}</AlertDescription>
        </Alert>
      )}

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]'>
        <form onSubmit={f.submit} className='flex min-w-0 flex-col gap-6'>
          <BusinessTypeCard f={f} />

          <BusinessCard f={f} />

          <SubscriptionCard f={f} />

          <LocaleCard f={f} />

          <BrandCard f={f} />

          <ConnectionsCard f={f} />

          {f.noRoom && (
            <Alert variant='destructive'>
              <TriangleAlert />
              <AlertTitle>{f.t('noRoom')}</AlertTitle>
              <AlertDescription>
                <div className='flex flex-wrap gap-x-4 gap-y-1'>
                  <span>
                    {f.t('memory')} {megabytes(Number(f.capacity.data?.memAvailableMb))}
                  </span>
                  <span>
                    {f.t('stackFootprint')} {megabytes(Number(f.capacity.data?.stackFootprintMb))}
                  </span>
                </div>
                <Label htmlFor='force' className='text-foreground pt-1'>
                  <Checkbox id='force' checked={f.force} onCheckedChange={(v) => f.setForce(v === true)} />
                  {f.t('forceCreate')}
                </Label>
              </AlertDescription>
            </Alert>
          )}

          <div className='flex justify-end gap-2'>
            <Button asChild variant='outline' type='button'>
              <Link to='/'>{f.t('cancel')}</Link>
            </Button>
            <Button type='submit' disabled={!f.canSubmit}>
              {f.create.isPending && <Spinner />}
              {f.t('create')}
            </Button>
          </div>
        </form>

        <aside className='flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start'>
          <div>
            <h2 className='font-semibold'>{f.t('menuDropSection')}</h2>
            <p className='text-muted-foreground text-sm'>{f.t('menuDropSectionHint')}</p>
          </div>
          <MenuDrop
            sent={
              lead && lead.photos.length > 0
                ? { count: lead.photos.length, load: () => leadPhotoFiles(lead) }
                : undefined
            }
            languages={f.contentLanguages}
            menu={f.menu}
            onMenu={(next) => {
              f.setMenu(next)
              // The sample menu would sit beside the business's own: a menu read here takes its place
              if (next && f.seed === 'Sample') {
                f.setSeed('None')
                f.setSeedTouched(true)
                toast.info(f.t('menuDropSampleOff'))
              }
            }}
          />
        </aside>
      </div>
    </div>
  )
}
