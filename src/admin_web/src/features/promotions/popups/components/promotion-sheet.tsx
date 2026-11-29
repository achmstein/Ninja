import { useState } from 'react'
import { type AxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type PromotionDto, type PromotionRequest } from '@ninja/api/catalog'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { useAllowedBranches } from '@ninja/web-core/branches'
import { formatDay } from '@/lib/business-day'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { useModules } from '@/lib/modules'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { EntitySheet, SheetActions } from '@/components/entity-sheet'
import { Field, FieldGrid, SwitchRow } from '@/components/field'
import { LocalizedInput } from '@/components/localized-input'
import { ToggleChip } from '@/components/toggle-chip'
import { useAiAvailable } from '@/features/assistant/assist/use-ai-available'
import { promotionPictureUrl } from '@/features/menu/pictures'
import { createPromotionMutation, updatePromotionMutation, uploadPromotionPictureMutation } from '../../api/mutations'
import { listCategoriesOptions, listItemsOptions, listPromotionsQueryKey } from '../../api/queries'
import { PictureStage } from './promotion-sheet-parts'

type Link = 'None' | 'Item' | 'Category' | 'Book'

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const

const A_SUNDAY = Date.UTC(2023, 0, 1)

// The window is picked by day: it starts at the first day's midnight and ends when the day after the last one begins
const dayStart = (day: string) => new Date(`${day}T00:00:00`)

const lastDayOf = (endsAt: string) => {
  const end = new Date(endsAt)
  end.setDate(end.getDate() - 1)
  return formatDay(end)
}

/** What the designer says while the model works, a step every few seconds */
export const STEPS = ['promoStepReading', 'promoStepLight', 'promoStepLayout', 'promoStepWords'] as const

export function PromotionSheet({
  open,
  onOpenChange,
  promotion,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  promotion: PromotionDto | null
}) {
  const t = useT()
  return (
    <EntitySheet open={open} onOpenChange={onOpenChange} title={promotion ? t('editPromotion') : t('newPromotion')}>
      {/* Keyed so its state starts afresh for each promotion; closing unmounts it */}
      <PromotionForm key={String(promotion?.id ?? 'new')} promotion={promotion} onOpenChange={onOpenChange} />
    </EntitySheet>
  )
}

