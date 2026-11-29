// What the app reads from the server for code no single area owns (layout, lib, hooks): the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { getBranchesOptions, getBranchesQueryKey, getTenantOptions } from '@ninja/api/tenant/@tanstack/react-query.gen'
export { getAvailableItemsQueryKey, getItemsByTypeQueryKey, listItemsOptions, listItemsQueryKey } from '@ninja/api/catalog/@tanstack/react-query.gen'
export { getAvailablePlacesQueryKey, getMyReservationsQueryKey, getMyStaysQueryKey, getPlaceQueryKey, listPlacesQueryKey, scanPlaceQueryKey } from '@ninja/api/spaces/@tanstack/react-query.gen'
export { getMyAccountQueryKey, getMyTransactionsQueryKey } from '@ninja/api/accounts/@tanstack/react-query.gen'
export { getBillToPayQueryKey, getMyBillsQueryKey, getOrderToPayQueryKey, getPlaceBillToPayQueryKey } from '@ninja/api/sales/@tanstack/react-query.gen'
export { getOrderQueryKey, getOrdersByUserQueryKey } from '@ninja/api/ordering/@tanstack/react-query.gen'
export { getAccountQueryKey } from '@ninja/api/loyalty/@tanstack/react-query.gen'
