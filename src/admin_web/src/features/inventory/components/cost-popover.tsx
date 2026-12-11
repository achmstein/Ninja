import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { type StockLevelView } from '@ninja/api/inventory'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/spinner'
import { unitLabel } from '../format'
import { useInventoryActions } from '../use-inventory-actions'

/**
 * The average cost as a line you click to put right: an opening price
 * keyed wrong, or an average an old mistake left behind. It asks why,
 * and the ledger keeps the answer.
 */
export function CostPopover({ level }: { level: StockLevelView }) {
  const t = useT()
  const { setCost, isSettingCost } = useInventoryActions()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')

  const parsed = parseFloat(value)
  const valid = parsed >= 0 && reason.trim() !== ''

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setValue(String(toNumber(level.avgUnitCost)))
          setReason('')
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant='ghost'
          size='sm'
          className='text-muted-foreground hover:text-foreground h-7 gap-1.5 px-1.5 font-normal tabular-nums'
          onClick={(e) => e.stopPropagation()}
          aria-label={t('correctCost')}
        >
          {t('avgCostLine', { cost: formatEgp(level.avgUnitCost) })}
          <Pencil className='h-3 w-3' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-72 space-y-3' align='start' onClick={(e) => e.stopPropagation()}>
        <form
          className='space-y-3'
          onSubmit={async (e) => {
            e.preventDefault()
            if (!valid) return
            try {
              await setCost(toNumber(level.stockItemId), parsed, reason.trim())
              setOpen(false)
            } catch {
              // toasted by useInventoryActions
            }
          }}
        >
          <div className='space-y-2'>
            <Label htmlFor={`cost-${level.stockItemId}`}>{t('costPerUnit', { unit: unitLabel(level.unit, t) })}</Label>
            <Input
              id={`cost-${level.stockItemId}`}
              type='number'
              min='0'
              step='any'
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor={`cost-reason-${level.stockItemId}`}>{t('costReason')}</Label>
            <Input
              id={`cost-reason-${level.stockItemId}`}
              value={reason}
              maxLength={200}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <p className='text-muted-foreground text-xs'>{t('costCorrectionHint')}</p>
          <div className='flex justify-end'>
            <Button type='submit' size='sm' disabled={!valid || isSettingCost}>
              {isSettingCost && <Spinner />}
              {t('save')}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
