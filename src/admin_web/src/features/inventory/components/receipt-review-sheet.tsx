import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { type SupplierView } from '@ninja/api/finance'
import { type ReceiptProposal, type StockItemView } from '@ninja/api/inventory'
import { bestMatch } from '@/lib/fuzzy'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { Combobox } from '@/components/combobox'
import { EntitySheet } from '@/components/entity-sheet'
import { fromLocalizedValue, isBlank } from '@/components/localized-input'
import { type Amounts, type Line, reprice } from '../lines'
import { isReviewLineReady, matchedItem, type ReviewLine, toReceiveLine, toReviewLines } from '../receipt-scan'
import { useInventoryActions } from '../use-inventory-actions'
import { useLastCosts } from '../use-last-costs'
import { ReviewLineCard } from './receipt-review-sheet-parts'

type ReviewResult = {
  supplierId: string | null
  invoiceRef: string
  lines: Line[]
}

type ReceiptReviewSheetProps = {
  proposal: ReceiptProposal
  items: StockItemView[]
  suppliers: SupplierView[]
  onOpenChange: (open: boolean) => void
  /** The reviewed lines, every one pointing at an existing stock item */
  onConfirm: (result: ReviewResult) => void
}

/**
 * What the assistant read, laid out for checking line by line: match each
 * line to a stock item (its guess first, the look-alikes next) or create
 * the item it proposed, correct the numbers, untick what is not stock.
 * Confirming creates the new items one by one and hands the lines to the
 * receive form; nothing is posted until the user presses Receive there.
 */
