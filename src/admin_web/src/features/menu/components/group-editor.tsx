import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { type ItemCustomizationDto } from '@ninja/api/catalog'
import { Checkbox } from '@ninja/ui/checkbox'
import { Label } from '@ninja/ui/label'
import { Switch } from '@ninja/ui/switch'
import { useCurrencyLabel } from '@/lib/currency'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { SheetActions } from '@/components/entity-sheet'
import {
  isBlank,
  LocalizedFields,
  LocalizedInput,
  toLocalizedValue,
  type LocalizedValue,
} from '@/components/localized-input'
import { UnitInput } from '@/components/unit-input'
import { createCustomizationMutation, updateCustomizationMutation } from '../api/mutations'
import { bodyFromDraft, emptyOption, type DraftGroup, type OptionRow } from './customization-draft'

/** The group form, inline in the sheet where the group's card was. */
export function GroupEditor({
  itemId,
  group,
  initial,
  existingCount,
  onDone,
  onSaved,
}: {
  itemId: number
  group: ItemCustomizationDto | null
  /** A new group's starting values (one of the assistant's proposals) */
  initial?: DraftGroup
  existingCount: number
  onDone: () => void
  onSaved: () => void
}) {
  const t = useT()
  const currency = useCurrencyLabel()
  const isEditing = !!group

  const [name, setName] = useState<LocalizedValue>(() => initial?.name ?? toLocalizedValue(group?.name))
  const [isRequired, setIsRequired] = useState(initial?.isRequired ?? group?.isRequired ?? false)
  const [allowMultiple, setAllowMultiple] = useState(initial?.allowMultiple ?? group?.allowMultiple ?? false)
  const [options, setOptions] = useState<OptionRow[]>(
    initial?.options.length
      ? initial.options
      : group?.options?.length
        ? group.options
            .slice()
            .sort((a, b) => Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0))
            .map((option) => ({
              id: option.id === undefined ? undefined : Number(option.id),
              name: toLocalizedValue(option.name),
              priceAdjustment: Number(option.priceAdjustment ?? 0),
              isDefault: option.isDefault ?? false,
            }))
        : [{ ...emptyOption }]
  )
  const [error, setError] = useState<string | null>(null)

  const createGroup = useMutation(createCustomizationMutation())
  const updateGroup = useMutation(updateCustomizationMutation())
  const isSaving = createGroup.isPending || updateGroup.isPending

  const updateOption = (index: number, patch: Partial<OptionRow>) => {
    setOptions((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  // Single-choice groups can only have one default option
  const setDefault = (index: number, isDefault: boolean) => {
    setOptions((rows) =>
      rows.map((row, i) => ({
        ...row,
        isDefault: i === index ? isDefault : allowMultiple ? row.isDefault : false,
      }))
    )
  }

  const handleSubmit = async () => {
    if (isBlank(name)) {
      setError(t('nameIsRequired'))
      return
    }
    if (!options.some((option) => !isBlank(option.name))) {
      setError(t('optionRequired'))
      return
    }
    setError(null)

    const body = bodyFromDraft(
      itemId,
      { name, isRequired, allowMultiple, options },
      Number(group?.displayOrder ?? existingCount)
    )

    try {
      if (isEditing) {
        await updateGroup.mutateAsync({
          path: { id: itemId, customizationId: Number(group.id) },
          body,
        })
      } else {
        await createGroup.mutateAsync({
          path: { id: itemId },
          body,
        })
      }
      onSaved()
      toast.success(t('customizationSaved'))
      onDone()
    } catch {
      toast.error(t('failedToSaveCustomization'))
    }
  }

  return (
    <LocalizedFields>
      <div className='bg-muted/30 space-y-3 rounded-lg border p-3'>
        <LocalizedInput label={t('name')} value={name} onChange={setName} compact autoFocus />

        <div className='flex gap-4'>
          <Label className='flex items-center gap-2 text-sm font-normal'>
            <Switch checked={isRequired} onCheckedChange={setIsRequired} />
            {t('required')}
          </Label>
          <Label className='flex items-center gap-2 text-sm font-normal'>
            <Switch
              checked={allowMultiple}
              onCheckedChange={(checked) => {
                setAllowMultiple(checked)
                // Collapsing to single-choice keeps only the first default
                if (!checked) {
                  setOptions((rows) => {
                    const firstDefault = rows.findIndex((row) => row.isDefault)
                    return rows.map((row, i) => ({
                      ...row,
                      isDefault: i === firstDefault,
                    }))
                  })
                }
              }}
            />
            {t('allowMultiple')}
          </Label>
        </div>

        <div className='space-y-1.5'>
          <div className='text-muted-foreground grid grid-cols-[1fr_104px_36px_32px] items-center gap-1.5 px-0.5 text-xs'>
            <span>{t('name')}</span>
            <span>±</span>
            <span className='text-center'>{t('defaultOption')}</span>
            <span />
          </div>
          {options.map((option, index) => (
            <div key={index} className='grid grid-cols-[1fr_104px_36px_32px] items-center gap-1.5'>
              <LocalizedInput
                ariaLabel={t('name')}
                value={option.name}
                onChange={(name) => updateOption(index, { name })}
                compact
              />
              <UnitInput
                unit={currency}
                className='h-8'
                inputClassName='h-8 tabular-nums'
                type='number'
                step='0.5'
                value={option.priceAdjustment}
                onChange={(e) =>
                  updateOption(index, {
                    priceAdjustment: parseFloat(e.target.value) || 0,
                  })
                }
              />
              <div className='flex justify-center'>
                <Checkbox
                  checked={option.isDefault}
                  onCheckedChange={(checked) => setDefault(index, !!checked)}
                  aria-label={t('defaultOption')}
                />
              </div>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='size-8'
                aria-label={t('removeOption')}
                disabled={options.length === 1}
                onClick={() => setOptions((rows) => rows.filter((_, i) => i !== index))}
              >
                <X className='h-3.5 w-3.5' />
              </Button>
            </div>
          ))}
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='text-muted-foreground h-7'
            onClick={() => setOptions((rows) => [...rows, { ...emptyOption }])}
          >
            <Plus className='size-3.5' />
            {t('addOption')}
          </Button>
        </div>

        {error && <p className='text-destructive text-xs'>{error}</p>}

        {/* One group is open at a time, so its Cancel and Save take the sheet's footer */}
        <SheetActions>
          <Button type='button' variant='outline' size='sm' onClick={onDone} disabled={isSaving}>
            {t('cancel')}
          </Button>
          <Button type='button' size='sm' onClick={handleSubmit} disabled={isSaving}>
            {isSaving && <Spinner />}
            {isEditing ? t('update') : t('add')}
          </Button>
        </SheetActions>
      </div>
    </LocalizedFields>
  )
}
