import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { combos, ONE, resplit, type IngredientSpec, type Varying } from '../recipe-cards'
import { Quantity } from './recipe-builder-parts'
import { type IngredientOption } from './recipe-editor'

/** The groups a value is split by, as the menu has them */
const groupsOf = (varying: Varying<unknown>, menu: MenuOptions): MenuGroup[] =>
  varying.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

const STEPS = 3

/**
 * An ingredient the customer's choices decide, written one question at a
 * time and in one place: which choices pick the item, which item goes with
 * each combination of them, and how much (one amount, or one per choice
 * where it differs). Back and next move between the three; nothing else is
 * on the card but the question in hand.
 */
export function RecipeWizard({
  spec,
  menu,
  options,
  byValue,
  startAt = 1,
  onChange,
  onRemove,
  onDone,
}: {
  spec: IngredientSpec
  menu: MenuOptions
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  /** The step it opens on: the first for a new ingredient, the items for one being corrected */
  startAt?: number
  onChange: (patch: Partial<IngredientSpec>) => void
  onRemove: () => void
  onDone: () => void
}) {
  const t = useT()
  const [step, setStep] = useState(startAt)
  // An item is picked by pick-one choices only: a sale can carry several add-ons at once
  const exclusive = menu.groups.filter((g) => !g.allowMultiple)
  const itemGroups = groupsOf(spec.item, menu)
  const amountGroups = groupsOf(spec.amount, menu)
  // Every item picked is weighed the same way, or the amounts carry no unit
  const picked = [...new Set(Object.values(spec.item.cells).filter((v): v is string => !!v))]
  const units = new Set(picked.map((v) => byValue.get(v)?.unit ?? ''))
  const unit = units.size === 1 ? [...units][0] : ''

  const setItem = (key: string, value: string | null) =>
    onChange({ item: { ...spec.item, cells: { ...spec.item.cells, [key]: value } } })
  const setAmount = (key: string, value: string) =>
    onChange({ amount: { ...spec.amount, cells: { ...spec.amount.cells, [key]: value } } })

  return (
    <section className='border-primary/40 bg-muted/30 flex flex-col gap-4 rounded-lg border p-4'>
      <div className='flex items-center justify-between gap-3'>
        <div className='flex items-center gap-2'>
          {Array.from({ length: STEPS }, (_, i) => (
            <span
              key={i}
              className={cn('h-1.5 w-8 rounded-full', i + 1 <= step ? 'bg-primary' : 'bg-muted-foreground/25')}
            />
          ))}
          <span className='text-muted-foreground text-xs tabular-nums'>
            {t('recipeStepOf', { step, steps: STEPS })}
          </span>
        </div>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='text-muted-foreground hover:text-destructive size-8'
          aria-label={t('removeLine')}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </div>

      {step === 1 && (
        <Step title={t('recipeAskDependsOn')} hint={t('recipeAskDependsOnHint')}>
          <Chips
            groups={exclusive}
            value={spec.item.groupIds}
            onChange={(groupIds) => onChange({ item: resplit(spec.item, groupIds, menu) })}
          />
        </Step>
      )}

      {step === 2 && (
        <Step title={itemGroups.length > 0 ? t('recipeAskWhichItem') : t('recipeAskItem')}>
          {itemGroups.length === 0 ? (
            <Combobox
              value={spec.item.cells[ONE] ?? null}
              onChange={(value) => setItem(ONE, value)}
              options={options}
              placeholder={t('pickStockItem')}
              hintInListOnly
            />
          ) : (
            <ul className='flex flex-col gap-2'>
              {combos(itemGroups).map((combo) => {
                const key = optionSetKey(combo.map((o) => o.id))
                return (
                  <li key={key} className='grid items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(7rem,35%)_1fr]'>
                    <ComboLabel combo={combo.map((o) => o.label)} />
                    <Combobox
                      value={spec.item.cells[key] ?? null}
                      onChange={(value) => setItem(key, value)}
                      options={options}
                      placeholder={t('pickStockItem')}
                      hintInListOnly
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </Step>
      )}

      {step === 3 && (
        <Step title={t('recipeAskAmount')} hint={t('recipeAskAmountHint')}>
          <Chips
            groups={exclusive}
            value={spec.amount.groupIds}
            onChange={(groupIds) => onChange({ amount: resplit(spec.amount, groupIds, menu) })}
          />
          {amountGroups.length === 0 ? (
            <div className='w-40'>
              <Quantity value={spec.amount.cells[ONE] ?? ''} unit={unit} onChange={(value) => setAmount(ONE, value)} />
            </div>
          ) : (
            <ul className='flex flex-col gap-2'>
              {combos(amountGroups).map((combo) => {
                const key = optionSetKey(combo.map((o) => o.id))
                return (
                  <li key={key} className='flex items-center justify-between gap-3'>
                    <ComboLabel combo={combo.map((o) => o.label)} />
                    <div className='w-40'>
                      <Quantity
                        value={spec.amount.cells[key] ?? ''}
                        unit={unit}
                        onChange={(value) => setAmount(key, value)}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Step>
      )}

      <div className='flex items-center justify-between'>
        <Button type='button' variant='ghost' size='sm' disabled={step === 1} onClick={() => setStep(step - 1)}>
          <ArrowRight className='ltr:rotate-180 rtl:rotate-0' />
          {t('recipeBack')}
        </Button>
        {step < STEPS ? (
          <Button type='button' size='sm' onClick={() => setStep(step + 1)}>
            {t('recipeNext')}
            <ArrowLeft className='ltr:rotate-180 rtl:rotate-0' />
          </Button>
        ) : (
          <Button type='button' size='sm' onClick={onDone}>
            <Check />
            {t('recipeDone')}
          </Button>
        )}
      </div>
    </section>
  )
}

/** The question in hand, large, with what answers it under it */
function Step({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className='flex flex-col gap-3'>
      <div>
        <div className='text-base font-semibold'>{title}</div>
        {hint && <div className='text-muted-foreground mt-0.5 text-xs'>{hint}</div>}
      </div>
      {children}
    </div>
  )
}

const ComboLabel = ({ combo }: { combo: string[] }) => (
  <span className='flex flex-wrap items-center gap-1'>
    {combo.map((label, i) => (
      <span key={label} className='flex items-center gap-1'>
        {i > 0 && <span className='text-muted-foreground text-xs'>+</span>}
        <Badge variant='secondary' className='font-normal'>
          {label}
        </Badge>
      </span>
    ))}
  </span>
)

function Chips({
  groups,
  value,
  onChange,
}: {
  groups: MenuGroup[]
  value: string[]
  onChange: (groupIds: string[]) => void
}) {
  return (
    <ToggleGroup type='multiple' variant='outline' spaced value={value} onValueChange={onChange}>
      {groups.map((group) => (
        <ToggleGroupItem
          key={group.id}
          value={group.id}
          className='bg-background data-[state=on]:bg-primary data-[state=on]:text-primary-foreground px-4'
        >
          {group.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
