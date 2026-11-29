import { useState } from 'react'
import { ChevronDown, FlaskConical } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useDirection } from '@/context/direction-provider'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatQuantity } from '@/features/inventory/format'
import { resolve, type SlotLine } from '@/features/inventory/recipe-model'
import { type MenuGroup, type MenuOptions } from '../menu-options'

export type StockInfo = { label: string; unit: string }

/**
 * The deduction the API would post for one unit sold with these options,
 * resolved the way the till resolves it. Folded away until asked for: it
 * is a check, not part of the recipe.
 */
export function DeductionPreview({
  lines,
  menu,
  stock,
}: {
  lines: SlotLine[]
  menu: MenuOptions
  stock: Map<string, StockInfo>
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<string[]>(() =>
    menu.groups.flatMap((g) => g.options.filter((o) => o.isDefault)).map((o) => o.id)
  )

  if (menu.groups.length === 0) return null

  const chosenSet = new Set(chosen)
  const totals = resolve(lines, chosenSet)

  const pickGroup = (group: MenuGroup, values: string[]) => {
    const siblings = new Set(group.options.map((o) => o.id))
    setChosen((prev) => [...prev.filter((id) => !siblings.has(id)), ...values])
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} className='rounded-lg border'>
      <CollapsibleTrigger asChild>
        <Button type='button' variant='ghost' className='h-auto w-full justify-between px-3 py-2.5 font-normal'>
          <span className='flex items-center gap-2 text-sm font-medium'>
            <FlaskConical className='text-muted-foreground h-4 w-4' />
            {t('tryIt')}
          </span>
          <ChevronDown className={cn('text-muted-foreground h-4 w-4 transition-transform', open && 'rotate-180')} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className='space-y-3 border-t p-3'>
        <div className='space-y-2'>
          {menu.groups.map((group) => {
            const inGroup = group.options.map((o) => o.id).filter((id) => chosenSet.has(id))
            const items = group.options.map((option) => (
              <ToggleGroupItem
                key={option.id}
                value={option.id}
                className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground px-2.5 text-xs'
              >
                {option.label}
              </ToggleGroupItem>
            ))
            return (
              <div key={group.id} className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                <span className='text-muted-foreground w-24 shrink-0 truncate text-xs'>{group.label}</span>
                {group.allowMultiple ? (
                  <ToggleGroup
                    type='multiple'
                    variant='outline'
                    size='sm'
                    value={inGroup}
                    onValueChange={(values) => pickGroup(group, values)}
                    className='flex-wrap'
                  >
                    {items}
                  </ToggleGroup>
                ) : (
                  <ToggleGroup
                    type='single'
                    variant='outline'
                    size='sm'
                    value={inGroup[0] ?? ''}
                    onValueChange={(value) => pickGroup(group, value ? [value] : [])}
                    className='flex-wrap'
                  >
                    {items}
                  </ToggleGroup>
                )}
              </div>
            )
          })}
        </div>
        {totals.size === 0 ? (
          <p className='text-muted-foreground text-sm'>{t('nothingDeducted')}</p>
        ) : (
          <ul className='space-y-1 text-sm'>
            {[...totals].map(([stockItemId, quantity]) => {
              const info = stock.get(stockItemId)
              return (
                <li key={stockItemId} className='flex flex-wrap items-baseline gap-x-2'>
                  <span className='font-medium'>{info?.label ?? '—'}</span>
                  <span className='tabular-nums'>{formatQuantity(quantity, info?.unit ?? '', t)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

/** An arrow that points the way the text runs */
export function Arrow({ className }: { className?: string }) {
  const { dir } = useDirection()
  return (
    <span className={className} aria-hidden>
      {dir === 'rtl' ? '←' : '→'}
    </span>
  )
}
