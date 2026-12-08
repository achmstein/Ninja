# Customer sign-in: one proven number per customer

Agreed with the owner on 2026-12-07. Steps 0, 1, 2 and 2b are built and committed locally (2026-12-08: 70e4762e, cb29ab28, 3cc52536); next is step 3, on the owner's word.

Built differently from the text below in one place: the merge proof is not a user attribute (this realm's `unmanagedAttributePolicy` is ENABLED, so a customer may be able to write their own attributes, and a forged proof would hand them another account). keycloak-phone keeps it in its single-use store for five minutes; Identity takes it once from `POST {realm}/phone-sign-in/merge-proof` with its service account (needs realm-management `manage-users`).

## Context

On 2026-12-07 the owner and Claude went round the customer website's sign-in several times and settled it:

- **The phone number is the customer.** Name + number, a code once per device. Always verified, every tenant.
- **No "don't verify" switch, no guest orders.** The only reasons were OTP cost and tenants without WhatsApp. The Meta account is registered in Egypt (about $0.0036 a code, third-party figures, to confirm on the next Meta invoice) and codes go out from the one platform account, so neither holds.
- **Google and Apple are the tenant's choice** (already a switch: `socialSignIn`). Where on, they are shortcuts into the number's account: the number is still proved once.
- **Scanned table:** no identity, as today.
- **Chillax's problem** (people forget which account they used, end up with several) is solved by the rule "every door ends at one proven number", but only once two *used* accounts can be joined by the customer proving the number. Today that case answers "taken".

The main flow is built and committed on `main`, **not pushed, not deployed** (owner: "don't deploy these changes"). 14 commits ahead of origin, 65611b49 … 3f03d62d. Last release: v2026.12.07.5.

## Already built (do not redo)

- Order sheet as pages (address, branch, sign-in, prove, sent): `src/client_web/src/features/order/components/tray/order-sheet.tsx`, `grow.tsx`, `order-foot.tsx`, `settle.tsx`, `order-sent.tsx`. Page turn = fade with height on one curve (`TURN` in `tray-model.ts`); owner approved, sideways pushes rejected.
- Phone sign-in on our own page: `features/auth/components/phone-steps.tsx` (name + number, six boxes), `features/auth/phone-code.ts`, `lib/phone-session.ts` (`signInByCode`, `provePhone`).
- Server: `src/keycloak-phone` direct grant allowed for `client-web` (`Phone.DIRECT_GRANT_CLIENTS`); `PhoneStatusResource` `POST {realm}/phone-sign-in/prove` (proved / joined for a just-made empty account / taken); `Templates.WebSignIn.cs` 30 days idle, 90 max; `Identity.API/Program.cs` clears `phoneNumberVerified` when the number changes and returns `phoneProved`.
- Preview flags on the local site: `?preview-sign-in` (000000 = wrong code), `?preview-account`.

## Steps

Commit per step locally; one release at the end of step 3, and only when the owner says so.

### 0. Save this plan
Write it to `docs/customer-sign-in-plan.md`, commit.

### 1. Google and Apple off by default for new tenants
- `socialSignIn` default: find where a new tenant gets `true` (Control.API tenant model / `src/control_web/src/features/tenants/use-new-tenant-form.tsx`, `tabs/connections.tsx` reads `tenant.socialSignIn ?? true`) and make new tenants start `false`. Existing tenants keep what they have.
- Owner then sets by hand in the control panel: Zinger off, Chillax on.
- Check the website hides the "or" line and both buttons when none are offered (`features/auth/components/sign-in-options.tsx`), and that a tenant with phone off and social off cannot occur silently (phone is the floor: if WhatsApp is not on, say so on the control panel's Connections tab rather than leaving a site with no way in).

### 2. Join two used accounts when the customer proves the number (needed before Chillax)
Reuse the owner's merge, do not write a second one: `src/Identity.API/CustomerMergeApi.cs` (switches the duplicate off, signs it out, sets `MergedInto`, publishes `CustomersMergedIntegrationEvent`, handled in Ordering, Sales, Loyalty, Accounts, Spaces, Catalog).

- **Keycloak** (`PhoneStatusResource.prove`): in the "taken" branch (right code, number owned by another account, caller not a new empty one) do not spend the code; stamp the caller with a short-lived proof (attribute, e.g. `phoneMergeProof = <ownerId>:<epoch ms>`) and answer `merge` instead of `taken`.
- **Identity.API**: pull the body of the merge out of the endpoint into one method used by both; add `POST /api/identity/me/merge-into-proved` (customer's own token): reads the caller's proof with the admin client, refuses if absent or older than 5 minutes or the owner is staff/disabled, moves the caller's Google/Apple links to the owner (Keycloak admin `federated-identity`), runs the merge (from = caller, into = number's owner), clears the proof.
- **Website** (`features/auth/phone-code.ts` `provePhoneCode`): on `merge` call the endpoint, then `signInByCode({phone, code})` with the same code (left good) so the page becomes the kept account; cart and pinned address survive as they do across a sign-in (`delivery/keep-guest-address.ts`). Keep `phoneTaken` wording only for a refusal.
- Tests: Identity unit tests for the proof rules (missing, stale, staff, self); website vitest for the `merge` answer path.
- It cannot be undone. Before Chillax: try it on Cove (demo) with two throwaway accounts that each have an order and points, and check orders, points, tab and addresses all land on the kept account.

### 2b. The phone app follows the same rules (`src/client_app`)
Without this the app is a way round the rule: after Google or Apple it only checks a name and a number are filled in (`lib/core/auth/auth_state.dart` `isProfileComplete`, `lib/features/profile/widgets/profile_gate.dart`), not that a code proved the number.

Already the same: phone and code typed in the app (`lib/features/auth/widgets/phone_sign_in.dart`, the direct grant the website now shares); one account per number (the server's rule); Google and Apple shown only where the business has them on (`login_screen.dart` reads `brandProvider.socialProviders`; phone from `phone_sign_in_status.dart`).

To build:
- Read `phoneProved` from `my-profile` (`lib/core/auth/identity_client.dart`) into the auth state.
- Where codes can be sent and the number is not proved, the profile gate asks for the number then the code, with the app's own code boxes, calling `POST {realm}/phone-sign-in/prove` with the access token; `proved` → carry on; `joined` → sign in by the same code; `merge` → the Identity endpoint of step 2, then sign in by the same code; refusal → the "number has another account" words.
- The Keycloak `prove` endpoint already accepts the app's client (`Phone.DIRECT_GRANT_CLIENTS`).
- iPhone: Apple requires Sign in with Apple wherever Google is offered, so the switch stays both-or-neither; phone only is allowed.
- Checks: `flutter analyze`, `flutter test` (exit codes, no pipes). Reaches customers only with the next store build.

Gap to know: the website enforces the rule at release, older app builds do not until customers update. Later, once most have updated, the server can refuse an order from an unproved number (Ordering, where codes can be sent); not part of this plan unless the owner asks.

### 3. Release and live test on Zinger (first time the server side runs)
Only on the owner's word.
1. `git push origin main`; tag `v2026.12.DD.N`; "Build and Push Docker Images"; `gh workflow run deploy-platform.yml -f image_tag=TAG -f web=true`.
2. Tell the owner the tag for **Upgrade all** (realm changes — direct grant for client-web, session lengths — reach a realm only on upgrade).
3. Owner: WhatsApp on in the control panel; Zinger `socialSignIn` off.
4. Owner tests on zinger.ninjapp.net; Claude reads Keycloak/gateway logs over SSH (read-only) for what fails. Checklist:
   - new number: name + number → code → order sent; same number again on another device finds the same account;
   - wrong code shakes, sixth wrong ends it, resend after 60 s, "change number";
   - a till-made ("counter") customer signing in by their number gets their existing account;
   - delivery: address first, then sign-in, address kept; pickup; scanned table asks nothing;
   - a tenant not yet upgraded falls back to the redirect (`onElsewhere`);
   - with social on (Cove): Google → prove page → proved; Google with a number that has an account → joined / merged;
   - the phone app (a test build): the same three cases after Google and Apple.
5. Fix what turns up, re-release.

### 4. Chillax
After step 2 is proven on Cove and step 3 on Zinger: Chillax `socialSignIn` on, upgrade. Its 237 moved users have unproved numbers: each proves once at their next order; duplicates fold together as they do.

### 5. Left over, smaller
- You page: sign-in still opens a dialog with the new steps; give it the same page treatment.
- Staying signed in: built 2026-12-08 (owner asked). Every app asks for `offline_access`; the realm's offline sessions have no end date and drop after a year unused; the admin app after 30 days unused (`client.offline.session.idle.timeout`). Signing out revokes the token. Reaches a realm on upgrade, and a device at its next sign-in.
- Undecided: a tables-only business that also delivers (what the order opens on).
- Dropped unless asked: Google one tap (Google is now secondary); the dock stays lively.

## Verification
- `src/client_web`: `npx tsc -b`, `npx eslint src` (36 warnings, 0 errors), `npx vitest run`, `npx prettier --check src`; `npx knip` from `src/`.
- Server: `dotnet build src/Identity.API`, `dotnet test tests/Control.UnitTests --filter "FullyQualifiedName~TemplatesTests"`, Identity unit tests; `src/keycloak-phone`: `mvn -q -B package` (Maven is not installed; download 3.9.9 to the scratchpad, local Java 17 works).
- Gate every commit on exit codes, never through a pipe.
- Visuals: the owner looks on `http://localhost:5199` (Zinger live data) and the live site; no screenshots.
