import { type ComponentProps, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { useCurrencyLabel } from '@/lib/currency'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'

type InputProps = Omit<ComponentProps<'input'>, 'className'> & {
  /** On the box as a whole: its width, its place in a row */
  className?: string
  /** On the field inside it: how the figure is set (text-end, tabular-nums) */
  inputClassName?: string
}

/**
 * A field whose figure is in something: grams, percent, minutes, the
 * business's money. The unit stands inside the box, at its end, so what a
 * number means is never left to a label above it or a placeholder that
 * goes when typing starts. Takes what an input takes.
 */
export function UnitInput({ unit, className, inputClassName, ...props }: InputProps & { unit: ReactNode }) {
  return (
    <InputGroup className={className}>
      <InputGroupInput className={inputClassName} {...props} />
      {unit && (
        <InputGroupAddon align='inline-end'>
          <InputGroupText>{unit}</InputGroupText>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}

/** An amount of money, in the business's currency */
export function MoneyInput(props: InputProps) {
  const currency = useCurrencyLabel()
  return <UnitInput type='number' min='0' step='any' inputMode='decimal' unit={currency} {...props} />
}

/** A search box: the glass stands inside it, at its start */
export function SearchInput({ className, inputClassName, ...props }: InputProps) {
  return (
    <InputGroup className={className}>
      <InputGroupAddon align='inline-start'>
        <Search />
      </InputGroupAddon>
      <InputGroupInput className={inputClassName} {...props} />
    </InputGroup>
  )
}
