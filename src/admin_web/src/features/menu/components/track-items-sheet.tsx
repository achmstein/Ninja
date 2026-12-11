import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, Package, SearchX } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { type CatalogItemDto } from '@ninja/api/catalog'
import { type RecipesProposal } from '@ninja/api/inventory'
import { Checkbox } from '@ninja/ui/checkbox'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useContentLanguages } from '@/lib/content-languages'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { AiButton } from '@/components/ai-button'
import { EmptyState } from '@/components/empty-state'
import { EntitySheet } from '@/components/entity-sheet'
import { assistErrorMessage, assistRetryAfter, useAiAvailable } from '@/features/assistant/public'
import { stockItemsQueryOptions } from '@/features/inventory/public'
import { deleteStockItem, proposeRecipesMutation, removeRecipe, trackByUnitMutation } from '../api/mutations'
import {
  getRecipeCostsQueryKey,
  getRecipesQueryKey,
  getStockItemsQueryKey,
  getStockLevelsQueryKey,
} from '../api/queries'
import { PROPOSE_BATCH, toMenuItemToTrack } from '../track-items'
import { RecipeReviewSheet } from './recipe-review-sheet'

type TrackItemsSheetProps = {
  /** Menu items the storeroom does not track yet, in menu order */
  untracked: CatalogItemDto[]
  onOpenChange: (open: boolean) => void
}

/**
 * Start tracking many menu items at once. Pick them, then either sell
 * them as units — each becomes a stock item of its own, no assistant
 * needed — or ask the assistant to propose a recipe for each, which opens
 * the review sheet. A long pick goes up in batches.
 */
