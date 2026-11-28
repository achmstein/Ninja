// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getBillToPayOptions,
  getOnlinePaymentOptions,
  getPayAheadOptionsOptions,
  getPlaceBillToPayOptions,
  getTicketReceiptOptions,
} from '@ninja/api/sales/@tanstack/react-query.gen'
export { getOrderToPayOptions } from '@ninja/api/sales/@tanstack/react-query.gen'
