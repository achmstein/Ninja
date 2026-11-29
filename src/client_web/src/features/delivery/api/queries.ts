// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getDeliveryQuoteOptions,
  getMyAddressesOptions,
  getMyAddressesQueryKey,
  resolveDeliveryBranchOptions,
} from '@ninja/api/ordering/@tanstack/react-query.gen'
export { autocompletePlacesOptions } from '@ninja/api/tenant/@tanstack/react-query.gen'
export { getLocationShareStateOptions } from '@ninja/api/ordering/@tanstack/react-query.gen'
