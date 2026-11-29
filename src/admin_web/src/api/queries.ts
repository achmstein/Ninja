// What the app reads from the server for code no single area owns (layout, lib, hooks): the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { getCourierProvidersOptions, getPendingOrdersOptions } from '@ninja/api/ordering/@tanstack/react-query.gen'
export { getOpenReservationsOptions } from '@ninja/api/spaces/@tanstack/react-query.gen'
export { autocompletePlacesOptions } from '@ninja/api/tenant/@tanstack/react-query.gen'
export { getTalabatOptions } from '@ninja/api/catalog/@tanstack/react-query.gen'
