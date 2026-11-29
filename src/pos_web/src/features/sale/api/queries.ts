// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { listCategoriesOptions, listItemsOptions } from '@ninja/api/catalog/@tanstack/react-query.gen'
export {
  getCurrentShiftQueryKey,
  getOpenTicketsQueryKey,
  getTicketOptions,
  getTicketQueryKey,
} from '@ninja/api/sales/@tanstack/react-query.gen'
export { getDeliveriesQueryKey } from '@ninja/api/ordering/@tanstack/react-query.gen'
