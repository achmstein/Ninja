// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  listCategoriesOptions,
  listItemsOptions,
  listPromosOptions,
  listPromosQueryKey,
  listPromotionsOptions,
  listPromotionsQueryKey,
} from '@ninja/api/catalog/@tanstack/react-query.gen'
