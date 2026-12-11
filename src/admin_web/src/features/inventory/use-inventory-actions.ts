import { useMutation, useQueryClient } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import {
  type AdjustmentRequest,
  type LocalizedText,
  type PurchaseRequest,
  type RecipeRequest,
  type StockCountRequest,
  type StockItemRequest,
  type TransferRequest,
} from '@ninja/api/inventory'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import {
  bringBackRecipeMutation,
  createStockItemMutation,
  deleteStockItemMutation,
  postStockAdjustmentMutation,
  postStockCountMutation,
  rebuildStockLevelsMutation,
  receivePurchaseMutation,
  removeRecipeMutation,
  replaceStockItemMutation,
  setRecipeMutation,
  setReorderLevelMutation,
  setStockCostMutation,
  trackByUnitMutation,
  transferStockMutation,
  undoReplaceStockItemMutation,
  updateStockItemMutation,
  voidPurchaseMutation,
  voidStockCountMutation,
  voidStockMovementMutation,
  voidTransferMutation,
} from './api/mutations'
import {
  getStockItemReplacementQueryKey,
  getPreviousRecipeQueryKey,
  getPurchaseQueryKey,
  getPurchasesQueryKey,
  getRecipeQueryKey,
  getRecipesQueryKey,
  getStockCountQueryKey,
  getStockCountsQueryKey,
  getStockItemCostsQueryKey,
  getStockItemQueryKey,
  getStockItemsQueryKey,
  getStockLevelsQueryKey,
  getStockMovementsQueryKey,
  getTransferQueryKey,
  getTransfersQueryKey,
  listItemsQueryKey,
} from './api/queries'
import { domainMessage } from './format'

/**
 * Every write to Inventory.API, with idempotency keys on the postings,
 * query invalidation, and toasts (a 400 carries the domain message, which is
 * shown as-is). Dialogs await `mutateAsync` and close on success; failures
 * are already toasted here.
 */
