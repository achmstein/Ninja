import { ChevronDown } from 'lucide-react'
import {
  MODULES,
  TENANT_KINDS,
  TENANT_PLANS,
  isValidSlug,
  kindLabelKey,
  moduleLabelKey,
  planLabelKey,
  seedLabelKey,
  type TenantKindName,
  type TenantPlanName,
  type TenantSeedName,
} from '@/lib/tenant'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ColorField } from '@/components/brand/color-field'
import { DockField } from '@/components/brand/dock-field'
import { ImageSlotGrid } from '@/components/brand/image-slots'
import { MapsField } from '@/components/brand/maps-field'
import { SocialField } from '@/components/brand/social-field'
import { LocalizedInput } from '@/components/localized-input'
import { BusinessPicker, ArabicStyleField, DefaultThemeField } from './new-tenant-business'
import { ContentLanguagesField, LocaleFields } from './new-tenant-locale'
import { SEED_ORDER } from './new-tenant-model'
import type { useNewTenantForm } from './use-new-tenant-form'

type F = { f: ReturnType<typeof useNewTenantForm> }

export function BusinessTypeCard({ f }: F) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f.t('businessType')}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-2'>
        <BusinessPicker id='businessType' value={f.business} onChange={f.pickBusiness} />
        <p className='text-muted-foreground text-xs'>{f.t('businessTypeHint')}</p>
      </CardContent>
    </Card>
  )
}

