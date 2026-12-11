import { useQuery } from '@tanstack/react-query'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { useLocalized, useT } from '@/lib/i18n'
import { Field } from '@/components/field'
import { getBranchesOptions } from '../api/queries'

/**
 * The branch a place belongs to, for one made under the wrong branch.
 * Shown only when the business has more than one; the server refuses the
 * move once the place has been used.
 */
export function PlaceBranchField({ value, onChange }: { value: number; onChange: (branchId: number) => void }) {
  const t = useT()
  const localized = useLocalized()
  const { data: branches = [] } = useQuery(getBranchesOptions())
  if (branches.length < 2) return null
  return (
    <Field label={t('placeBranch')} htmlFor='place-branch' hint={t('placeKindBranchHint')}>
      <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
        <SelectTrigger id='place-branch' className='w-full'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {branches.map((branch) => (
            <SelectItem key={String(branch.id)} value={String(branch.id)}>
              {localized(branch.name)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
