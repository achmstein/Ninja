// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { getOpenTicketsOptions, getOpenTicketsQueryKey } from '@ninja/api/sales/@tanstack/react-query.gen'
export {
  getOpenReservationsOptions,
  getOpenReservationsQueryKey,
  getOpenStaysOptions,
  getOpenStaysQueryKey,
  getStayOptions,
  listPlacesOptions,
  listPlacesQueryKey,
} from '@ninja/api/spaces/@tanstack/react-query.gen'