export function BusinessCard({ f }: F) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f.t('tabBusiness')}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-4'>
        <LocalizedInput id='name' label={f.t('name')} value={f.name} onChange={f.setName} autoFocus />

        <div className='grid gap-4 sm:grid-cols-2'>
          <div className='grid gap-2'>
            <Label htmlFor='ownerEmail'>{f.t('ownerEmail')}</Label>
            <Input
              id='ownerEmail'
              type='email'
              dir='ltr'
              value={f.ownerEmail}
              onChange={(e) => f.setOwnerEmail(e.target.value)}
              required
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='kind'>{f.t('kind')}</Label>
            <Select value={f.kind} onValueChange={(v) => f.pickKind(v as TenantKindName)}>
              <SelectTrigger id='kind' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TENANT_KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {f.t(kindLabelKey[k])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='slug'>{f.t('slug')}</Label>
            <Input
              id='slug'
              dir='ltr'
              value={f.effectiveSlug}
              onChange={(e) => {
                f.setSlugTouched(true)
                f.setSlug(e.target.value.toLowerCase())
              }}
              aria-invalid={f.effectiveSlug !== '' && !isValidSlug(f.effectiveSlug)}
              className='font-mono'
              required
            />
            {!f.slugTouched && f.name.en.trim() === '' && f.name.ar.trim() !== '' && (
              <p className='text-muted-foreground text-xs'>{f.t('slugFromArabicHint')}</p>
            )}
          </div>
          <div className='grid gap-2'>
            <Label>{f.t('seed')}</Label>
            <ToggleGroup
              type='single'
              variant='outline'
              value={f.seed}
              onValueChange={(v) => {
                if (!v) return
                f.setSeed(v as TenantSeedName)
                f.setSeedTouched(true)
              }}
              aria-label={f.t('seed')}
              className='w-full'
            >
              {SEED_ORDER.map((s) => (
                <ToggleGroupItem key={s} value={s} className='flex-1'>
                  {f.t(seedLabelKey[s])}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          {f.kind === 'Demo' && (
            <div className='grid gap-2'>
              <Label htmlFor='demoDays'>{f.t('demoDays')}</Label>
              <Input
                id='demoDays'
                type='number'
                min={1}
                inputMode='numeric'
                placeholder={String(f.defaultDemoDays)}
                value={f.demoDays}
                onChange={(e) => f.setDemoDays(e.target.value)}
              />
            </div>
          )}
        </div>

        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button type='button' variant='ghost' size='sm' className='group -ms-2'>
              <ChevronDown className='me-1 size-4 transition-transform group-data-[state=open]:rotate-180' />
              {f.t('contact')}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className='grid gap-4 pt-4 sm:grid-cols-2'>
            <div className='grid gap-2'>
              <Label htmlFor='contactName'>{f.t('contactName')}</Label>
              <Input id='contactName' value={f.contactName} onChange={(e) => f.setContactName(e.target.value)} />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='phone'>{f.t('phone')}</Label>
              <Input
                id='phone'
                type='tel'
                dir='ltr'
                placeholder={f.dialCode}
                value={f.phone}
                onChange={(e) => f.setPhone(e.target.value)}
              />
            </div>
            <div className='grid gap-2 sm:col-span-2'>
              <Label htmlFor='address'>{f.t('address')}</Label>
              <Textarea id='address' rows={2} value={f.address} onChange={(e) => f.setAddress(e.target.value)} />
            </div>
            <div className='grid gap-2 sm:col-span-2'>
              <Label htmlFor='notes'>{f.t('notes')}</Label>
              <Textarea id='notes' rows={3} value={f.notes} onChange={(e) => f.setNotes(e.target.value)} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}

export function SubscriptionCard({ f }: F) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f.t('tabSubscription')}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-4 sm:grid-cols-2'>
        <div className='grid gap-2'>
          <Label htmlFor='plan'>{f.t('plan')}</Label>
          <Select value={f.plan} onValueChange={(v) => f.setPlan(v as TenantPlanName)}>
            <SelectTrigger id='plan' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TENANT_PLANS.map((p) => (
                <SelectItem key={p} value={p}>
                  {f.t(planLabelKey[p])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className='grid gap-2 sm:col-span-2'>
          <Label>{f.t('modules')}</Label>
          {f.kind === 'Demo' && <p className='text-muted-foreground text-xs'>{f.t('demoHasEverything')}</p>}
          <div className='grid gap-2 sm:grid-cols-2'>
            {MODULES.map((m) => {
              const isIncluded = f.included.has(m)
              return (
                <label key={m} className='flex items-center gap-2 text-sm'>
                  <Checkbox
                    checked={isIncluded || f.addons.includes(m)}
                    disabled={isIncluded || f.kind === 'Demo'}
                    onCheckedChange={(v) => {
                      f.setAddonsTouched(true)
                      f.setAddons((a) => (v === true ? [...a, m] : a.filter((x) => x !== m)))
                    }}
                  />
                  {f.t(moduleLabelKey[m])}
                  {isIncluded && <span className='text-muted-foreground text-xs'>· {f.t('includedInPlan')}</span>}
                </label>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function LocaleCard({ f }: F) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f.t('businessLocale')}</CardTitle>
      </CardHeader>
      <CardContent>
        <LocaleFields
          value={{
            country: f.countryCode,
            currency: f.currency,
            timeZone: f.timeZone,
            defaultLanguage: f.defaultLanguage,
          }}
          onCountry={f.pickCountry}
          onCurrency={(v) => {
            f.setCurrency(v)
            f.setCurrencyTouched(true)
          }}
          onTimeZone={(v) => {
            f.setTimeZone(v)
            f.setTimeZoneTouched(true)
          }}
          onDefaultLanguage={(v) => {
            f.setDefaultLanguage(v)
            f.setLanguageTouched(true)
          }}
          languageLocked={f.contentLanguages !== 'both'}
        />
        <div className='mt-4'>
          <ContentLanguagesField
            value={f.contentLanguages}
            onChange={(v) => {
              f.setContentLanguages(v)
              if (v !== 'both') f.setDefaultLanguage(v)
            }}
          />
        </div>
        <div className='mt-4'>
          <ArabicStyleField
            value={f.arabicStyle}
            onChange={(v) => {
              f.setArabicStyle(v)
              f.setArabicTouched(true)
            }}
          />
        </div>
      </CardContent>
    </Card>
  )
}

export function BrandCard({ f }: F) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f.t('brand')}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-6'>
        <ColorField
          id='primaryColor'
          label={f.t('brandColor')}
          value={f.color}
          onChange={f.setColor}
          swatchesFrom={f.files.logo ?? null}
          eyedropper
        />
        <DockField value={f.dock} onChange={f.setDock} color={f.color} />
        <DefaultThemeField value={f.defaultTheme} onChange={f.setDefaultTheme} />
        <ImageSlotGrid
          srcOf={(slot) => f.objectUrls[slot] ?? null}
          busySlot={f.logoCleanup.busySlot}
          onUpload={f.logoCleanup.pick}
          onRemove={(slot) =>
            f.setFiles((prev) => {
              const next = { ...prev }
              delete next[slot]
              return next
            })
          }
        />
        {f.logoCleanup.dialog}
      </CardContent>
    </Card>
  )
}

export function ConnectionsCard({ f }: F) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f.t('tabConnections')}</CardTitle>
      </CardHeader>
      <CardContent className='grid gap-6'>
        {f.kind === 'Customer' && (
          <div className='grid gap-2'>
            <Label htmlFor='customerDomain'>{f.t('customerDomain')}</Label>
            <Input
              id='customerDomain'
              dir='ltr'
              placeholder='menu.example.com'
              value={f.customerDomain}
              onChange={(e) => f.setCustomerDomain(e.target.value)}
            />
          </div>
        )}
        <SocialField id='socialSignIn' checked={f.social} onChange={f.setSocial} />
        <MapsField id='googleMaps' checked={f.maps} onChange={f.setMaps} />
      </CardContent>
    </Card>
  )
}
