import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { undoMenuImportMutation } from './api/mutations'
import {
  getDeletedItemsQueryKey,
  getLastMenuImportOptions,
  getLastMenuImportQueryKey,
  listCategoriesQueryKey,
  listItemsQueryKey,
} from './api/queries'

/**
 * Taking back a saved menu scan: everything it added that is still on the
 * menu moves to the Deleted list (each item can be restored from there),
 * and the categories it made go with them. `last` is the newest scan that
 * can still be undone, if there is one.
 */
export function useScanUndo() {
  const t = useT()
  const queryClient = useQueryClient()
  const lastQuery = useQuery(getLastMenuImportOptions())
  // Nothing to undo comes back as an empty answer
  const last = lastQuery.data && lastQuery.data.id ? lastQuery.data : null

  const undoImport = useMutation({
    ...undoMenuImportMutation(),
    onSuccess: (done) => {
      queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
      queryClient.invalidateQueries({ queryKey: listCategoriesQueryKey() })
      queryClient.invalidateQueries({ queryKey: getDeletedItemsQueryKey() })
      queryClient.invalidateQueries({ queryKey: getLastMenuImportQueryKey() })
      toast.success(t('scanUndone', { count: toNumber(done.itemsRemoved) }))
    },
    onError: () => toast.error(t('failedToUndoScan')),
  })

  return {
    last,
    refreshLast: () => queryClient.invalidateQueries({ queryKey: getLastMenuImportQueryKey() }),
    undo: (importId: string) => undoImport.mutate({ path: { importId } }),
    isUndoing: undoImport.isPending,
  }
}
