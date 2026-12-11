import { useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowLeftRight,
  MoreHorizontal,
  PackagePlus,
  Pencil,
  Trash2,
} from 'lucide-react'
import { type StockItemView, type StockLevelView } from '@ninja/api/inventory'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ninja/ui/dropdown-menu'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { formatQuantity, packsOf, unitLabel } from '../format'
import { StockAlert } from '../stock-parts'
import { daysLeft } from '../stock-sort'
import { useInventoryActions } from '../use-inventory-actions'
import { CostPopover } from './cost-popover'
import { DaysLeft } from './days-left'
import { ReorderLevelPopover } from './reorder-level-popover'
import { ReplaceStockItemDialog } from './replace-stock-item-dialog'
import { StockItemDialog } from './stock-item-dialog'
import { CostHistory, Movements, QuickFix, UsedBy } from './stock-item-panel-parts'
import { SwapBack } from './swap-back'

type StockItemPanelProps = {
  level: StockLevelView
  onBack: () => void
  /** Receive a delivery, starting on this item */
  onReceive: () => void
}

/**
 * One stock item as a page: its level as the one big number, how long it
 * lasts, its reorder level editable in place and which menu items consume
 * it; then cards for the fixes a manager posts by hand (waste, a return,
 * a correction), what the branch paid for it, and what moved.
 */
