// What this feature changes on the server: the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  createCategoryMutation,
  createCustomizationMutation,
  createItemMutation,
  deleteCategoryMutation,
  deleteCustomizationMutation,
  deleteItemMutation,
  deleteItemPictureMutation,
  importMenuMutation,
  purgeItemMutation,
  removeBranchItemOverrideMutation,
  reorderCategoriesMutation,
  reorderItemsMutation,
  restoreCustomizationMutation,
  restoreItemMutation,
  revertPriceChangeMutation,
  restorePreviousItemPictureMutation,
  scanMenuMutation,
  setBranchItemOverrideMutation,
  setItemPairingsMutation,
  toggleItemAvailabilityMutation,
  undoMenuImportMutation,
  updateCategoryMutation,
  updateCustomizationMutation,
  updateItemMutation,
  uploadItemPictureMutation,
} from '@ninja/api/catalog/@tanstack/react-query.gen'
export {
  createStockItemMutation,
  proposeRecipesMutation,
  setRecipeMutation,
  trackByUnitMutation,
} from '@ninja/api/inventory/@tanstack/react-query.gen'
export { drawItemPhoto, restageItemPhoto } from '@ninja/api/catalog'
export { deleteItem, purgeItem, restoreItem } from '@ninja/api/catalog/sdk.gen'
export { deleteStockItem, removeRecipe } from '@ninja/api/inventory/sdk.gen'
