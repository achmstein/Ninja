// What this feature changes on the server: the generated mutations it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  cancelTicketLinesMutation,
  changePaymentTenderMutation,
  refundTicketMutation,
  voidTicketMutation,
  correctShiftMutation,
  reopenShiftMutation,
  voidCashMovementMutation,
  voidRefundMutation,
  voidTabPaymentMutation,
} from '@ninja/api/sales/@tanstack/react-query.gen'
