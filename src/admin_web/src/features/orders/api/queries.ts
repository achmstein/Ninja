// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getAllOrdersOptions,
  getAllOrdersQueryKey,
  getGuestsQueryKey,
  getOrderOptions,
  getOrderQueryKey,
  getPendingOrdersOptions,
  getPendingOrdersQueryKey,
} from '@ninja/api/ordering/@tanstack/react-query.gen'
export { getBranchesOptions } from '@ninja/api/tenant/@tanstack/react-query.gen'
