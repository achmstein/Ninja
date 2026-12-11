import { ChevronDown, Lock, Undo2 } from 'lucide-react'
import { ContrastNotice } from '@ninja/ui/contrast-notice'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { ARABIC_FONT_CATALOG, LATIN_FONT_CATALOG } from '@ninja/web-core/brand-fonts'
import { RADII } from '@ninja/web-core/brand-theme'
import { defaultCustomerOrigin, useBrand, type Brand } from '@/lib/brand'
import { type ContentLanguages } from '@/lib/content-languages'
import { useT } from '@/lib/i18n'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { LivePreview } from '@/components/brand/live-preview'
import { PreviewToggles } from '@/components/brand/phone-preview'
import { Field, FieldGrid, SwitchRow } from '@/components/field'
import { SettingsCard } from '@/components/kit'
import { Main } from '@/components/layout/main'
import { LocalizedInput } from '@/components/localized-input'
import { PageHeader } from '@/components/page-header'
import { ColorField, FontSelect, TillItemsChoice } from './brand-fields'
import { FEATURE_ROWS, MAIN_SLOTS, NONE, RADIUS_LABELS, VARIANT_SLOTS, fromThemeForm, orNull } from './brand-model'
import { useBrandForm } from './use-brand-form'

/** The tenant's brand: name, marks, the customer app's theme, where customers order, and which parts of the platform are on. */
export function BrandSettings() {
  const t = useT()
  const brand = useBrand()

  return (
    <Main>
      <PageHeader title={t('brandNav')} />
      {/* Keyed on the version so a save elsewhere re-seeds the form */}
      {brand ? <BrandForm key={String(brand.version)} brand={brand} /> : <Skeleton className='h-96 w-full' />}
    </Main>
  )
}

