# Customer website themes

**Goal.** A business picks a theme for its customer website (`client_web`) in admin. A theme can be
a different *layout*, not only different colours: a grid menu or a story menu, a different cart, a
different checkout. Every theme runs on the same rules (pricing, ordering, checkout gates, places,
pay), so a theme is screens only, never a copy of the logic.

**Decided by the owner (2026-11-30):** the customer website only (not the phone app, not the staff
apps); layouts may differ, not just colours; the business owner picks. This lifts the
2026-09-26 "Ninja is the only style" rule for the customer website: Ninja stays the default and
the reference theme, and other themes come back on top of it.

## How it is built

- **A theme is a folder:** `client_web/src/themes/<key>/`. Its `index.ts` exports one `Theme`
  object: its screens (one per slot below), its chrome (top bar, dock, page frame) and its tokens
  (palette, type, radius, motion).
- **Slots** are what a route draws. The route reads the data through the feature's hook and hands
  it to `theme.screens.<slot>`. The menu already works this way (`useMenuData` +
  `MenuScreen`); every route becomes like it.

  | Slot | Route | Data hook |
  |---|---|---|
  | menu | `/` | `useMenuData` |
  | item | `/item/$itemId` | item hook |
  | cart / tray | dock | `useCart`, `usePlaceOrder` |
  | bills | `/bills` | bills hook |
  | places | `/places` | places hook |
  | place link | `/p/$placeId`, `/l/$token` | place scan hook |
  | pay | `/pay/...` | `usePay`, `useReceipt` |
  | account, loyalty, stays, profile, settings | signed-in pages | their hooks |
  | receipt | `/receipts/$ticketId` | `useReceipt` |

- **Where screens are offered:** each feature's `screens.ts` exports its pages' screens and data
  hooks. Only themes and routes import it; features use each other through `public.ts`, which
  carries no screens (a screen pulls in half the site, and offering it to every feature made
  import loops). Ninja's screens stay in their features, as the reference.
- **A theme may leave a slot out.** A missing slot falls back to Ninja's, so a new theme can start
  with the menu alone and grow.
- **The rules stay where they are:** features' hooks and pure modules, web-core. A screen gets
  plain data and callbacks; it does not call the server or decide a rule. The lint rule against
  reaching into another feature's files keeps a theme on the public faces.
- **Choosing:** the brand's theme `style` field (Tenant.API already stores it; its old values were
  classic, minimal, bold, cozy and night) takes the theme keys instead, `ninja` by default. Admin's
  Brand page gets a picker that previews each theme with the business's own menu. An unknown key
  is Ninja.
- **Checks:** a contract test renders every theme's every slot with the same fixture data; each
  theme gets the smoke run; the rule tests stay as they are, since the rules are shared.

## Stages

1. **Foundation, no visible change. Done (2026-11-30).** The registry (`src/themes`), the brand's
   key, the fallback to Ninja. Every page is a slot: menu, item, receipt, stays, points, house tab,
   bills, a place's link, location share, paying ahead, the return from a checkout, You, settings,
   claiming an account, places; and the frame round them (the column, the tabs, the order pill).
   The sheets a link opens over a page (the retry pay sheet, a scan's sheet) stay the route's, the
   same over every theme. The sign-in callback draws nothing and is not a slot.
2. **Split what still mixes logic and layout. Done with stage 1:** each page's rules went into its
   hook or a tested module as it became a slot (stays by business day, the profile and password
   rules, locating the phone, the bills' orders asked only for someone the till could know).
3. **Choosing a theme.** Tenant.API accepts the theme keys (a release); admin's picker with
   preview; the contract test.
4. **The first new theme.** Mock-ups first, built from the real components with the real menu
   (as the earlier customer mock-ups were), for the owner to pick a direction. Then its menu,
   item and cart; the other slots fall back to Ninja until built.
5. **More themes**, each one a folder.

## Not in this plan

- The phone app (client_app) and the staff apps keep their one look.
- Merging the items in docs/visual-duplicates.md (a separate owner decision).
