// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { getBranchesOptions } from '@ninja/api/tenant/@tanstack/react-query.gen'
export { getPendingOrdersOptions } from '@ninja/api/ordering/@tanstack/react-query.gen'
export {
  getOpenReservationsOptions,
  getOpenReservationsQueryKey,
  getOpenStaysOptions,
  getOpenStaysQueryKey,
  getPlaceReservationHistoryOptions,
  getPlaceReservationHistoryQueryKey,
  getPlaceStayHistoryOptions,
  getPlaceStayHistoryQueryKey,
  getReservationHistoryOptions,
  getReservationHistoryQueryKey,
  getStayHistoryOptions,
  getStayHistoryQueryKey,
  getStayQueryKey,
  listPlacesOptions,
  listPlacesQueryKey,
} from '@ninja/api/spaces/@tanstack/react-query.gen'
