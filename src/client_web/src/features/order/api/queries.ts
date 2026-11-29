// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getUserPreferencesQueryKey,
  listItemsOptions,
  quotePromoOptions,
} from '@ninja/api/catalog/@tanstack/react-query.gen'
export { getAccountOptions, getPointsValueOptions } from '@ninja/api/loyalty/@tanstack/react-query.gen'
export {
  getOrderQueryKey,
  getOrdersByUserOptions,
  getOrdersByUserQueryKey,
} from '@ninja/api/ordering/@tanstack/react-query.gen'