export function StockItemPanel({ level, onBack, onReceive }: StockItemPanelProps) {
  const t = useT()
  const localized = useLocalized()
  const { updateItem, deleteItem, isDeletingItem, isPending } = useInventoryActions()
  const [deleteOpen, setDeleteOpen] = useState(false)
  // Made by mistake: never came in, in no recipe. Anything else is retired, not deleted
  const deletable =
    level.neverStocked === true && toNumber(level.usedInRecipes ?? 0) === 0 && toNumber(level.onHand) === 0
  const [editOpen, setEditOpen] = useState(false)
  const [retireOpen, setRetireOpen] = useState(false)
  const [replaceOpen, setReplaceOpen] = useState(false)

  const packs = packsOf(level.onHand, level.packSize)
  const stockItemId = toNumber(level.stockItemId)
  const days = level.isActive ? daysLeft(level) : null

  // StockItemDialog edits the global item; the level carries the same fields
  const asItem: StockItemView = {
    id: stockItemId,
    name: level.name,
    unit: level.unit,
    packSize: level.packSize,
    packName: level.packName,
    autoSoldOut: level.autoSoldOut,
    isActive: level.isActive,
  }

  const setActive = async (isActive: boolean) => {
    try {
      await updateItem(stockItemId, { ...asItem, isActive })
      setRetireOpen(false)
    } catch {
      // toasted by useInventoryActions
    }
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto'>
      <div className='flex flex-none items-center justify-between gap-2'>
        <div className='flex min-w-0 items-center gap-3'>
          <Button size='icon' variant='ghost' className='-ms-2' onClick={onBack} aria-label={t('backToStock')}>
            <ArrowLeft className='rtl:rotate-180' />
          </Button>
          <div className='min-w-0'>
            <div className='flex min-w-0 items-center gap-2'>
              <h1 className='truncate text-lg font-semibold tracking-tight'>{localized(level.name)}</h1>
              {level.autoSoldOut && <Badge variant='secondary'>{t('autoSoldOut')}</Badge>}
              {!level.isActive && <Badge variant='outline'>{t('retired')}</Badge>}
            </div>
            <p className='text-muted-foreground truncate text-xs'>
              {unitLabel(level.unit, t)}
              {level.packSize != null && toNumber(level.packSize) > 0 && (
                <>
                  {' · '}
                  {t('packOf', {
                    packSize: String(toNumber(level.packSize)),
                    unit: unitLabel(level.unit, t),
                    packName: localized(level.packName) || t('pack'),
                  })}
                </>
              )}
            </p>
          </div>
        </div>
        <div className='flex flex-none items-center gap-2'>
          {!level.isActive && <SwapBack stockItemId={stockItemId} />}
          {!level.isActive && (
            <Button onClick={() => setActive(true)} disabled={isPending}>
              {isPending ? <Spinner /> : <ArchiveRestore />}
              {t('restoreItem')}
            </Button>
          )}
          {level.isActive && (
            <Button size='sm' onClick={onReceive}>
              <PackagePlus />
              {t('receiveStock')}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size='icon' variant='outline' className='size-9' aria-label={t('actions')}>
                <MoreHorizontal className='h-4 w-4' />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className='h-4 w-4' />
                {t('editStockItem')}
              </DropdownMenuItem>
              {level.isActive && (
                <>
                  <DropdownMenuItem onClick={() => setReplaceOpen(true)}>
                    <ArrowLeftRight className='h-4 w-4' />
                    {t('useAnotherItem')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant='destructive' onClick={() => setRetireOpen(true)}>
                    <Archive className='h-4 w-4' />
                    {t('retireItem')}
                  </DropdownMenuItem>
                </>
              )}
              {deletable && (
                <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
                  <Trash2 className='h-4 w-4' />
                  {t('deleteStockItem')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* The level */}
      <section className='flex-none space-y-1'>
        <div className='text-muted-foreground text-xs font-medium'>{t('onHand')}</div>
        <div className={cn('text-4xl font-semibold tracking-tight tabular-nums', level.isLow && 'text-destructive')}>
          {formatQuantity(level.onHand, level.unit, t)}
          {level.isLow && (
            <Badge variant='danger' className='ms-3 align-middle'>
              {t('lowBadge')}
            </Badge>
          )}
        </div>
        <div className='text-muted-foreground flex flex-wrap items-center gap-x-1 text-sm'>
          {packs !== null && (
            <>
              <span className='tabular-nums'>
                {t('approxPacks', {
                  packs,
                  packName: localized(level.packName) || t('pack'),
                })}
              </span>
              <span>·</span>
            </>
          )}
          <ReorderLevelPopover level={level} />
          <span>·</span>
          <CostPopover level={level} />
          <span>·</span>
          <span className='tabular-nums'>{t('worthLine', { value: formatEgp(level.value) })}</span>
        </div>
        {days !== null && (
          <div className='flex flex-wrap items-center gap-x-1 text-sm'>
            <DaysLeft days={days} left />
            <span className='text-muted-foreground'>·</span>
            <span className='text-muted-foreground tabular-nums'>
              {t('dailyUseLine', {
                quantity: formatQuantity(level.dailyUse, level.unit, t),
              })}
            </span>
          </div>
        )}
        <StockAlert level={level} />
        <UsedBy stockItemId={stockItemId} />
      </section>

      {/* The fixes and what was paid on one side, the ledger on the other */}
      <div className='grid flex-none items-start gap-4 lg:grid-cols-2'>
        <div className='space-y-4 empty:hidden'>
          {level.isActive && <QuickFix key={stockItemId} level={level} />}
          <CostHistory stockItemId={stockItemId} unit={level.unit} />
        </div>
        <Movements stockItemId={stockItemId} />
      </div>

      <StockItemDialog open={editOpen} onOpenChange={setEditOpen} item={asItem} />
      <ReplaceStockItemDialog level={level} open={replaceOpen} onOpenChange={setReplaceOpen} />

      <ConfirmDialog
        open={retireOpen}
        onOpenChange={setRetireOpen}
        destructive
        title={t('retireItemQuestion', { name: localized(level.name) })}
        desc={t('retireItemDescription')}
        confirmText={t('retireItem')}
        isLoading={isPending}
        handleConfirm={() => setActive(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        destructive
        title={t('deleteStockItemQuestion', { name: localized(level.name) })}
        desc={t('deleteStockItemDescription')}
        confirmText={t('deleteStockItem')}
        isLoading={isDeletingItem}
        handleConfirm={() =>
          deleteItem(stockItemId)
            .then(() => {
              setDeleteOpen(false)
              onBack()
            })
            .catch(() => {
              // toasted by useInventoryActions
            })
        }
      />
    </div>
  )
}
