// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getOrderOptions,
  getOrderQueryKey,
  getOrdersByUserOptions,
  getOrdersByUserQueryKey,
} from '@ninja/api/ordering/@tanstack/react-query.gen'
export { getMyBillsOptions } from '@ninja/api/sales/@tanstack/react-query.gen'
