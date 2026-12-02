import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { familyName, MULTIPLES, type SiblingMatch } from '../recipe-smart'

/**
 * The question asked when a picked item has siblings on the shelf under the other choices' names:
 * always this one, or the one that matches what the customer picked?
 */
export function SiblingOffer({
  match,
  nameOf,
  onYes,
  onNo,
}: {
  match: SiblingMatch
  nameOf: (item: string | null) => string | null
  onYes: () => void
  onNo: () => void
}) {
  const t = useT()
  const names = Object.values(match.item.cells)
    .map((v) => nameOf(v) ?? '')
    .filter(Boolean)
  return (
    <div className='bg-background flex flex-col gap-2 rounded-md border p-2.5'>
      <span>
        {t('recipeSiblingsOffer', {
          count: match.found,
          name: familyName(names),
          groups: match.groups.map((g) => g.label).join(' × '),
        })}
      </span>
      <div className='flex flex-wrap gap-2'>
        <Button type='button' size='sm' onClick={onYes}>
          {t('recipeUseMatching')}
        </Button>
        <Button type='button' size='sm' variant='outline' onClick={onNo}>
          {t('recipeAlwaysThis')}
        </Button>
      </div>
    </div>
  )
}

/** A size's one setting: the same recipe as it is, or multiplied */
export function SizeMultiple({ value, onPick }: { value: number; onPick: (multiple: number) => void }) {
  const t = useT()
  return (
    <li className='flex flex-wrap items-center gap-1.5 py-1.5'>
      <span className='text-muted-foreground text-xs'>{t('recipeAllAmounts')}</span>
      {[1, ...MULTIPLES].map((k) => (
        <Button
          key={k}
          type='button'
          size='sm'
          variant={value === k ? 'default' : 'outline'}
          className='h-7 px-2 text-xs tabular-nums'
          onClick={() => onPick(k)}
        >
          {k === 1 ? t('recipeAsIs') : `×${k}`}
        </Button>
      ))}
    </li>
  )
}
