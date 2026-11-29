import { ensureFontPreviews, type BrandFont } from '@ninja/web-core/brand-fonts'
import { useT } from '@/lib/i18n'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FontOptions } from '@/components/brand/font-options'
import { DEFAULT } from './brand-model'

export function FontSelect({
  id,
  label,
  value,
  onChange,
  fonts,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  fonts: readonly BrandFont[]
}) {
  const t = useT()
  return (
    <div className='grid gap-2'>
      <Label htmlFor={id} className='text-xs'>
        {label}
      </Label>
      <Select value={value} onValueChange={onChange} onOpenChange={(open) => open && ensureFontPreviews(fonts)}>
        <SelectTrigger id={id} className='w-full'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={DEFAULT}>{t('defaultOption')}</SelectItem>
          <FontOptions catalog={fonts} displayLabel={t('fontDisplayGroup')} />
        </SelectContent>
      </Select>
    </div>
  )
}
