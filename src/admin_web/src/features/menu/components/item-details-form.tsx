import { X } from 'lucide-react'
import { type CatalogItemDto, type CatalogTypeDto, type LocalizeResponse } from '@ninja/api/catalog'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { AiButton } from '@/components/ai-button'
import { SheetActions } from '@/components/entity-sheet'
import { Field, FieldGrid, SwitchGroup, SwitchRow } from '@/components/field'
import { ImageField } from '@/components/image-field'
import { LocalizedFields, LocalizedInput, type Lang, type LocalizedValue } from '@/components/localized-input'
import { NinjaMark } from '@/components/ninja-mark'
import { ToggleChip } from '@/components/toggle-chip'
import { MoneyInput } from '@/components/unit-input'
import { hasText } from '@/features/assistant/public'
import { DraftCard } from './customization-draft'
import { PhotoStudio } from './photo-studio'
import { PreviousPhotoButton } from './previous-photo-button'
import { useItemDetailsForm } from './use-item-details-form'

/** What the assistant filled in and the user has not edited since */
export type Suggested = {
  name: Partial<Record<Lang, boolean>>
  description: Partial<Record<Lang, boolean>>
  category: boolean
}

export const nothingSuggested: Suggested = {
  name: {},
  description: {},
  category: false,
}

// Sunday first, like DayOfWeek on the server; a Sunday to name them from
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const
export const A_SUNDAY = Date.UTC(2023, 0, 1)

export type FormState = {
  name: LocalizedValue
  description: LocalizedValue
  price: string
  catalogTypeId: number
  isPopular: boolean
  isOnOffer: boolean
  offerPrice: string
  /** A bit per weekday, Sunday first; 0 is every day */
  offerWeekdays: number
  offerFrom: string
  offerTo: string
  preparationTimeMinutes: string
}

const languages: Lang[] = ['en', 'ar']

/** The footer's Save sits outside the form and submits it by this id */
const FORM_ID = 'item-details-form'

/**
 * The form with what the assistant filled in — only into fields still
 * empty, since the user may have typed meanwhile — and the category when
 * one was wanted.
 */
export function withLocalized(prev: FormState, result: LocalizeResponse, wantCategory: boolean): FormState {
  const filled = new Set(result.filled)
  const next = {
    ...prev,
    name: { ...prev.name },
    description: { ...prev.description },
  }
  for (const l of languages) {
    if (filled.has(`name.${l}`) && !hasText(prev.name[l])) {
      next.name[l] = result.name[l] ?? ''
    }
    if (filled.has(`description.${l}`) && !hasText(prev.description[l])) {
      next.description[l] = result.description?.[l] ?? ''
    }
  }
  if (wantCategory && filled.has('catalogTypeId') && result.suggestedCatalogTypeId != null) {
    next.catalogTypeId = Number(result.suggestedCatalogTypeId)
  }
  return next
}

export type ItemDetailsFormProps = {
  /** `null` creates a new item */
  item: CatalogItemDto | null
  categories: CatalogTypeDto[]
  /** Category preselected for a new item (opened from that heading) */
  defaultCategoryId?: number
  /** Called with the saved item's id (a new one after create) */
  onSaved: (itemId: number) => void
  onCancel?: () => void
}

/**
 * The item itself: names, description, price, category, prep time, the
 * popular flag and the offer. The photo saves with the form. Values are the
 * chain-wide ones (`base` when the active branch overrides the price), so
 * editing here never writes a branch price into the menu.
 */
