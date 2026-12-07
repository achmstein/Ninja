# The customers' account by phone

A Keycloak extension: a customer proves a phone number is theirs with a code
sent to it, and that number is their account. No password, no email. It is a
step of Keycloak's own sign-in and ends in Keycloak's ordinary tokens.

- **The web** (`client-web`): the app sends the customer to sign in with their
  number as `login_hint`, in the international form (`+201012345678`). Keycloak
  sends the code, shows the page that asks for it (the business's theme), and
  for a number that is new asks the name (or takes `nj_first` / `nj_last` when
  the app passed what the customer gave for their order). Flow: `customer
  browser`. With no number named, or no way to send a code, the step stands
  aside and the ordinary sign-in page shows.
- **The app** (`mobile-app`): signs in on its own screens, by the token
  endpoint. `phone` alone sends the code (`phone_code_sent`); `phone` and
  `code` sign in, with `first_name` and `last_name` for a new number
  (`phone_name_needed` asks for them, the code staying good). Flow: `customer
  direct grant`.

Both flows are made in every realm that has those clients, when Keycloak
starts and when a realm is created (`PhoneFlowSetup`).

## The rules (`Phone.java`)

A proved number also takes over the account the till made for it (added at
the counter, still on its stand-in address and unclaimed), with the orders
and points gathered on it; it is the number's owner's from then on.

A customer in by Google or Apple proves their number on `prove`. When the
number already has an account and theirs is used too, the answer is `merge`:
the code is left good and a proof (this account, that number's account) is
kept for five minutes in the single-use store, never on the account, whose
attributes a customer may write. Identity.API takes it once from
`merge-proof` with its service account (only a token that may manage the
realm's users gets it), folds the account into the number's with the
owner's merge, moves the Google or Apple link over, and the app signs the
number in with the same code.

Six digits, good for five minutes, five wrong tries at a code, a minute
between two sendings, five sendings to a number in an hour. Codes are kept in
Keycloak's single-use store. An account belongs to a number only when the
number was proved for it (`PhoneAccounts`): an account that merely has the
number typed in its profile is not signed in to.

## How codes are sent (`CodeSender.java`)

Set on the Keycloak container (`deploy/platform/docker-compose.yml`):

| `NINJA_PHONE_SENDER` | |
| --- | --- |
| `none` (the default) | The phone is never offered; every sign-in is as before. |
| `test` | Nothing is sent. The numbers in `NINJA_PHONE_TEST_NUMBERS` (comma separated, international form) take the six digit `NINJA_PHONE_TEST_CODE`; no other number is ever given a code. |
| `control` | The platform's control plane sends the code by WhatsApp, straight from Meta's Cloud API, as the control panel's **WhatsApp** tab is set (`ControlSender.java`, Control.API's `Platform/WhatsApp.cs`): the sending number's id, the token, the approved authentication template and its switch live there and change without a deploy, and the tab counts each business's codes. Keycloak asks Control at most every half minute whether codes can go out; off, the phone is not offered. `NINJA_PHONE_CONTROL_URL` (default `http://control-api:8080`) and `NINJA_PHONE_CONTROL_KEY` (the deploy derives it: sha256 of `phone-sender:` and the platform's encryption key). The test numbers, when set, still take the test code and are sent nothing (the app stores' reviewers sign in with one). Register the WhatsApp Business account in Egypt: Meta charges a code to an Egyptian number sent from an account abroad its much higher international rate. The deploy's default sender. |

A real sender (a text message, WhatsApp) is one more implementation of
`CodeSender`, chosen by the same setting. Before one goes live, delete the
accounts the test numbers made: a test number may be somebody's real one.

## Building and trying it

```
docker run --rm -v "$PWD:/work" -w /work maven:3.9-eclipse-temurin-17 mvn -q -B package
```

Run `quay.io/keycloak/keycloak:26.4 start-dev --import-realm` with the jar in
`/opt/keycloak/providers`, the ninja theme and a realm mounted, and the three
variables set. `keycloak.version` in the pom follows the server's image.
`test/sign-in.py` then drives both ways of signing in against it.
