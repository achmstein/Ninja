// What this feature changes on the server: the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { deleteItemMutation } from '@ninja/api/catalog/@tanstack/react-query.gen'
export {
  adviseMenuMutation,
  bringBackRecipeMutation,
  createStockItemMutation,
  deleteStockItemMutation,
  postStockAdjustmentMutation,
  postStockCountMutation,
  rebuildStockLevelsMutation,
  receivePurchaseMutation,
  removeRecipeMutation,
  replaceStockItemMutation,
  scanReceiptMutation,
  setRecipeMutation,
  setReorderLevelMutation,
  setStockCostMutation,
  trackByUnitMutation,
  undoReplaceStockItemMutation,
  transferStockMutation,
  updateStockItemMutation,
  voidPurchaseMutation,
  voidStockCountMutation,
  voidStockMovementMutation,
  voidTransferMutation,
} from '@ninja/api/inventory/@tanstack/react-query.gen'
export { getStockMovements } from '@ninja/api/inventory'