export function ItemDetailsForm(props: ItemDetailsFormProps) {
  const { categories, onCancel } = props
  const {
    t,
    weekdayName,
    localized,
    isEditing,
    studioOpen,
    setStudioOpen,
    form,
    errors,
    picture,
    setPicture,
    assist,
    lang,
    setLang,
    suggested,
    setSuggested,
    setCategoryTouched,
    proposals,
    setProposals,
    fillBlocker,
    filling,
    fillWithAssistant,
    isSaving,
    preview,
    set,
    handleSubmit,
    nameForStudio,
  } = useItemDetailsForm(props)
  return (
    <LocalizedFields lang={lang} onLangChange={setLang}>
      <form id={FORM_ID} onSubmit={handleSubmit} className='space-y-5'>
        <ImageField
          src={preview}
          hint={t('photoHint')}
          shape='square'
          removeLabel={t('removePhoto')}
          onFile={(file) => setPicture({ kind: 'file', file, url: URL.createObjectURL(file) })}
          onRemove={() => setPicture(picture.kind === 'file' ? { kind: 'keep' } : { kind: 'remove' })}
          extra={
            props.item?.hasPreviousPicture &&
            picture.kind === 'keep' && <PreviousPhotoButton itemId={Number(props.item.id)} />
          }
          assist={
            assist.available && (
              <AiButton onClick={() => setStudioOpen(true)} disabled={!nameForStudio} why={t('studioNameFirst')}>
                {t('studioOpen')}
              </AiButton>
            )
          }
        />
        {studioOpen && (
          <PhotoStudio
            open={studioOpen}
            onOpenChange={setStudioOpen}
            item={{
              nameEn: form.name.en?.trim() || undefined,
              nameAr: form.name.ar?.trim() || undefined,
              description: form.description.en?.trim() || form.description.ar?.trim() || undefined,
              category: (() => {
                const category = categories.find((c) => Number(c.id) === form.catalogTypeId)
                return category?.name?.en || category?.name?.ar || undefined
              })(),
            }}
            onUse={(file, url) => setPicture({ kind: 'file', file, url })}
          />
        )}

        <LocalizedInput
          id='item-name'
          label={t('name')}
          value={form.name}
          onChange={(name, typed) => {
            set('name', name)
            setSuggested((prev) => ({
              ...prev,
              name: { ...prev.name, [typed]: false },
            }))
          }}
          error={errors.name}
          suggested={suggested.name}
          assist={
            assist.available
              ? {
                  label: fillBlocker ? t(fillBlocker) : t('assistFillIn'),
                  disabled: !!fillBlocker,
                  pending: filling,
                  onClick: fillWithAssistant,
                }
              : undefined
          }
        />

        <LocalizedInput
          id='item-description'
          label={t('description')}
          value={form.description}
          onChange={(description, typed) => {
            set('description', description)
            setSuggested((prev) => ({
              ...prev,
              description: { ...prev.description, [typed]: false },
            }))
          }}
          suggested={suggested.description}
          multiline
        />

        <FieldGrid cols={3}>
          <Field label={t('price')} htmlFor='item-price' error={errors.price}>
            <MoneyInput
              id='item-price'
              type='number'
              step='0.01'
              min='0'
              value={form.price}
              onChange={(e) => set('price', e.target.value)}
            />
          </Field>
          <Field label={t('category')} htmlFor='item-category'>
            <Select
              value={String(form.catalogTypeId)}
              onValueChange={(value) => {
                set('catalogTypeId', parseInt(value))
                setCategoryTouched(true)
                setSuggested((prev) => ({ ...prev, category: false }))
              }}
            >
              <SelectTrigger
                id='item-category'
                className={cn('w-full', suggested.category && 'border-primary ring-primary/20 ring-2')}
                title={suggested.category ? t('assistCategorySuggested') : undefined}
              >
                <SelectValue placeholder={t('selectCategory')} />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={String(cat.id)} value={String(cat.id)}>
                    {localized(cat.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {suggested.category && (
              <p className='text-primary flex items-center gap-1 text-xs'>
                <NinjaMark className='size-3.5' />
                {t('assistCategorySuggested')}
              </p>
            )}
          </Field>
          <Field label={t('prepTimeShort')} htmlFor='item-prep'>
            <Input
              id='item-prep'
              type='number'
              min='0'
              placeholder={t('optional')}
              value={form.preparationTimeMinutes}
              onChange={(e) => set('preparationTimeMinutes', e.target.value)}
            />
          </Field>
        </FieldGrid>

        <SwitchGroup>
          <SwitchRow
            title={t('popular')}
            checked={form.isPopular}
            onCheckedChange={(checked) => set('isPopular', checked)}
          />
          <div className='space-y-4'>
            <SwitchRow
              title={t('itemOnOffer')}
              checked={form.isOnOffer}
              onCheckedChange={(checked) => set('isOnOffer', checked)}
            />
            {form.isOnOffer && (
              <div className='space-y-3'>
                <Field label={t('offerPrice')} htmlFor='item-offerPrice' error={errors.offerPrice}>
                  <MoneyInput
                    id='item-offerPrice'
                    type='number'
                    step='0.01'
                    min='0'
                    className='w-40'
                    value={form.offerPrice}
                    onChange={(e) => set('offerPrice', e.target.value)}
                  />
                </Field>
                {/* When: any weekday off means the offer sleeps that day; the
                    hours are optional and may run past midnight */}
                <div className='flex flex-wrap gap-1'>
                  {WEEKDAYS.map((day) => {
                    const bit = 1 << day
                    const on = form.offerWeekdays === 0 || (form.offerWeekdays & bit) !== 0
                    return (
                      <ToggleChip
                        key={day}
                        on={on}
                        compact
                        className='w-11'
                        onToggle={() => {
                          const all = 127
                          const current = form.offerWeekdays === 0 ? all : form.offerWeekdays
                          const next = current ^ bit
                          set('offerWeekdays', next === all || next === 0 ? 0 : next)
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
                    value={form.offerFrom}
                    onChange={(e) => set('offerFrom', e.target.value)}
                  />
                  <span className='text-muted-foreground text-xs'>–</span>
                  <Input
                    type='time'
                    className='w-32'
                    aria-label={t('offerTo')}
                    value={form.offerTo}
                    onChange={(e) => set('offerTo', e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>
        </SwitchGroup>

        {proposals.length > 0 && (
          <div className='border-primary/30 bg-primary/5 space-y-3 rounded-lg border p-3'>
            <div className='flex items-center justify-between gap-2'>
              <p className='text-primary flex items-center gap-1 text-xs'>
                <NinjaMark className='size-3.5 shrink-0' />
                {t('assistProposedCustomizations')}
              </p>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='text-muted-foreground h-7 shrink-0'
                onClick={() => setProposals([])}
              >
                {t('discardAll')}
              </Button>
            </div>
            {proposals.map((draft, index) => (
              <DraftCard
                key={index}
                draft={draft}
                actions={
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='hover:text-destructive size-7'
                    aria-label={`${t('discard')} ${localized(draft.name)}`}
                    onClick={() => setProposals((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <X className='h-3.5 w-3.5' />
                  </Button>
                }
              />
            ))}
          </div>
        )}

        {/* In the sheet's footer; `form` ties Save back to this form */}
        <SheetActions>
          {onCancel && (
            <Button type='button' variant='outline' size='sm' onClick={onCancel}>
              {t('cancel')}
            </Button>
          )}
          <Button type='submit' form={FORM_ID} size='sm' disabled={isSaving}>
            {isSaving && <Spinner />}
            {isEditing ? t('save') : t('addItem')}
          </Button>
        </SheetActions>
      </form>
    </LocalizedFields>
  )
}