export function TrackItemsSheet({ untracked, onOpenChange }: TrackItemsSheetProps) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const assistAvailable = useAiAvailable()
  const shelf = useQuery(stockItemsQueryOptions())

  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [filter, setFilter] = useState('')
  const [progress, setProgress] = useState<{
    done: number
    total: number
  } | null>(null)
  const [proposals, setProposals] = useState<RecipesProposal[] | null>(null)

  const trackByUnit = useMutation(trackByUnitMutation())
  const propose = useMutation(proposeRecipesMutation())
  const languages = useContentLanguages()

  const groups = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    const shown = needle
      ? untracked.filter((item) => `${item.name?.en ?? ''} ${item.name?.ar ?? ''}`.toLowerCase().includes(needle))
      : untracked
    const byCategory = new Map<string, CatalogItemDto[]>()
    for (const item of shown) {
      const key = localized(item.catalogTypeName) || '—'
      byCategory.set(key, [...(byCategory.get(key) ?? []), item])
    }
    return [...byCategory.entries()]
  }, [untracked, filter, localized])

  const toggle = (id: number, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  const toggleMany = (ids: number[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })

  const picked = untracked.filter((item) => selected.has(toNumber(item.id)))
  const busy = progress !== null

  const finish = () => {
    queryClient.invalidateQueries({ queryKey: getRecipesQueryKey() })
    queryClient.invalidateQueries({ queryKey: getRecipeCostsQueryKey() })
    queryClient.invalidateQueries({ queryKey: getStockItemsQueryKey() })
    queryClient.invalidateQueries({ queryKey: getStockLevelsQueryKey() })
  }

  // The whole batch taken back in one go: each item stops being tracked and the stock item made
  // for it goes, unless it has moved since (a sale, a count), in which case it is left as it is
  const undoUnits = async (made: { catalogItemId: number; stockItemId: number }[]) => {
    let undone = 0
    for (const { catalogItemId, stockItemId } of made) {
      try {
        await removeRecipe({ path: { catalogItemId }, throwOnError: true })
        undone++
        if (stockItemId > 0) await deleteStockItem({ path: { id: stockItemId }, throwOnError: true })
      } catch {
        // Kept: it has history by now, or was changed by hand in the meantime
      }
    }
    finish()
    if (undone === made.length) toast.success(t('trackingUndone', { count: undone }))
    else toast.error(t('trackingPartlyUndone', { count: undone, total: made.length }))
  }

  // Each picked item becomes a pcs stock item named after it, one per sale
  const sellAsUnits = async () => {
    if (picked.length === 0) return
    let done = 0
    const made: { catalogItemId: number; stockItemId: number }[] = []
    const undo = () => ({ action: { label: t('undo'), onClick: () => void undoUnits(made) } })
    setProgress({ done, total: picked.length })
    try {
      for (const item of picked) {
        const created = await trackByUnit.mutateAsync({
          body: {
            catalogItemId: toNumber(item.id),
            name: { en: item.name?.en ?? null, ar: item.name?.ar ?? null },
          },
          headers: { 'x-requestid': uuidv4() },
        })
        made.push({ catalogItemId: toNumber(item.id), stockItemId: toNumber(created.id) })
        setProgress({ done: ++done, total: picked.length })
        setSelected((prev) => {
          const next = new Set(prev)
          next.delete(toNumber(item.id))
          return next
        })
      }
      toast.success(t('trackedAsUnits', { count: done }), undo())
      finish()
      onOpenChange(false)
    } catch {
      // What went through before the failure can still be taken back
      toast.error(t('failedToTrack'), made.length > 0 ? undo() : undefined)
      finish()
    } finally {
      setProgress(null)
    }
  }

  // The assistant proposes a recipe per item, in batches the endpoint accepts
  const proposeRecipes = async () => {
    if (picked.length === 0) return
    const batches: CatalogItemDto[][] = []
    for (let i = 0; i < picked.length; i += PROPOSE_BATCH) {
      batches.push(picked.slice(i, i + PROPOSE_BATCH))
    }
    setProgress({ done: 0, total: batches.length })
    const answers: RecipesProposal[] = []
    try {
      for (const [index, batch] of batches.entries()) {
        const body = {
          items: batch.map((item) => toMenuItemToTrack(item)),
          languages,
        }
        // A busy assistant says how long to wait: wait and send the batch again, twice at most
        for (let attempt = 0; ; attempt++) {
          try {
            answers.push(
              await propose.mutateAsync({
                body,
              })
            )
            break
          } catch (error) {
            const wait = assistRetryAfter(error)
            // A wait of more than a couple of minutes is a spent allowance, not a busy minute: stop and say so
            if (wait == null || wait > 120 || attempt === 2) throw error
            await new Promise((resolve) => setTimeout(resolve, Math.min(wait, 60) * 1000))
          }
        }
        setProgress({ done: index + 1, total: batches.length })
      }
      setProposals(answers)
    } catch (error) {
      toast.error(assistErrorMessage(error))
      // What came back before the failure is still worth reviewing
      if (answers.length > 0) setProposals(answers)
    } finally {
      setProgress(null)
    }
  }

  if (proposals) {
    return (
      <RecipeReviewSheet
        proposals={proposals}
        items={picked}
        shelf={shelf.data ?? []}
        onOpenChange={(open) => {
          if (!open) {
            finish()
            onOpenChange(false)
          }
        }}
        onBack={() => setProposals(null)}
      />
    )
  }

  return (
    <EntitySheet
      open
      onOpenChange={(open) => !busy && onOpenChange(open)}
      title={t('trackItems')}
      toolbar={
        <div className='flex items-center gap-2 border-b px-4 py-2'>
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('searchItemsPlaceholder')}
            className='h-9'
          />
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() =>
              toggleMany(
                groups.flatMap(([, items]) => items.map((i) => toNumber(i.id))),
                true
              )
            }
          >
            {t('selectAll')}
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={selected.size === 0}
            onClick={() => setSelected(new Set())}
          >
            {t('clearSelection')}
          </Button>
        </div>
      }
      footerNote={
        <span className='tabular-nums'>
          {progress
            ? t('trackingProgress', {
                done: progress.done,
                total: progress.total,
              })
            : t('itemsPicked', { count: picked.length })}
        </span>
      }
      actions={
        <>
          <Button type='button' variant='outline' disabled={picked.length === 0 || busy} onClick={sellAsUnits}>
            {busy && trackByUnit.isPending ? <Spinner /> : <Package />}
            {t('sellAsUnits')}
          </Button>
          {assistAvailable && (
            <AiButton
              variant='default'
              className='h-10 has-[>svg]:px-3'
              pending={busy && propose.isPending}
              disabled={picked.length === 0 || busy}
              onClick={proposeRecipes}
            >
              {t('proposeRecipes')}
            </AiButton>
          )}
        </>
      }
    >
      {untracked.length === 0 ? (
        <EmptyState compact icon={CircleCheck} title={t('everythingTracked')} />
      ) : groups.length === 0 ? (
        <EmptyState compact icon={SearchX} title={t('noItemsFound')} />
      ) : (
        groups.map(([category, items]) => {
          const ids = items.map((i) => toNumber(i.id))
          const all = ids.every((id) => selected.has(id))
          return (
            <div key={category}>
              <Label className='flex cursor-pointer items-center gap-2 py-1 text-sm font-medium'>
                <Checkbox
                  checked={all ? true : ids.some((id) => selected.has(id)) ? 'indeterminate' : false}
                  onCheckedChange={(on) => toggleMany(ids, on === true)}
                />
                {category}
                <span className='text-muted-foreground text-xs font-normal'>{items.length}</span>
              </Label>
              <ul className='ms-6 divide-y'>
                {items.map((item) => {
                  const id = toNumber(item.id)
                  return (
                    <li key={id}>
                      <Label
                        className={cn(
                          'flex cursor-pointer items-center gap-2 py-1.5 text-sm',
                          !item.isAvailable && 'text-muted-foreground'
                        )}
                      >
                        <Checkbox checked={selected.has(id)} onCheckedChange={(on) => toggle(id, on === true)} />
                        <span className='min-w-0 flex-1 truncate'>{localized(item.name) || '—'}</span>
                      </Label>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })
      )}
    </EntitySheet>
  )
}
