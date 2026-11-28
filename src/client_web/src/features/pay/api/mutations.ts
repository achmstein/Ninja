// What this feature changes on the server: the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  cancelOnlinePaymentMutation,
  simulateOnlinePaymentMutation,
  startOnlinePaymentMutation,
} from '@ninja/api/sales/@tanstack/react-query.gen'
export { cancelUnpaidOrderMutation } from '@ninja/api/ordering/@tanstack/react-query.gen'
export { startOrderPaymentMutation } from '@ninja/api/sales/@tanstack/react-query.gen'