function PromotionForm({
  promotion,
  onOpenChange,
}: {
  promotion: PromotionDto | null
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  const modules = useModules()
  const locale = useLocale()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const aiAvailable = useAiAvailable()
  const { branches } = useAllowedBranches()

  const [form, setForm] = useState({
    headline: {
      en: promotion?.headline.en ?? '',
      ar: promotion?.headline.ar ?? '',
    },
    link: (promotion?.link as Link | undefined) ?? 'None',
    linkId: promotion?.linkId != null ? String(promotion.linkId) : '',
    branchIds: (promotion?.branchIds ?? []).map(Number),
    from: promotion?.startsAt ? formatDay(new Date(promotion.startsAt)) : '',
    until: promotion?.endsAt ? lastDayOf(promotion.endsAt) : '',
    weekdays: Number(promotion?.weekdays ?? 0),
    showFrom: promotion?.showFrom?.slice(0, 5) ?? '',
    showTo: promotion?.showTo?.slice(0, 5) ?? '',
    isActive: promotion?.isActive ?? true,
  })
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }))

  // The picture: the one saved, or a new one (the owner's own, or a design picked) to upload with the save
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null)
  const shown =
    picture?.url ?? (promotion?.pictureUri ? promotionPictureUrl(promotion.id, promotion.pictureUri, 640) : null)
  const [error, setError] = useState('')

  const items = useQuery({
    ...listItemsOptions(),
    enabled: form.link === 'Item',
  })
  const categories = useQuery({
    ...listCategoriesOptions(),
    enabled: form.link === 'Category',
  })

  const weekdayName = (day: number) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(A_SUNDAY + day * 86_400_000))

  const create = useMutation(createPromotionMutation())
  const update = useMutation(updatePromotionMutation())
  const upload = useMutation(uploadPromotionPictureMutation())
  const saving = create.isPending || update.isPending || upload.isPending

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.headline.en.trim() && !form.headline.ar.trim()) return setError(t('promotionHeadlineRequired'))
    if (!shown) return setError(t('promotionPictureRequired'))
    if ((form.link === 'Item' || form.link === 'Category') && !form.linkId) return setError(t('promotionLinkRequired'))
    setError('')

    const body: PromotionRequest = {
      headline: form.headline,
      link: form.link,
      linkId: form.link === 'Item' || form.link === 'Category' ? Number(form.linkId) : null,
      branchIds: form.branchIds,
      startsAt: form.from ? dayStart(form.from).toISOString() : null,
      endsAt: form.until
        ? (() => {
            const end = dayStart(form.until)
            end.setDate(end.getDate() + 1)
            return end.toISOString()
          })()
        : null,
      weekdays: form.weekdays || null,
      showFrom: form.showFrom && form.showTo ? form.showFrom : null,
      showTo: form.showFrom && form.showTo ? form.showTo : null,
      isActive: form.isActive,
    }
    try {
      const saved = promotion
        ? await update.mutateAsync({
            path: { id: Number(promotion.id) },
            body,
          })
        : await create.mutateAsync({
            body,
          })
      if (picture)
        await upload.mutateAsync({
          path: { id: Number(saved.id) },
          body: { file: picture.file },
        })
      queryClient.invalidateQueries({ queryKey: listPromotionsQueryKey() })
      toast.success(t('promotionSaved'))
      onOpenChange(false)
    } catch (err) {
      const detail = ((err as AxiosError).response?.data as { detail?: string } | undefined)?.detail
      toast.error(detail || t('failedToSavePromotion'))
    }
  }

  return (
    <form id='promotion-form' onSubmit={save} className='space-y-5'>
      <LocalizedInput
        label={t('promotionHeadline')}
        value={form.headline}
        onChange={(headline) => set('headline', headline)}
        placeholder={{
          en: 'Waffle Wednesday · 20% off',
          ar: 'أربعاء الوافل · خصم ٢٠٪',
        }}
        autoFocus={!promotion}
      />

      <PictureStage
        shown={shown}
        headline={form.headline}
        aiAvailable={aiAvailable}
        onPicture={(file) =>
          setPicture((old) => {
            if (old) URL.revokeObjectURL(old.url)
            return { file, url: URL.createObjectURL(file) }
          })
        }
      />

      <Field label={t('promotionButton')} hint={t('promotionButtonHint')}>
        <div className='flex flex-col gap-2 sm:flex-row'>
          <Select
            value={form.link}
            onValueChange={(v) => {
              set('link', v as Link)
              set('linkId', '')
            }}
          >
            <SelectTrigger className='w-full sm:w-44'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='None'>{t('promotionLinkNone')}</SelectItem>
              <SelectItem value='Item'>{t('promotionLinkItem')}</SelectItem>
              <SelectItem value='Category'>{t('promotionLinkCategory')}</SelectItem>
              {((modules.reservations && modules.places) || form.link === 'Book') && (
                <SelectItem value='Book'>{t('promotionLinkBook')}</SelectItem>
              )}
            </SelectContent>
          </Select>
          {(form.link === 'Item' || form.link === 'Category') && (
            <Select value={form.linkId} onValueChange={(v) => set('linkId', v)}>
              <SelectTrigger className='w-full'>
                <SelectValue placeholder={form.link === 'Item' ? t('promotionPickItem') : t('promotionPickCategory')} />
              </SelectTrigger>
              <SelectContent>
                {(form.link === 'Item'
                  ? (items.data ?? []).map((i) => ({ id: i.id, name: i.name }))
                  : (categories.data ?? []).map((c) => ({
                      id: c.id,
                      name: c.name,
                    }))
                ).map((o) => (
                  <SelectItem key={String(o.id)} value={String(o.id)}>
                    {localized(o.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </Field>

      {branches.length > 1 && (
        <Field label={t('promotionBranches')} hint={t('promotionBranchesHint')}>
          <div className='flex flex-wrap gap-1.5'>
            {branches.map((b) => {
              const id = Number(b.id)
              const on = form.branchIds.length === 0 || form.branchIds.includes(id)
              return (
                <ToggleChip
                  key={id}
                  on={on}
                  onToggle={() => {
                    const all = branches.map((x) => Number(x.id))
                    const current = form.branchIds.length === 0 ? all : form.branchIds
                    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
                    set('branchIds', next.length === all.length || next.length === 0 ? [] : next)
                  }}
                >
                  {localized(b.name)}
                </ToggleChip>
              )
            })}
          </div>
        </Field>
      )}

      <FieldGrid>
        <Field label={t('validFrom')}>
          <DatePicker value={form.from} onChange={(v) => set('from', v)} placeholder={t('always')} />
        </Field>
        <Field label={t('validUntil')}>
          <DatePicker value={form.until} onChange={(v) => set('until', v)} placeholder={t('always')} />
        </Field>
      </FieldGrid>

      {/* Any weekday off means it sleeps that day; the hours are optional and may run past midnight */}
      <Field label={t('promotionWhen')}>
        <div className='space-y-2'>
          <div className='flex flex-wrap gap-1'>
            {WEEKDAYS.map((day) => {
              const bit = 1 << day
              const on = form.weekdays === 0 || (form.weekdays & bit) !== 0
              return (
                <ToggleChip
                  key={day}
                  on={on}
                  compact
                  className='w-11'
                  onToggle={() => {
                    const all = 127
                    const next = (form.weekdays === 0 ? all : form.weekdays) ^ bit
                    set('weekdays', next === all || next === 0 ? 0 : next)
                  }}
                >
                  {weekdayName(day)}
                </ToggleChip>
              )
            })}
          </div>
          <div className='flex items-center gap-2'>
            <Input
              type='time'
              className='w-32'
              aria-label={t('offerFrom')}
              value={form.showFrom}
              onChange={(e) => set('showFrom', e.target.value)}
            />
            <span className='text-muted-foreground text-xs'>–</span>
            <Input
              type='time'
              className='w-32'
              aria-label={t('offerTo')}
              value={form.showTo}
              onChange={(e) => set('showTo', e.target.value)}
            />
          </div>
        </div>
      </Field>

      <SwitchRow
        title={t('promotionOn')}
        description={t('promotionOnHint')}
        checked={form.isActive}
        onCheckedChange={(v) => set('isActive', v)}
      />

      {error && <p className='text-destructive text-sm'>{error}</p>}

      <SheetActions>
        <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
          {t('cancel')}
        </Button>
        <Button type='submit' form='promotion-form' disabled={saving}>
          {saving && <Spinner />}
          {t('save')}
        </Button>
      </SheetActions>
    </form>
  )
}
