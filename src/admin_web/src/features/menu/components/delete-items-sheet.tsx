import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { SearchX, Trash2 } from 'lucide-react'
import { type CatalogItemDto } from '@ninja/api/catalog'
import { Checkbox } from '@ninja/ui/checkbox'
import { Input } from '@ninja/ui/input'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { EntitySheet } from '@/components/entity-sheet'
import { deleteItem, restoreItem } from '../api/mutations'
import { getDeletedItemsQueryKey } from '../api/queries'
import { ITEMS_KEY } from '../index-model'

/**
 * Many items off the menu at once: picked by category, asked once, moved
 * to the Deleted list together. The toast brings the same ones back, and
 * each can still be restored from the Deleted list on its own.
 */
export function DeleteItemsSheet({
  items,
  onOpenChange,
}: {
  items: CatalogItemDto[]
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [filter, setFilter] = useState('')
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)

  const groups = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    const shown = needle
      ? items.filter((item) => `${item.name?.en ?? ''} ${item.name?.ar ?? ''}`.toLowerCase().includes(needle))
      : items
    const byCategory = new Map<string, CatalogItemDto[]>()
    for (const item of shown) {
      const key = localized(item.catalogTypeName) || '—'
      byCategory.set(key, [...(byCategory.get(key) ?? []), item])
    }
    return [...byCategory.entries()]
  }, [items, filter, localized])

  const toggle = (ids: number[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ITEMS_KEY })
    queryClient.invalidateQueries({ queryKey: getDeletedItemsQueryKey() })
  }

  // One at a time, so one the server refuses does not stop the rest
  const each = async (ids: number[], call: (id: number) => Promise<unknown>) => {
    const done: number[] = []
    for (const id of ids) {
      try {
        await call(id)
        done.push(id)
      } catch {
        // counted below
      }
    }
    return done
  }

  const deletePicked = async () => {
    const ids = [...selected]
    setBusy(true)
    const done = await each(ids, (id) => deleteItem({ path: { id }, throwOnError: true }))
    setBusy(false)
    setAsking(false)
    refresh()
    const bringBack = async () => {
      const back = await each(done, (id) => restoreItem({ path: { id }, throwOnError: true }))
      refresh()
      toast.success(t('deleteManyRestored', { count: back.length }))
    }
    const message =
      done.length === ids.length
        ? t('deleteManyDone', { count: done.length })
        : t('deleteManyPartly', { count: done.length, total: ids.length })
    const show = done.length === ids.length ? toast.success : toast.warning
    show(
      message,
      done.length > 0 ? { action: { label: t('undo'), onClick: () => void bringBack() }, duration: 12000 } : undefined
    )
    if (done.length > 0) onOpenChange(false)
  }

  return (
    <EntitySheet
      open
      onOpenChange={(open) => !busy && onOpenChange(open)}
      title={t('deleteManyItems')}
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
            disabled={selected.size === 0}
            onClick={() => setSelected(new Set())}
          >
            {t('clearSelection')}
          </Button>
        </div>
      }
      footerNote={<span className='tabular-nums'>{t('itemsPicked', { count: selected.size })}</span>}
      actions={
        <Button
          type='button'
          variant='destructive'
          disabled={selected.size === 0 || busy}
          onClick={() => setAsking(true)}
        >
          {busy ? <Spinner /> : <Trash2 />}
          {t('deleteManyPicked', { count: selected.size })}
        </Button>
      }
    >
      {groups.length === 0 ? (
        <EmptyState compact icon={SearchX} title={t('noItemsFound')} />
      ) : (
        groups.map(([category, list]) => {
          const ids = list.map((i) => toNumber(i.id))
          const all = ids.every((id) => selected.has(id))
          return (
            <section key={category} className='mb-4'>
              <label className='text-muted-foreground mb-1 flex items-center gap-2 text-xs font-medium'>
                <Checkbox checked={all} onCheckedChange={(on) => toggle(ids, on === true)} />
                {category}
              </label>
              <ul>
                {list.map((item) => {
                  const id = toNumber(item.id)
                  return (
                    <li key={id}>
                      <label className='hover:bg-muted/50 flex items-center gap-3 rounded-md px-1 py-1.5 text-sm'>
                        <Checkbox checked={selected.has(id)} onCheckedChange={(on) => toggle([id], on === true)} />
                        <span className='min-w-0 flex-1 truncate'>{localized(item.name)}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })
      )}
      <ConfirmDialog
        open={asking}
        onOpenChange={(open) => !busy && setAsking(open)}
        destructive
        title={t('deleteManyQuestion', { count: selected.size })}
        desc={t('deleteManyConsequence')}
        confirmText={t('deleteManyPicked', { count: selected.size })}
        isLoading={busy}
        handleConfirm={() => void deletePicked()}
      />
    </EntitySheet>
  )
}
