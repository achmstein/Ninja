// What other features use of auth: they import it from here, never from its files
export { useGuestGate } from './components/guest-gate'
export { accountPreview, phoneAccountOn, takeOrderResume, usePhoneGate, usePhoneSignIn } from './components/phone-gate'
export { useProfileGate } from './components/profile-gate'
export { GuestSignInChoices, SignInOptions, SignInSheet } from './components/sign-in-options'
export { NameFields } from './components/name-fields'
export { readClaimToken } from './claim'