export function useInventoryActions() {
  const t = useT()
  const queryClient = useQueryClient()

  const refresh = (...builders: Parameters<typeof allOf>[0][]) => {
    for (const builder of builders) {
      queryClient.invalidateQueries({ queryKey: allOf(builder) })
    }
  }

  const invalidateLevels = () => refresh(getStockLevelsQueryKey, getStockMovementsQueryKey)
  const invalidateItems = () => refresh(getStockItemsQueryKey, getStockItemQueryKey, getStockLevelsQueryKey)
  const invalidateRecipes = () =>
    refresh(getRecipesQueryKey, getRecipeQueryKey, getPreviousRecipeQueryKey, listItemsQueryKey)

  const receivePurchase = useMutation({
    ...receivePurchaseMutation(),
    onSuccess: () => {
      invalidateLevels()
      refresh(getPurchasesQueryKey)
      toast.success(t('purchaseReceived'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToReceivePurchase'))),
  })

  // A receipt taken back: its stock, the cost it gave the shelf and the
  // supplier's invoice all go with it
  const voidPurchase = useMutation({
    ...voidPurchaseMutation(),
    onSuccess: () => {
      invalidateLevels()
      refresh(getPurchasesQueryKey, getPurchaseQueryKey, getStockItemCostsQueryKey)
      toast.success(t('purchaseVoided'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToVoidPurchase'))),
  })

  const voidCount = useMutation({
    ...voidStockCountMutation(),
    onSuccess: () => {
      invalidateLevels()
      refresh(getStockCountsQueryKey, getStockCountQueryKey)
      toast.success(t('countVoided'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToVoid'))),
  })

  const voidMovement = useMutation({
    ...voidStockMovementMutation(),
    onSuccess: () => {
      invalidateLevels()
      toast.success(t('movementVoided'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToVoid'))),
  })

  const voidTransfer = useMutation({
    ...voidTransferMutation(),
    onSuccess: () => {
      invalidateLevels()
      refresh(getTransfersQueryKey, getTransferQueryKey)
      toast.success(t('transferVoided'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToVoid'))),
  })

  // The cost put right by hand: no stock moves, the ledger keeps the reason
  const setCost = useMutation({
    ...setStockCostMutation(),
    onSuccess: () => {
      invalidateLevels()
      toast.success(t('costCorrected'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToCorrectCost'))),
  })

  const postCount = useMutation({
    ...postStockCountMutation(),
    onSuccess: () => {
      invalidateLevels()
      refresh(getStockCountsQueryKey)
      toast.success(t('countPosted'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToPostCount'))),
  })

  const postAdjustment = useMutation({
    ...postStockAdjustmentMutation(),
    onSuccess: () => {
      invalidateLevels()
      toast.success(t('adjustmentPosted'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToPostAdjustment'))),
  })

  const transferStock = useMutation({
    ...transferStockMutation(),
    onSuccess: () => {
      invalidateLevels()
      refresh(getTransfersQueryKey)
      toast.success(t('transferSent'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToTransfer'))),
  })

  // Owner-only repair: recompute on-hand from the ledger, report how many moved
  const rebuildLevels = useMutation({
    ...rebuildStockLevelsMutation(),
    onSuccess: (data) => {
      invalidateLevels()
      toast.success(t('levelsCorrected', { count: toNumber(data.changed) }))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToRebuildLevels'))),
  })

  const setReorderLevel = useMutation({
    ...setReorderLevelMutation(),
    onSuccess: () => {
      refresh(getStockLevelsQueryKey)
      toast.success(t('reorderLevelSaved'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToSaveReorderLevel'))),
  })

  const createItem = useMutation({
    ...createStockItemMutation(),
    onSuccess: () => {
      invalidateItems()
      toast.success(t('stockItemSaved'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToSaveStockItem'))),
  })

  const updateItem = useMutation({
    ...updateStockItemMutation(),
    onSuccess: () => {
      invalidateItems()
      toast.success(t('stockItemSaved'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToSaveStockItem'))),
  })

  const undoReplace = useMutation({
    ...undoReplaceStockItemMutation(),
    onSuccess: (result) => {
      invalidateItems()
      invalidateRecipes()
      refresh(getStockItemReplacementQueryKey)
      toast.success(t('replaceUndone', { count: toNumber(result.recipes) }))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToUndoReplace'))),
  })

  const replaceItem = useMutation({
    ...replaceStockItemMutation(),
    onSuccess: (result, variables) => {
      invalidateItems()
      invalidateRecipes()
      refresh(getStockItemReplacementQueryKey)
      const skipped = result.skipped.length
      // The swap touches many recipes at once: the way back is on the toast
      const undo = {
        duration: 12000,
        action: { label: t('undo'), onClick: () => undoReplace.mutate({ path: { id: variables.path.id } }) },
      }
      if (toNumber(result.recipes) === 0) toast.warning(t('replacedSomeSkipped', { count: 0, skipped }))
      else if (skipped > 0) toast.warning(t('replacedSomeSkipped', { count: toNumber(result.recipes), skipped }), undo)
      else toast.success(t('replacedStockItem', { count: toNumber(result.recipes) }), undo)
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToReplaceStockItem'))),
  })

  const setRecipe = useMutation({
    ...setRecipeMutation(),
    onSuccess: () => {
      invalidateRecipes()
      toast.success(t('recipeSaved'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToSaveRecipe'))),
  })

  const removeRecipe = useMutation({
    ...removeRecipeMutation(),
    onSuccess: () => {
      invalidateRecipes()
      toast.success(t('recipeRemoved'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToRemoveRecipe'))),
  })

  const bringBackRecipe = useMutation({
    ...bringBackRecipeMutation(),
    onSuccess: () => {
      invalidateRecipes()
      toast.success(t('recipeBroughtBack'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToBringBackRecipe'))),
  })

  const deleteItem = useMutation({
    ...deleteStockItemMutation(),
    onSuccess: () => {
      invalidateItems()
      toast.success(t('stockItemDeleted'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToDeleteStockItem'))),
  })

  const trackByUnit = useMutation({
    ...trackByUnitMutation(),
    onSuccess: () => {
      invalidateRecipes()
      invalidateItems()
      toast.success(t('trackedByUnit'))
    },
    onError: (error) => toast.error(domainMessage(error, t('failedToTrack'))),
  })

  return {
    voidPurchase: (id: number, reason: string) => voidPurchase.mutateAsync({ path: { id }, body: { reason } }),
    isVoidingPurchase: voidPurchase.isPending,
    voidCount: (id: number, reason: string) => voidCount.mutateAsync({ path: { id }, body: { reason } }),
    voidMovement: (id: number, reason: string) => voidMovement.mutateAsync({ path: { id }, body: { reason } }),
    voidTransfer: (id: number, reason: string) => voidTransfer.mutateAsync({ path: { id }, body: { reason } }),
    isVoiding: voidCount.isPending || voidMovement.isPending || voidTransfer.isPending,
    setCost: (id: number, unitCost: number, reason: string) =>
      setCost.mutateAsync({ path: { id }, body: { unitCost, reason } }),
    isSettingCost: setCost.isPending,
    bringBackRecipe: (catalogItemId: number) => bringBackRecipe.mutateAsync({ path: { catalogItemId } }),
    isBringingBack: bringBackRecipe.isPending,
    deleteItem: (id: number) => deleteItem.mutateAsync({ path: { id } }),
    undoReplace: (id: number) => undoReplace.mutateAsync({ path: { id } }),
    isUndoingReplace: undoReplace.isPending,
    isDeletingItem: deleteItem.isPending,
    receivePurchase: (body: PurchaseRequest) =>
      receivePurchase.mutateAsync({
        body,
        headers: { 'x-requestid': uuidv4() },
      }),
    postCount: (body: StockCountRequest) =>
      postCount.mutateAsync({
        body,
        headers: { 'x-requestid': uuidv4() },
      }),
    postAdjustment: (body: AdjustmentRequest) =>
      postAdjustment.mutateAsync({
        body,
        headers: { 'x-requestid': uuidv4() },
      }),
    transferStock: (branchId: number, body: TransferRequest) =>
      transferStock.mutateAsync({
        path: { branchId },
        body,
        headers: { 'x-requestid': uuidv4() },
      }),
    rebuildLevels: () => rebuildLevels.mutateAsync({}),
    setReorderLevel: (stockItemId: number, reorderLevel: number | null) =>
      setReorderLevel.mutateAsync({
        path: { id: stockItemId },
        body: { reorderLevel },
      }),
    createItem: (body: StockItemRequest) =>
      createItem.mutateAsync({
        body,
        headers: { 'x-requestid': uuidv4() },
      }),
    updateItem: (id: number, body: StockItemRequest) =>
      updateItem.mutateAsync({
        path: { id },
        body,
      }),
    /** Every recipe takes `replacementId` instead; the old item retires once nothing uses it */
    replaceItem: (id: number, replacementId: number) =>
      replaceItem.mutateAsync({
        path: { id },
        body: { replacementId, retire: true },
      }),
    setRecipe: (catalogItemId: number, body: RecipeRequest) =>
      setRecipe.mutateAsync({
        path: { catalogItemId },
        body,
      }),
    removeRecipe: (catalogItemId: number) =>
      removeRecipe.mutateAsync({
        path: { catalogItemId },
      }),
    trackByUnit: (catalogItemId: number, name: LocalizedText) =>
      trackByUnit.mutateAsync({
        body: { catalogItemId, name },
        headers: { 'x-requestid': uuidv4() },
      }),
    isPending:
      receivePurchase.isPending ||
      postCount.isPending ||
      postAdjustment.isPending ||
      transferStock.isPending ||
      rebuildLevels.isPending ||
      setReorderLevel.isPending ||
      createItem.isPending ||
      updateItem.isPending ||
      replaceItem.isPending ||
      setRecipe.isPending ||
      removeRecipe.isPending ||
      trackByUnit.isPending,
  }
}
