import { useT } from '@/lib/i18n'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { unitLabel } from '@/features/inventory/public'

/** An amount in the ingredient's own unit */
export function Quantity({
  value,
  unit,
  onChange,
  autoFocus,
  onDone,
}: {
  value: string
  unit: string
  onChange: (value: string) => void
  /** Take the cursor as it appears: a figure shown as text until tapped */
  autoFocus?: boolean
  /** The field was left, or Enter pressed in it */
  onDone?: () => void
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
        autoFocus={autoFocus}
        onBlur={onDone}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !onDone) return
          // Enter closes the figure; it must not send the form it sits in
          e.preventDefault()
          onDone()
        }}
      />
      {unit && (
        <InputGroupAddon align='inline-end'>
          <InputGroupText>{unitLabel(unit, t)}</InputGroupText>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
