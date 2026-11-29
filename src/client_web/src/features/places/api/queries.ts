// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getMyReservationsOptions,
  getMyReservationsQueryKey,
  getMyStaysOptions,
  getMyStaysQueryKey,
  getPlaceOptions,
  getPlaceQueryKey,
  listPlacesOptions,
  listPlacesQueryKey,
  scanPlaceOptions,
  scanPlaceQueryKey,
} from '@ninja/api/spaces/@tanstack/react-query.gen'