export function ReceiptReviewSheet({ proposal, items, suppliers, onOpenChange, onConfirm }: ReceiptReviewSheetProps) {
  const t = useT()
  const localized = useLocalized()
  const { createItem } = useInventoryActions()
  const itemById = new Map(items.map((item) => [String(item.id), item]))
  const lastCosts = useLastCosts()

  const matchedSupplier = bestMatch(proposal.supplier, suppliers, (s) => s.name)
  const [supplierId, setSupplierId] = useState<string | null>(matchedSupplier ? String(matchedSupplier.id) : null)
  const [invoiceRef, setInvoiceRef] = useState(proposal.invoiceRef ?? '')
  const [lines, setLines] = useState<ReviewLine[]>(() => toReviewLines(proposal))
  const [creating, setCreating] = useState<{
    done: number
    total: number
  } | null>(null)

  const updateLine = (key: number, patch: Partial<ReviewLine>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const updateAmounts = (key: number, patch: Partial<Amounts>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...reprice(line, patch) } : line)))

  const included = lines.filter((line) => line.include)
  const computedTotal = included.reduce((sum, line) => sum + (parseFloat(line.total) || 0), 0)
  const printedTotal = proposal.printedTotal != null ? toNumber(proposal.printedTotal) : null
  const totalsDiffer = printedTotal != null && Math.abs(printedTotal - computedTotal) > 0.05
  const allReady = included.every(isReviewLineReady)

  const confirm = async () => {
    if (included.length === 0) {
      toast.error(t('noLinesSelected'))
      return
    }
    if (!allReady) {
      toast.error(t('lineNeedsItem'))
      return
    }

    // New items are created one at a time; a line that got its id keeps it,
    // so a retry after a failure never creates the same item twice
    const toCreate = included.filter((line) => !line.stockItemId && line.newItem && line.createdId == null)
    const ids = new Map<number, number>()
    for (const line of included) {
      if (line.stockItemId) ids.set(line.key, Number(line.stockItemId))
      else if (line.createdId != null) ids.set(line.key, line.createdId)
    }

    setCreating({ done: 0, total: toCreate.length })
    try {
      for (const [index, line] of toCreate.entries()) {
        const draft = line.newItem!
        const packSize = parseFloat(draft.packSize)
        const created = await createItem({
          name: fromLocalizedValue(draft.name),
          unit: draft.unit,
          packSize: packSize > 0 ? packSize : null,
          packName: packSize > 0 && !isBlank(draft.packName) ? fromLocalizedValue(draft.packName) : null,
          autoSoldOut: false,
        })
        const id = toNumber(created.id)
        ids.set(line.key, id)
        updateLine(line.key, {
          createdId: id,
          stockItemId: String(id),
          newItem: null,
        })
        setCreating({ done: index + 1, total: toCreate.length })
        toast.success(
          t('itemCreatedFromReceipt', {
            name: localized(fromLocalizedValue(draft.name)),
          })
        )
      }
    } catch {
      // toasted by useInventoryActions; the sheet stays open for a retry
      setCreating(null)
      return
    }
    setCreating(null)

    onConfirm({
      supplierId,
      invoiceRef: invoiceRef.trim(),
      lines: included.map((line) => toReceiveLine(line, ids.get(line.key)!)),
    })
  }

  return (
    <EntitySheet
      open
      onOpenChange={onOpenChange}
      title={t('reviewScan')}
      size='wide'
      footerNote={
        <span className='tabular-nums'>
          {t('grandTotal')} {formatEgp(computedTotal)}
        </span>
      }
      actions={
        <>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)} disabled={creating != null}>
            {t('cancel')}
          </Button>
          <Button type='button' onClick={confirm} disabled={creating != null || included.length === 0 || !allReady}>
            {creating && <Spinner />}
            {creating ? t('creatingItems', creating) : t('addScannedLines', { count: included.length })}
          </Button>
        </>
      }
    >
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='space-y-2'>
          <Label>{t('supplier')}</Label>
          <Combobox
            value={supplierId}
            onChange={setSupplierId}
            options={suppliers.map((s) => ({
              value: String(s.id),
              label: s.name,
              hint: s.phone ?? undefined,
            }))}
            placeholder={t('noSupplier')}
            clearLabel={t('noSupplier')}
          />
          {proposal.supplier && (
            <p className='text-muted-foreground text-xs'>
              {t('onTheReceipt', { text: proposal.supplier })}
              {!matchedSupplier && ` — ${t('supplierNotFound')}`}
            </p>
          )}
        </div>
        <div className='space-y-2'>
          <Label htmlFor='scan-invoiceRef'>{t('invoiceRef')}</Label>
          <Input id='scan-invoiceRef' value={invoiceRef} onChange={(e) => setInvoiceRef(e.target.value)} />
          {proposal.date && (
            <p className='text-muted-foreground text-xs'>{t('onTheReceipt', { text: proposal.date })}</p>
          )}
        </div>
      </div>

      {(proposal.warnings.length > 0 || proposal.notes) && (
        <Alert>
          <AlertTriangle />
          <AlertTitle>{t('toastWarning')}</AlertTitle>
          <AlertDescription>
            <ul className='list-disc space-y-0.5 ps-4'>
              {proposal.notes && <li>{proposal.notes}</li>}
              {proposal.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className='space-y-3'>
        {lines.map((line) => (
          <ReviewLineCard
            key={line.key}
            line={line}
            item={matchedItem(line, itemById)}
            items={items}
            itemById={itemById}
            lastCost={line.stockItemId ? (lastCosts.get(toNumber(line.stockItemId)) ?? null) : null}
            onChange={(patch) => updateLine(line.key, patch)}
            onAmounts={(patch) => updateAmounts(line.key, patch)}
          />
        ))}
      </div>

      <div className='space-y-1 rounded-lg border px-3 py-2'>
        <div className='flex items-center justify-between'>
          <span className='text-sm font-medium'>{t('grandTotal')}</span>
          <span className='font-semibold tabular-nums'>{formatEgp(computedTotal)}</span>
        </div>
        {printedTotal != null && (
          <div
            className={cn(
              'flex items-center justify-between text-xs',
              totalsDiffer ? 'text-warning' : 'text-muted-foreground'
            )}
          >
            <span>{t('printedTotal')}</span>
            <span className='tabular-nums'>{formatEgp(printedTotal)}</span>
          </div>
        )}
        {totalsDiffer && (
          <p className='text-warning text-xs'>
            {t('totalsDiffer', {
              computed: formatEgp(computedTotal),
              printed: formatEgp(printedTotal),
            })}
          </p>
        )}
      </div>
    </EntitySheet>
  )
}
