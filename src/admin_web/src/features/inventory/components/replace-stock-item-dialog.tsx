import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { type StockLevelView } from '@ninja/api/inventory'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { Combobox } from '@/components/combobox'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { unitLabel } from '../format'
import { stockLevelsQueryOptions, toStockItemOptions } from '../queries'
import { useInventoryActions } from '../use-inventory-actions'
import { UsedBy } from './stock-item-panel-parts'

type ReplaceStockItemDialogProps = {
  level: StockLevelView
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Another stock item takes this one's place in every recipe (a new brand, another supplier): the
 * same amounts and choices, so only an item counted in the same unit is offered. This one then
 * retires; the server keeps it when a recipe already takes the new item and has to be fixed by hand.
 */
export function ReplaceStockItemDialog({ level, open, onOpenChange }: ReplaceStockItemDialogProps) {
  const t = useT()
  const localized = useLocalized()
  const { replaceItem, isPending } = useInventoryActions()
  const { data: levels = [] } = useQuery({ ...stockLevelsQueryOptions(), enabled: open })
  const [replacementId, setReplacementId] = useState<string | null>(null)

  const stockItemId = toNumber(level.stockItemId)
  const unit = level.unit.toLowerCase()
  const candidates = levels.filter(
    (l) => l.isActive && toNumber(l.stockItemId) !== stockItemId && l.unit.toLowerCase() === unit
  )
  const unitName = unitLabel(level.unit, t)

  const close = (next: boolean) => {
    if (!next) setReplacementId(null)
    onOpenChange(next)
  }

  const confirm = async () => {
    if (!replacementId) return
    try {
      await replaceItem(stockItemId, Number(replacementId))
      close(false)
    } catch {
      // toasted by useInventoryActions
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={t('useAnotherItemQuestion', { name: localized(level.name) })}
      desc={t('useAnotherItemDescription')}
      confirmText={t('useInstead')}
      isLoading={isPending}
      disabled={!replacementId}
      handleConfirm={confirm}
    >
      <div className='space-y-3'>
        {candidates.length === 0 && levels.length > 0 ? (
          <p className='text-muted-foreground text-sm'>{t('noOtherItemCountedIn', { unit: unitName })}</p>
        ) : (
          <Combobox
            value={replacementId}
            onChange={setReplacementId}
            options={toStockItemOptions(candidates, localized, t)}
            placeholder={t('pickItemCountedIn', { unit: unitName })}
          />
        )}
        <UsedBy stockItemId={stockItemId} />
      </div>
    </ConfirmDialog>
  )
}
