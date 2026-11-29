// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getOpenTicketsOptions,
  getOpenTicketsQueryKey,
  getTicketQueryKey,
} from '@ninja/api/sales/@tanstack/react-query.gen'
export {
  getOpenReservationsOptions,
  getOpenReservationsQueryKey,
  getOpenStaysOptions,
  getOpenStaysQueryKey,
  getStayOptions,
  getStayQueryKey,
  listPlacesOptions,
  listPlacesQueryKey,
} from '@ninja/api/spaces/@tanstack/react-query.gen'
