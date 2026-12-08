/// Between two sendings to one number, as the sign-in holds it (keycloak-phone RESEND_WAIT), seconds
const resendWait = 60;

/// The seconds left before another code may be asked for: none before a first one is sent
int resendWaitLeft(DateTime? sentAt, DateTime now, {int wait = resendWait}) {
  if (sentAt == null) return 0;
  final left = wait - now.difference(sentAt).inSeconds;
  return left < 0 ? 0 : (left > wait ? wait : left);
}
