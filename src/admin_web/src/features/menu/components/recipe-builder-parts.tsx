import { useT } from '@/lib/i18n'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { unitLabel } from '@/features/inventory/public'

/** An amount in the ingredient's own unit */
export function Quantity({
  value,
  unit,
  onChange,
}: {
  value: string
  unit: string
  onChange: (value: string) => void
}) {
  const t = useT()
  return (
    <InputGroup>
      <InputGroupInput
        type='number'
        min='0'
        step='any'
        placeholder={t('quantity')}
        aria-label={t('quantity')}
        className='tabular-nums'
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {unit && (
        <InputGroupAddon align='inline-end'>
          <InputGroupText>{unitLabel(unit, t)}</InputGroupText>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
