# Phone app: catch up with the website, and a good sign-in

Asked by the owner on 2026-12-08, after the website's December work (dock, order sheet, sign-in) shipped as v2026.12.08.1. Not started. Awaiting his approval and his answers to the three questions at the end.

## Context

The customer website (`src/client_web`) was reworked through December; the customer phone app (`src/client_app`, Flutter) was not. The app already has: the live icon, the offers deck, address names removed, "Finding you" ending at the first fix, proving the number after Google or Apple, the cart forgotten after a day, and lasting sign-in (it already asks for `offline_access`).

What it lacks, from a file-by-file comparison on 2026-12-08, is below. Paths: **W** = `src/client_web/src`, **A** = `src/client_app/lib`.

## Rules for the whole plan

- The website is the reference: same words, same order of things, same rules. Port the web's pure models and their tests first, then the screens on top (this is what made the web's order sheet stop failing).
- Mock-up before code for anything visual, built from the real widgets, and the owner looks at it; no screenshots.
- Reuse the app's kit (`A/core/ui/ui.dart`: `NinjaButton`, `NinjaField`, `showNinjaSheet`, `SlabCard`, `LiveIcon`, `showIsland`, `Reveal`); new strings in `app_en.arb` and `app_ar.arb`, then `flutter gen-l10n`.
- Checks per step: `flutter analyze`, `flutter test`, gated on exit codes, never through a pipe. Commit per step locally.
- One store build at the end (`mobile-deploy.yml`), on the owner's word.

## Steps

### 1. Sign-in form

Today (`A/features/auth/screens/login_screen.dart`): the logo, then three stacked buttons; the phone button opens a sheet (`widgets/phone_sign_in.dart`) that asks number, code, name one after another, with a single six-digit field.

To build, matching `W/features/auth/components/phone-steps.tsx` and `sign-in-options.tsx`:
- The phone steps on the sign-in screen itself, not in a sheet: first name, last name and mobile together, one button.
- Then six code boxes: "sent to {number}", fills from the phone's own code suggestion, sends itself when full, shakes on a wrong code, "change number", and "send again in {s}" counting down from 60.
- Google and Apple side by side under an "or" line, only where the business has them on. Apple shown wherever Google is (Apple's rule).
- A returning number (already has an account) is not asked its name: the server says `nameNeeded` only for a new one, so the name fields come after the code for a number typed alone. Decide in the mock-up whether the app asks the name first (as the web does) or only when needed.
- The same code boxes used by the prove-number sheet (`showPhoneProve`) and the profile gate.
- New pure piece with tests: the resend countdown and the code-box input rules.

### 2. The order

Today: the dock's tray expands into the order (`A/features/cart/widgets/tray_sheet.dart`); where it goes comes after the items; address and branch open as sheets over it; sending shows an island; what is missing is asked in separate sheets (`profile_gate.dart`).

To build, matching `W/features/order/components/tray/`:
- `order_flow.dart`: a port of `order-flow.ts` (`orderNeed`, `shownPage`, `onItsWay`) with its tests, and one controller that acts on it (the web's `use-order-flow.ts`). The app has no guests, so `signIn` never applies; `prove`, `details`, `delivery` and `send` do.
- The order page read top to bottom as on the web: where it goes first (pickup or delivery switch, one line under it with "Change"), items, extras, pay as a quiet row, the receipt block (subtotal, code, points, delivery, fee), and the button kept at the foot.
- Address, branch and prove-number as pages of the same sheet, turning by a fade with the height following; not sheets over it.
- A "sent" page in the sheet (order number, who has it) before it shuts.
- After proving the number, the order goes by itself.

### 3. The dock

Today: `A/app/shell/dock_bill.dart` works the row out inside `build()`, untested, and knows eight order stages.

To build, matching `W/features/shell/dock-row.ts` and `dock-bill.tsx`:
- `dock_row.dart`: a port of the web's row model with its tests; `dock_bill.dart` only draws what it says.
- New stages in `OrderStage`: `packed` (ready, waiting for the rider), `ready` (come and collect) with "I'm here", `paid` with the points earned.
- Rows the app lacks: a held place (countdown, "I've arrived"), someone paying online, ordering paused, table not confirmed.
- Pay offered only when the server says it can be paid (`canPay`, already in `A/features/pay/models/pay_view.dart`); a delivery's bill is the rider's and never offers Pay.
- News on the row ("Just now"), two things at once taking turns, room asks as round buttons, hold for shortcuts. Read the web's current `dock-bill.tsx` first: one version of "two at once" was reverted.
- The dock stays lively (owner's choice, twice).

### 4. Smaller things

- Offers: the top bar icon becomes the percent badge (web `BadgePercent`); the offer's picture runs to the sheet's edges with the bars and close button over it.
- Receipts: "For {name}" and grouped by person (the strings exist, nothing uses them).
- Pay: choosing card, wallet or Apple Pay with "Change" (the app knows only online or cash).
- The dock's accent colour kept readable on a dark slab (`--slab-primary` on the web).
- A delivery's bill says the rider collects it.
- The room sheet, compared against the web's redesign (not yet compared).

### 5. Build and try

- A test build over USB first (the shared app worktree, phone serial in memory), the owner walks: new number, returning number, wrong code, resend, Google then prove, a delivery, a pickup, a table.
- Then the store build.

## Order and size

1 (sign-in) and 2 (order) first: they are what a customer meets on every order. 3 (dock) is the largest. 4 can be done alongside. Each of 1 to 3 is a session or more.

## Questions for the owner

1. **Browse before signing in?** The app asks everyone to sign in before they see the menu (`A/app/router/app_router.dart`); the website lets them look and asks at the order. Letting them browse is friendlier and is what Apple's reviewers prefer, but it is a bigger change (the app would have guests, and step 2 would need the sign-in page too). Recommended: yes, as the website does.
2. **Name first, or only for a new number?** The web asks first name, last name and number together. The app could ask the number alone and the name only when the number is new, which is shorter for a returning customer. Recommended: number alone, name only when new.
3. **Everything, or stop after sign-in and order?** Steps 1 and 2 can ship as their own store build before the dock.