function BrandForm(props: { brand: Brand }) {
  const { brand } = props
  const f = useBrandForm(props)
  return (
    <form onSubmit={f.handleSubmit}>
      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]'>
        <div className='grid min-w-0 content-start gap-6'>
          {/* Who the business is: its name and its marks */}
          <SettingsCard title={f.t('brandIdentity')}>
            <div className='grid gap-6 px-5 py-4'>
              <LocalizedInput
                id='brand-name'
                label={f.t('name')}
                value={f.name}
                onChange={f.setName}
                error={f.error ?? undefined}
              />
              <div className='grid gap-6 sm:grid-cols-2'>{MAIN_SLOTS.map(f.imageSlot)}</div>
              {/* Only the banner header shows it */}
              {f.imageSlot({
                slot: 'cover',
                label: 'brandCover',
                hint: 'brandCoverHint',
              })}
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <Button type='button' variant='ghost' size='sm' className='group -ms-2'>
                    <ChevronDown className='transition-transform group-data-[state=open]:rotate-180' />
                    {f.t('brandVariants')}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className='grid gap-6 pt-4 sm:grid-cols-2'>
                  {VARIANT_SLOTS.map(f.imageSlot)}
                </CollapsibleContent>
              </Collapsible>
            </div>
          </SettingsCard>
          {f.logoCleanup.dialog}

          {/* How the customer app looks */}
          <SettingsCard title={f.t('brandTheme')}>
            <div className='grid gap-4 px-5 py-4'>
              <FieldGrid className='items-start'>
                <ColorField
                  id='brand-color'
                  label={f.t('brandColor')}
                  value={f.color}
                  onChange={f.setColor}
                  hint={f.t('brandColorHint')}
                />
                <ColorField
                  id='brand-accent'
                  label={f.t('accentColor')}
                  value={f.theme.accent}
                  onChange={(accent) => f.setTheme({ ...f.theme, accent })}
                  hint={f.t('secondaryColorHint')}
                />
                <ColorField
                  id='brand-surface'
                  label={f.t('surfaceColor')}
                  value={f.theme.surface}
                  onChange={(surface) => f.setTheme({ ...f.theme, surface })}
                  fallback='#ffffff'
                  hint={f.t('surfaceColorHint')}
                />
                <Field label={f.t('cornerRadius')} htmlFor='brand-radius' hint={f.t('cornerRadiusHint')}>
                  <Select
                    value={f.theme.radius || NONE}
                    onValueChange={(v) => f.setTheme({ ...f.theme, radius: v === NONE ? '' : v })}
                  >
                    <SelectTrigger id='brand-radius' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{f.t('defaultOption')}</SelectItem>
                      {Object.keys(RADII).map((r) => (
                        <SelectItem key={r} value={r}>
                          {f.t(RADIUS_LABELS[r])}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={f.t('dockColour')} htmlFor='brand-dock' hint={f.t('dockColourHint')}>
                  <Select
                    value={f.theme.slab || NONE}
                    onValueChange={(v) => f.setTheme({ ...f.theme, slab: v === NONE ? '' : v })}
                  >
                    <SelectTrigger id='brand-dock' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{f.t('dockBrand')}</SelectItem>
                      <SelectItem value='neutral'>{f.t('dockBlack')}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={f.t('menuLayout')} htmlFor='brand-menu' hint={f.t('menuLayoutHint')}>
                  <Select
                    value={f.theme.menuItem || NONE}
                    onValueChange={(v) => f.setTheme({ ...f.theme, menuItem: v === NONE ? '' : v })}
                  >
                    <SelectTrigger id='brand-menu' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{f.t('menuLayoutClassic')}</SelectItem>
                      <SelectItem value='card'>{f.t('menuLayoutGrid')}</SelectItem>
                      <SelectItem value='compact'>{f.t('menuLayoutCompact')}</SelectItem>
                      <SelectItem value='hero'>{f.t('menuLayoutMagazine')}</SelectItem>
                      <SelectItem value='deck'>{f.t('menuLayoutCards')}</SelectItem>
                      <SelectItem value='tiles'>{f.t('menuLayoutTiles')}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                {/* The Book tab is there only where places are booked or timed */}
                {!f.cloudKitchen && (f.features.reservations || f.features.timeBilling) && (
                  <Field label={f.t('placesLayout')} htmlFor='brand-places' hint={f.t('placesLayoutHint')}>
                    <Select
                      value={f.theme.places || NONE}
                      onValueChange={(v) => f.setTheme({ ...f.theme, places: v === NONE ? '' : v })}
                    >
                      <SelectTrigger id='brand-places' className='w-full'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>{f.t('placesLayoutCards')}</SelectItem>
                        <SelectItem value='list'>{f.t('placesLayoutList')}</SelectItem>
                        <SelectItem value='grid'>{f.t('placesLayoutGrid')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
                <Field label={f.t('startingTheme')} htmlFor='brand-mode' hint={f.t('startingThemeHint')}>
                  <Select
                    value={f.theme.mode || NONE}
                    onValueChange={(v) => f.setTheme({ ...f.theme, mode: v === NONE ? '' : v })}
                  >
                    <SelectTrigger id='brand-mode' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{f.t('followDevice')}</SelectItem>
                      <SelectItem value='light'>{f.t('themeLightOption')}</SelectItem>
                      <SelectItem value='dark'>{f.t('themeDarkOption')}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={f.t('arabicStyleLabel')} htmlFor='brand-arabic' hint={f.t('arabicStyleLabelHint')}>
                  <Select value={f.arabicStyle} onValueChange={f.setArabicStyle}>
                    <SelectTrigger id='brand-arabic' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='standard'>{f.t('arabicStandardOption')}</SelectItem>
                      <SelectItem value='egyptian'>{f.t('arabicEgyptianOption')}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field
                  label={f.t('contentLanguagesLabel')}
                  htmlFor='brand-content-languages'
                  hint={f.t('contentLanguagesHint')}
                >
                  <Select
                    value={f.contentLanguages}
                    onValueChange={(value) => f.setContentLanguages(value as ContentLanguages)}
                  >
                    <SelectTrigger id='brand-content-languages' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='both'>{f.t('contentLanguagesBoth')}</SelectItem>
                      <SelectItem value='ar'>{f.t('contentLanguagesAr')}</SelectItem>
                      <SelectItem value='en'>{f.t('contentLanguagesEn')}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={f.t('headerSize')} htmlFor='brand-header' hint={f.t('headerSizeHint')}>
                  <Select
                    value={f.theme.headerSize || NONE}
                    onValueChange={(v) => f.setTheme({ ...f.theme, headerSize: v === NONE ? '' : v })}
                  >
                    <SelectTrigger id='brand-header' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{f.t('defaultOption')}</SelectItem>
                      <SelectItem value='sm'>{f.t('headerSm')}</SelectItem>
                      <SelectItem value='md'>{f.t('headerMd')}</SelectItem>
                      <SelectItem value='lg'>{f.t('headerLg')}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <FontSelect
                  id='brand-font-latin'
                  label={f.t('fontLatin')}
                  value={f.theme.fontLatin}
                  onChange={(fontLatin) => f.setTheme({ ...f.theme, fontLatin })}
                  fonts={LATIN_FONT_CATALOG}
                />
                <FontSelect
                  id='brand-font-arabic'
                  label={f.t('fontArabic')}
                  value={f.theme.fontArabic}
                  onChange={(fontArabic) => f.setTheme({ ...f.theme, fontArabic })}
                  fonts={ARABIC_FONT_CATALOG}
                />
              </FieldGrid>
              <Collapsible defaultOpen={Boolean(f.theme.darkPrimary || f.theme.darkAccent || f.theme.darkSurface)}>
                <CollapsibleTrigger asChild>
                  <Button type='button' variant='ghost' size='sm' className='group -ms-2'>
                    <ChevronDown className='transition-transform group-data-[state=open]:rotate-180' />
                    {f.t('darkScheme')}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className='pt-3'>
                  <FieldGrid cols={3} className='items-start'>
                    <ColorField
                      id='brand-dark-primary'
                      label={f.t('brandColor')}
                      value={f.theme.darkPrimary}
                      onChange={(darkPrimary) => f.setTheme({ ...f.theme, darkPrimary })}
                      placeholder={f.t('derived')}
                    />
                    <ColorField
                      id='brand-dark-accent'
                      label={f.t('accentColor')}
                      value={f.theme.darkAccent}
                      onChange={(darkAccent) => f.setTheme({ ...f.theme, darkAccent })}
                      placeholder={f.t('derived')}
                    />
                    <ColorField
                      id='brand-dark-surface'
                      label={f.t('surfaceColor')}
                      value={f.theme.darkSurface}
                      onChange={(darkSurface) => f.setTheme({ ...f.theme, darkSurface })}
                      fallback='#111111'
                      placeholder={f.t('derived')}
                    />
                  </FieldGrid>
                </CollapsibleContent>
              </Collapsible>
              <ContrastNotice
                t={f.t}
                input={{
                  primaryColor: orNull(f.color),
                  theme: fromThemeForm(f.theme),
                }}
              />
            </div>
          </SettingsCard>

          {/* Where and how customers order. The business's, not a branch's: every branch takes orders the same way, and it changes live */}
          <SettingsCard title={f.t('customerOrdering')}>
            <div className='px-5 py-4'>
              <Field label={f.t('customerUrl')} htmlFor='brand-customer-url'>
                <Input
                  id='brand-customer-url'
                  type='url'
                  value={f.customerUrl}
                  onChange={(e) => f.setCustomerUrl(e.target.value)}
                  placeholder={defaultCustomerOrigin()}
                  dir='ltr'
                />
              </Field>
            </div>
            {/* The customer's menu only: the till and this back office keep showing every item */}
            <SwitchRow
              className='px-5 py-4'
              title={f.t('hideSoldOutItems')}
              description={f.t('hideSoldOutItemsHint')}
              checked={f.hideSoldOutItems}
              onCheckedChange={f.setHideSoldOutItems}
            />
          </SettingsCard>

          {/* How the till's sale pad shows the items. The business's, not a branch's: every till reads it off the brand */}
          <SettingsCard title={f.t('tillItems')} description={f.t('tillItemsHint')}>
            <TillItemsChoice value={f.tillItems} onChange={f.setTillItems} />
          </SettingsCard>

          {/* Which parts of the platform are on */}
          <SettingsCard title={f.t('features')}>
            {FEATURE_ROWS.filter(
              (row) => (!row.needsPlaces || !f.cloudKitchen) && (!row.addon || brand.entitlements?.[row.key] === true)
            ).map((row) => {
              // What the plan allows: a module outside it stays off, and says why
              const entitled = brand.entitlements?.[row.key] ?? true
              // Works through another module that is off in this draft: stays off, and says which
              const blocked = row.needs != null && !f.features[row.needs]
              return (
                <SwitchRow
                  key={row.key}
                  className='px-5 py-4'
                  title={f.t(row.label)}
                  description={
                    !entitled ? (
                      <span className='flex items-center gap-1'>
                        <Lock className='size-3.5' />
                        {f.t('notInPlan')}
                      </span>
                    ) : blocked && row.needsLabel ? (
                      f.t(row.needsLabel)
                    ) : undefined
                  }
                  checked={Boolean(entitled && !blocked && f.features[row.key])}
                  disabled={!entitled || blocked}
                  onCheckedChange={(v) => f.setFeatures({ ...f.features, [row.key]: v })}
                />
              )
            })}
          </SettingsCard>

          {/* One Save for the whole brand: the cards are one form, the preview shows the draft */}
          <div className='flex flex-wrap items-center justify-end gap-2'>
            {brand.hasPreviousLook && (
              <Button
                type='button'
                variant='ghost'
                className='me-auto'
                disabled={f.restoreLook.isPending || f.update.isPending}
                onClick={() => f.restoreLook.mutate({})}
              >
                {f.restoreLook.isPending ? <Spinner /> : <Undo2 />}
                {f.t('bringBackPreviousLook')}
              </Button>
            )}
            <Button type='button' variant='outline' onClick={f.resetLook}>
              {f.t('resetLookToDefault')}
            </Button>
            <Button type='submit' disabled={f.update.isPending}>
              {f.update.isPending && <Spinner />}
              {f.t('save')}
            </Button>
          </div>
        </div>

        <div className='flex flex-col items-center gap-3 lg:sticky lg:top-4 lg:self-start'>
          <div className='flex items-center gap-2'>
            <PreviewToggles
              language={f.preview.language}
              scheme={f.preview.scheme}
              onLanguage={f.preview.setLanguage}
              onScheme={f.preview.setScheme}
            />
            <Badge variant={f.dirty ? 'secondary' : 'outline'}>{f.t(f.dirty ? 'draft' : 'previewLive')}</Badge>
          </div>
          <LivePreview
            customerUrl={f.customerOrigin}
            version={brand.version}
            language={f.preview.language}
            scheme={f.preview.scheme}
            draft={f.dirty ? { primaryColor: f.draft.primaryColor, theme: f.draft.theme } : null}
          />
        </div>
      </div>
    </form>
  )
}
