import { useState, type ReactNode } from 'react'
import { Trash2, Undo2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { EntitySheet } from '@/components/entity-sheet'
import { When } from '@/components/when'

export type DeletedRow = {
  id: number
  name: string
  /** A line under the name: its category, its code */
  detail?: ReactNode
  picture?: string | null
  deletedAt?: string | Date | null
  deletedBy?: string | null
}

type DeletedListSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  rows: DeletedRow[]
  isLoading?: boolean
  isActing?: boolean
  onRestore: (row: DeletedRow) => void
  /** Leave out where a thing is never removed for good */
  onPurge?: (row: DeletedRow) => void
  /** Every row removed for good, one after the other; asked once first */
  onEmpty?: (rows: DeletedRow[]) => Promise<void>
}

/**
 * What was deleted, kept until someone removes it for good: each row is put
 * back as it was with Restore. Every list that deletes uses this one sheet,
 * so "deleted" means the same thing everywhere.
 */
export function DeletedListSheet({
  open,
  onOpenChange,
  title,
  rows,
  isLoading,
  isActing,
  onRestore,
  onPurge,
  onEmpty,
}: DeletedListSheetProps) {
  const t = useT()
  const [purging, setPurging] = useState<DeletedRow | null>(null)
  const [emptying, setEmptying] = useState<'ask' | 'busy' | null>(null)

  return (
    <>
      <EntitySheet
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        subtitle={t('deletedListHint')}
        actions={
          onEmpty && rows.length > 1 ? (
            <Button
              variant='ghost'
              className='text-destructive hover:text-destructive'
              disabled={isActing || emptying === 'busy'}
              onClick={() => setEmptying('ask')}
            >
              <Trash2 />
              {t('emptyDeletedList')}
            </Button>
          ) : undefined
        }
      >
        {isLoading ? (
          <div className='space-y-3'>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className='h-12 w-full' />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Trash2} title={t('nothingDeleted')} />
        ) : (
          <div>
            {rows.map((row) => (
              <div key={row.id} className='flex items-center gap-3 border-b py-2.5 last:border-b-0'>
                {row.picture && <img src={row.picture} alt='' className='size-10 shrink-0 rounded-md object-cover' />}
                <div className='min-w-0 flex-1'>
                  <div className='truncate text-sm font-medium'>{row.name}</div>
                  <div className='text-muted-foreground truncate text-xs'>
                    {row.detail}
                    {row.detail && (row.deletedAt || row.deletedBy) ? ' · ' : ''}
                    {row.deletedAt && <When value={row.deletedAt} />}
                    {row.deletedBy ? ` · ${row.deletedBy}` : ''}
                  </div>
                </div>
                <Button variant='outline' size='sm' disabled={isActing} onClick={() => onRestore(row)}>
                  <Undo2 />
                  {t('restore')}
                </Button>
                {onPurge && (
                  <Button
                    variant='ghost'
                    size='icon'
                    className='text-muted-foreground hover:text-destructive size-8'
                    aria-label={t('deleteForGood')}
                    disabled={isActing}
                    onClick={() => setPurging(row)}
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </EntitySheet>

      <ConfirmDialog
        open={purging !== null}
        onOpenChange={(next) => !next && setPurging(null)}
        title={t('deleteForGoodQuestion', { name: purging?.name ?? '' })}
        desc={t('cannotBeUndone')}
        confirmText={t('deleteForGood')}
        destructive
        handleConfirm={() => {
          if (purging) onPurge?.(purging)
          setPurging(null)
        }}
      />

      <ConfirmDialog
        open={emptying !== null}
        onOpenChange={(next) => !next && emptying !== 'busy' && setEmptying(null)}
        title={t('emptyDeletedListQuestion', { count: rows.length })}
        desc={t('cannotBeUndone')}
        confirmText={t('emptyDeletedList')}
        destructive
        isLoading={emptying === 'busy'}
        handleConfirm={async () => {
          setEmptying('busy')
          try {
            await onEmpty?.(rows)
          } finally {
            setEmptying(null)
          }
        }}
      />
    </>
  )
}
