import { ChevronDown } from 'lucide-react'
import { ARABIC_FONT_CATALOG, LATIN_FONT_CATALOG } from '@ninja/web-core/brand-fonts'
import { RADII } from '@/lib/brand-theme'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ColorField } from '@/components/brand/color-field'
import { DEFAULT } from './brand-model'
import { RADIUS_LABELS } from './brand-options'
import { MENU_LAYOUTS, PLACES_LAYOUTS } from './brand-options'
import { FontSelect } from './font-select'
import type { useBrandForm } from './use-tenant-brand-form'

type F = { f: ReturnType<typeof useBrandForm> }

/** The colours for a dark screen, folded away until one is set */
export function BrandDarkFields({ f }: F) {
  return (
    <>
      <Collapsible defaultOpen={Boolean(f.darkPrimary || f.darkAccent || f.darkSurface)}>
        <CollapsibleTrigger asChild>
          <Button type='button' variant='ghost' size='sm' className='group -ms-2'>
            <ChevronDown className='transition-transform group-data-[state=open]:rotate-180' />
            {f.t('darkScheme')}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className='grid gap-4 pt-3 sm:grid-cols-3'>
          <ColorField
            id='brand-dark-primary'
            label={f.t('brandColor')}
            value={f.darkPrimary}
            onChange={f.setDarkPrimary}
            placeholder={f.t('derived')}
            eyedropper
          />
          <ColorField
            id='brand-dark-accent'
            label={f.t('accentColor')}
            value={f.darkAccent}
            onChange={f.setDarkAccent}
            placeholder={f.t('derived')}
            eyedropper
          />
          <ColorField
            id='brand-dark-surface'
            label={f.t('surfaceColor')}
            value={f.darkSurface}
            onChange={f.setDarkSurface}
            fallback='#111111'
            placeholder={f.t('derived')}
            eyedropper
          />
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

/** The brand's fonts, corners, sizes and layouts */
export function BrandStyleFields({ f }: F) {
  return (
    <>
      <div className='grid gap-2'>
        <Label htmlFor='brand-menu' className='text-xs'>
          {f.t('menuLayout')}
        </Label>
        <Select
          value={f.menuLayout}
          onValueChange={(v) => f.pickLayout('menuItem', v)}
          disabled={f.saveLayout.isPending}
        >
          <SelectTrigger id='brand-menu' className='w-full'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={DEFAULT}>{f.t('menuLayoutClassic')}</SelectItem>
            {MENU_LAYOUTS.map((m) => (
              <SelectItem key={m.key} value={m.key}>
                {f.t(m.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className='text-muted-foreground text-xs'>{f.t('menuLayoutHint')}</p>
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='brand-places' className='text-xs'>
          {f.t('placesLayout')}
        </Label>
        <Select
          value={f.placesLayout}
          onValueChange={(v) => f.pickLayout('places', v)}
          disabled={f.saveLayout.isPending}
        >
          <SelectTrigger id='brand-places' className='w-full'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={DEFAULT}>{f.t('placesLayoutCards')}</SelectItem>
            {PLACES_LAYOUTS.map((m) => (
              <SelectItem key={m.key} value={m.key}>
                {f.t(m.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className='text-muted-foreground text-xs'>{f.t('placesLayoutHint')}</p>
      </div>
      <div className='grid gap-4 sm:grid-cols-2'>
        <ColorField
          id='brand-accent'
          label={f.t('accentColor')}
          value={f.accent}
          onChange={f.setAccent}
          eyedropper
          hint={f.t('secondaryColorHint')}
        />
        <ColorField
          id='brand-surface'
          label={f.t('surfaceColor')}
          value={f.surface}
          onChange={f.setSurface}
          fallback='#ffffff'
          eyedropper
          hint={f.t('surfaceColorHint')}
        />
      </div>
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='grid content-start gap-2'>
          <Label htmlFor='brand-radius' className='text-xs'>
            {f.t('cornerRadius')}
          </Label>
          <Select value={f.radius} onValueChange={f.setRadius}>
            <SelectTrigger id='brand-radius' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DEFAULT}>{f.t('defaultOption')}</SelectItem>
              {Object.keys(RADII).map((key) => (
                <SelectItem key={key} value={key}>
                  {RADIUS_LABELS[key] ? f.t(RADIUS_LABELS[key]) : key}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className='text-muted-foreground text-xs'>{f.t('cornerRadiusHint')}</p>
        </div>
        <div className='grid content-start gap-2'>
          <Label htmlFor='brand-header' className='text-xs'>
            {f.t('headerSize')}
          </Label>
          <Select value={f.headerSize} onValueChange={f.setHeaderSize}>
            <SelectTrigger id='brand-header' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DEFAULT}>{f.t('defaultOption')}</SelectItem>
              <SelectItem value='sm'>{f.t('headerSm')}</SelectItem>
              <SelectItem value='md'>{f.t('headerMd')}</SelectItem>
              <SelectItem value='lg'>{f.t('headerLg')}</SelectItem>
            </SelectContent>
          </Select>
          <p className='text-muted-foreground text-xs'>{f.t('headerSizeHint')}</p>
        </div>
      </div>
      <div className='grid gap-4 sm:grid-cols-2'>
        <FontSelect
          id='brand-font-latin'
          label={f.t('fontLatin')}
          value={f.fontLatin}
          onChange={f.setFontLatin}
          fonts={LATIN_FONT_CATALOG}
        />
        <FontSelect
          id='brand-font-arabic'
          label={f.t('fontArabic')}
          value={f.fontArabic}
          onChange={f.setFontArabic}
          fonts={ARABIC_FONT_CATALOG}
        />
      </div>
    </>
  )
}
