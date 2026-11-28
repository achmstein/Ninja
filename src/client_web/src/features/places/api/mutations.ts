// What this feature changes on the server: the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  cancelMyReservationMutation,
  joinStayMutation,
  leaveStayMutation,
  reservePlaceMutation,
} from '@ninja/api/spaces/@tanstack/react-query.gen'
