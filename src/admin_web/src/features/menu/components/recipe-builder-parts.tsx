import { Label } from '@ninja/ui/label'
import { useT } from '@/lib/i18n'
import { Badge } from '@/components/ui/badge'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { unitLabel, optionSetKey } from '@/features/inventory/public'
import { type MenuGroup } from '../menu-options'
import { combos } from '../recipe-cards'

/** A split value's cells: a row per choice, a table for a pair, chips beyond */
export function Cells({
  groups,
  hint,
  render,
}: {
  groups: MenuGroup[]
  /** Only where the cells cannot say it themselves */
  hint?: string
  render: (key: string) => React.ReactNode
}) {
  return (
    <div className='flex flex-col gap-2'>
      <Grid groups={groups} render={render} />
      {hint && <p className='text-muted-foreground text-xs'>{hint}</p>}
    </div>
  )
}

function Grid({ groups, render }: { groups: MenuGroup[]; render: (key: string) => React.ReactNode }) {
  if (groups.length === 1) {
    const [group] = groups
    return (
      <div className='grid gap-3 sm:grid-cols-2'>
        {group.options.map((o) => (
          <div key={o.id} className='flex items-center gap-3'>
            {/* Not truncate: with Label's leading-none its overflow-hidden
                cuts the tail off an Arabic letter */}
            <Label className='text-muted-foreground w-24 shrink-0 leading-normal font-normal'>{o.label}</Label>
            <div className='min-w-0 flex-1'>{render(optionSetKey([o.id]))}</div>
          </div>
        ))}
      </div>
    )
  }

  if (groups.length === 2) {
    const [rows, cols] = groups
    return (
      <div className='overflow-x-auto'>
        <Table>
          <TableHeader>
            <TableRow className='hover:bg-transparent'>
              <TableHead className='w-28'>{rows.label}</TableHead>
              {cols.options.map((c) => (
                <TableHead key={c.id} className='min-w-44'>
                  {c.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.options.map((r) => (
              <TableRow key={r.id} className='hover:bg-transparent'>
                <TableCell className='text-muted-foreground font-medium'>{r.label}</TableCell>
                {cols.options.map((c) => (
                  <TableCell key={c.id}>{render(optionSetKey([r.id, c.id]))}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-2'>
      {combos(groups).map((combo) => {
        const ids = combo.map((o) => o.id)
        return (
          <div key={optionSetKey(ids)} className='flex flex-wrap items-center gap-2'>
            <div className='flex min-w-44 flex-wrap items-center gap-1'>
              {combo.map((o) => (
                <Badge key={o.id} variant='secondary' className='font-normal'>
                  {o.label}
                </Badge>
              ))}
            </div>
            <div className='min-w-48 flex-1'>{render(optionSetKey(ids))}</div>
          </div>
        )
      })}
    </div>
  )
}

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
