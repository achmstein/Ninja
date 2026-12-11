import { ConfirmDialog } from '@/components/confirm-dialog'
import { CategoryDialog } from './components/category-dialog'
import { DeleteItemsSheet } from './components/delete-items-sheet'
import { DeletedItemsSheet } from './components/deleted-items-sheet'
import { ItemSheet } from './components/item-sheet'
import { MenuReviewSheet } from './components/menu-review-sheet'
import { TrackItemsSheet } from './components/track-items-sheet'
import type { useMenuManagement } from './use-menu-management'

type F = { f: Omit<ReturnType<typeof useMenuManagement>, 'scanInputRef'> }

/** The item sheet, the scanned menu's review, and the category and delete dialogs the page opens */
export function MenuSheets({ f }: F) {
  return (
    <>
      <ItemSheet
        state={f.sheet}
        items={f.items}
        categories={f.orderedCategories}
        onStateChange={f.setSheet}
        onDelete={f.setDeleteItem}
      />

      {f.trackOpen && <TrackItemsSheet untracked={f.untracked} onOpenChange={f.setTrackOpen} />}

      {f.deletedOpen && <DeletedItemsSheet onOpenChange={f.setDeletedOpen} />}
      {f.deleteManyOpen && <DeleteItemsSheet items={f.items} onOpenChange={f.setDeleteManyOpen} />}

      <ConfirmDialog
        open={f.undoScanOpen}
        onOpenChange={f.setUndoScanOpen}
        title={f.t('undoLastScanQuestion')}
        desc={f.t('undoLastScanConsequence', { count: Number(f.scanUndo.last?.itemsLeft ?? 0) })}
        destructive
        confirmText={f.t('undoLastScan')}
        isLoading={f.scanUndo.isUndoing}
        handleConfirm={() => {
          if (f.scanUndo.last?.id) f.scanUndo.undo(f.scanUndo.last.id)
          f.setUndoScanOpen(false)
        }}
      />

      {f.scan.proposal && (
        <MenuReviewSheet
          proposal={f.scan.proposal}
          categories={f.orderedCategories}
          onOpenChange={(open) => {
            if (!open) {
              f.scan.clearProposal()
              void f.scanUndo.refreshLast()
            }
          }}
          onUndo={f.scanUndo.undo}
        />
      )}

      <ConfirmDialog
        open={!!f.deleteItem}
        onOpenChange={() => f.setDeleteItem(null)}
        title={f.t('deleteItemTitle')}
        desc={`${f.t('deleteItemConfirmation', { name: f.localized(f.deleteItem?.name) })} ${f.t('keptInDeletedList')}`}
        destructive
        confirmText={f.t('delete')}
        handleConfirm={() =>
          f.deleteItem &&
          f.deleteItemMut.mutate({
            path: { id: Number(f.deleteItem.id) },
          })
        }
        isLoading={f.deleteItemMut.isPending}
      />

      <CategoryDialog
        open={f.categoryDialog !== null}
        onOpenChange={(open) => {
          if (!open) f.setCategoryDialog(null)
        }}
        category={f.categoryDialog?.category ?? null}
      />

      <ConfirmDialog
        open={f.deleteCategory !== null}
        onOpenChange={(open) => {
          if (!open) f.setDeleteCategory(null)
        }}
        destructive
        title={f.t('deleteCategoryTitle')}
        desc={f.localized(f.deleteCategory?.name)}
        confirmText={f.t('delete')}
        isLoading={f.deleteCategoryMut.isPending}
        handleConfirm={() =>
          f.deleteCategory &&
          f.deleteCategoryMut.mutate({
            path: { id: Number(f.deleteCategory.id) },
          })
        }
      />
    </>
  )
}
