# CLAUDE.md — MORI Lifestyle Store

> A playful Japanese-inspired lifestyle e-commerce store. **Little Things, Better Days.**
> Portfolio-grade full stack project: Next.js App Router + Supabase + Stripe (test mode).

## Current Status

**Core e-commerce, all 4 stages implemented (catalog, cart, auth & profile, checkout & orders).** Everything runs on Supabase Cloud, project `tcwnvjaimihnlmxoxwzl` (Tokyo, ap-northeast-1); all 10 migrations are applied; `npm run db:verify-rls` (15/15), `npm run db:verify-orders` (26/26) and `npm run db:verify-admin` (107/107) pass, and `npm run test:e2e` covers the critical flows. **Admin is complete** (dashboard, products, categories, inventory, orders, coupons, members). The wishlist is account-based (`wishlist_items`). Design system and zh-TW localization are complete. Core features follow the user's 4-stage order (Roadmap §1 note): ① catalog ✅ → ② cart ✅ → ③ auth & profile ✅ → ④ checkout & orders ✅. The catalog is read from Supabase through `src/features/catalog/queries.ts` (server-only, `use cache`); env goes in `.env.local` (template `.env.example`). Confirmed decisions: A1 simulated payment, A2 TWD, A3 zh-TW, A4 login required for checkout, B3 npm. Remaining open decisions are in [docs/DEVELOPMENT_ROADMAP.md §5](docs/DEVELOPMENT_ROADMAP.md#5-待確認技術決策). A stage is done only when typecheck, lint, tests and build pass.

**Next.js 16.5 with `cacheComponents` and `partialPrefetching` enabled.** APIs differ from older versions: read [AGENTS.md](AGENTS.md) and the docs in `node_modules/next/dist/docs/` before using a Next.js API.

## Source of Truth

| Topic | Document |
|---|---|
| Features, roles, acceptance criteria | [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) |
| Architecture, folder layout, data flow, security | [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md) |
| Tables, RLS, RPC functions, indexes | [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) |
| Tokens, components, motion, a11y | [docs/UI_DESIGN_SYSTEM.md](docs/UI_DESIGN_SYSTEM.md) |
| Phases, acceptance criteria, open decisions | [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) |

If code and docs disagree, stop and ask; update the doc in the same PR when a decision changes.

## Commands

Package manager is currently **npm** (pnpm is not installed on this machine; switching is pending decision B3).

```bash
npm run dev              # Next.js dev server
npm run build            # production build
npm run lint             # ESLint
npm run typecheck        # next typegen + tsc --noEmit
npm run check:contrast   # WCAG contrast check of design-token pairs
npm test                 # Vitest + RTL (unit + component), `npm run test:watch` to watch
npm run db:check         # verify .env.local reaches the Supabase Cloud project (prints no keys)
npm run db:new -- <name> # new migration in supabase/migrations/
npm run db:push          # apply migrations to the linked Cloud project (CLI 3 needs --remote; already in the script)
npm run db:types         # regenerate src/types/database.ts from the linked project
npm run db:verify-rls    # live RLS check: 2 temporary users, A vs B vs anon, then deleted (needs SUPABASE_SECRET_KEY)
npm run db:verify-orders # live checkout check: temp users + product (stock 1) + coupon, concurrency/RLS/pay/cancel/expiry, then deleted
npm run db:verify-admin # live admin check: temp customer + admin, admin RPCs, product CRUD, product_images RLS, Storage policies, then deleted
npm run admin:grant -- <email> [--revoke] [--confirm]  # make an account admin (secret key; next page load). --confirm also confirms your own email if the link expired
# Supabase CLI login token is in Windows Credential Manager: CLI commands that reach Cloud must run outside the sandbox.
npm run test:e2e         # Playwright against `next start -p 3100` (run `npm run build` first): temp users / order via the secret key, removed afterwards
# planned (not set up yet): db:test
```

## Catalog Rules

- Pages read catalog data only through `features/catalog/queries.ts` (async, cached, tag `catalog`). The DB is reached only in `features/catalog/source.ts` (cookie-less anon client `lib/supabase/public.ts`); tests swap it for `source.mock.ts` (built from `mock-data.ts`, which also generates the seed) in `src/test/setup.ts`. Never import `mock-data.ts` from components.
- Proxy's slug check (`slugs.ts`) keeps a 60 s in-memory list and fails open if the DB is unreachable.
- Price and stock live on **variants**; product price / stock / variant count are derived (`utils/derive.ts`), like DB triggers.
- List state lives in the URL, parsed by `catalogSearchParamsSchema` (invalid values fall back to defaults, never throw). Build links with `buildCatalogHref`.
- Read `searchParams` / uncached data inside `<Suspense>` so the page shell stays static (Cache Components).
- With Cache Components, `notFound()` after the shell streams gives a 200 (soft 404). Real 404s for unknown slugs come from `src/proxy.ts`.

## Auth Rules

- Next.js 16 uses `src/proxy.ts` (no `middleware.ts`). Proxy refreshes the Supabase session (`lib/supabase/update-session.ts`, skipped when there is no `sb-*-auth-token` cookie), guards `/account/*`, bounces signed-in users off login/register, then does the catalog 404 rewrite. Guards are UX; pages and actions re-check.
- Server: `lib/auth.ts` (`getCurrentUser` / `requireUser`, via `getClaims()`) is the only way to read the session. It reads cookies → call it inside `<Suspense>`.
- Auth mutations are Server Actions in `features/auth/actions.ts` (publishable key only). Sign-up / reset answers never reveal whether an email exists. `?next=` always goes through `safeNextPath()` (`lib/safe-redirect.ts`).
- Email links land on `/auth/confirm` (token hash, recommended templates) or `/auth/callback` (PKCE code, default templates).
- **New tables get no privileges by default** on this Supabase project (not even `service_role`). Every migration that creates a table must `grant` explicitly to `anon` / `authenticated` (only what RLS should allow) and `service_role` — see `20261221150000_profiles_service_role_grants.sql`.
- `profiles`: members read/update only their own row and only `display_name`, `phone`, `avatar_url` (column grants + RLS + `protect_profile_role` trigger). Rows are created by the `on_auth_user_created` trigger; role is never read from sign-up metadata.

## Cart Rules

- The guest cart (Zustand, persisted as `mori-guest-cart`) stores **only `{ variantId, quantity }`**. Names, prices, stock and totals always come from the server quote; never persist or trust display data from the browser.
- Reads go through the Route Handler `POST /api/cart/quote` (`useCartQuote`, TanStack Query). Server Functions run one at a time, so use them only for mutations: `addToCartAction` / `updateCartItemAction` check live stock via `features/catalog/inventory.ts` (uncached, server-only).
- Cart pricing in `features/cart/utils/quote.ts` is an estimate for the cart page (quantity ≤ min(stock, 10), NT$ 80 shipping, free from NT$ 1,200). The authoritative amounts come from Postgres (`quote_checkout` / `place_order`).
- Cart ids are DB variant UUIDs; store v4 drops older mock ids.
- Other features import the cart only through `@/features/cart` (`index.ts`).

## Wishlist Rules

- Saved products live in `wishlist_items` (own rows only; insert only for products visible in the shop; max 100 per member). Reads: `GET /api/wishlist` → TanStack Query keyed by the viewer id (`features/wishlist/viewer.ts`, set by `WishlistSession` in ShopChrome). Writes: `setWishlistItemAction` (explicit `saved` state, optimistic).
- Signed-out hearts store the product id in `mori-wishlist-pending` and go to login; `useWishlistPendingSync` (Header) saves it after login.
## Checkout & Order Rules

- Checkout sends only variant ids, quantities, shipping choice (address id or pickup), coupon code and note. `quote_checkout` (via `POST /api/checkout/quote`) and `place_order` compute every amount and lock stock; actions never accept prices.
- DB functions raise `MORI_*` errors; map them in `features/checkout/errors.ts` (zh-TW copy), never show raw DB messages.
- Payment is simulated (`pay_order_simulated`, decision A1); purchased lines are removed from the browser cart only after success. Pending orders expire after 30 min (expired on next read/pay/place).
- `/checkout` and `/account/*` are login-only in Proxy; order pages read params and the session inside `<Suspense>`.

- Run Vitest from PowerShell (`D:\…`): Git Bash's lowercase `d:/` path makes Vitest load its runner twice ("failed to find the current suite").

## Admin Rules

- `/admin/*` uses its own layout (`features/admin/shell`). Proxy rewrites non-admins (signed out or customer) to 404, never to login. Pages call `requireAdmin()` (404), Server Actions call `getAdminUser()` (FORBIDDEN), admin RPCs call `private.assert_admin()` (`MORI_FORBIDDEN`), and RLS / Storage policies check `is_admin()` again.
- Admin writes go through `security definer` RPCs (`admin_save_product`, `admin_set_product_status`, `admin_delete_product`) or admin-only RLS; map `MORI_*` errors in `features/admin/errors.ts`. Every successful catalog change calls `updateTag(CATALOG_TAG)`.
- The product form sends the **raw** RHF input (`getValues()`) so the action re-parses it with the same schema; stock changes are audited in `inventory_adjustments` by the RPC.
- Product images: the browser uploads to bucket `product-images` at `{productId}/{uuid}.{ext}`, then `addProductImageAction` records the row (max 8; the first is the cover). Deleting a row or product also removes its files.
- Stock changes outside the product form go through `admin_adjust_inventory` (restock +n / damaged −n / stock count = n, computed under a row lock); never write `inventory_adjustments` directly. Categories are written only by the `admin_*_category` RPCs; their icon / tint must be one of the storefront sets.
- Order status changes go only through `admin_update_order_status` (UI shows `nextStatuses()` from `features/admin/orders/schemas.ts`; admins never set `paid`; shipping needs a tracking number). The product form never sends stock for existing variants; `admin_save_product` keeps it.
- Coupons are read by admins through RLS and written only by `admin_save_coupon` / `admin_delete_coupon` (a used coupon keeps its code and cannot be deleted). Member emails come from `admin_list_users` / `admin_get_user` (auth.users is not exposed); roles change only through `admin_set_user_role`, never your own. The header's 後台管理 link (`components/layout/admin-shortcut.tsx`) is convenience only.
- Admin list state (`q`, filters, `page`) lives in the URL; build links with `buildAdminHref`; search text goes through `toIlikePattern`.
- Dynamic storefront routes (`/products/[slug]`, `/categories/[slug]`) await `params` inside `<Suspense>`: items created after the build get the App Shell, then an ISR entry.

## Design System Rules

- Tokens live only in `src/app/globals.css`. Tailwind's default palette is removed — use semantic tokens (`bg-canvas`, `text-fg-muted`, `bg-primary`); palette steps (`sakura-200`) only for tints, badges and illustration.
- When adding a text/background color pair, add it to `scripts/check-contrast.mjs` and keep it passing.
- New custom token names (font sizes, shadows, easings, animations) must also be registered in `src/lib/utils.ts` (tailwind-merge config).
- Every product image goes through `ProductMedia` (fixed 4:5).
- Inside stretched-link cards, never add `isolate`/`transform` to an ancestor of the overlaid buttons (see UI_DESIGN_SYSTEM §12).
- Showcase every new UI component and its states on `/styleguide`.

## Language & Locale (zh-TW)

- The UI language is **Traditional Chinese (Taiwan)**. No Simplified Chinese, no Mainland-China terms. Follow the fixed terminology table in UI_DESIGN_SYSTEM §9.
- All UI copy lives in `src/lib/i18n/zh-TW.ts`; components use `import { t } from "@/lib/i18n"`. Do not hard-code UI strings in components. A future `en.ts` must `satisfies Messages`.
- Kept in English on purpose: the brand name "MORI Lifestyle Store" and the tagline "Little Things, Better Days." (wrapped in `lang="en"`, with a Chinese subtitle). Japanese is decoration only (`lang="ja"` + `aria-hidden`).
- Prices: `formatPrice()` → `NT$ 1,280`. Dates: `formatDate()` / `formatDateTime()` → `2026/12/21`, Asia/Taipei. Both live in `src/lib/format.ts`; never call `toLocaleString` ad hoc.
- Taiwan address and mobile-phone validation lives in `src/lib/taiwan.ts`. Reuse it; do not redefine it.
- Wrap short Chinese strings that must not break (counts, badges, button labels) in `whitespace-nowrap`, and check them at 375px.

## Architecture Rules (non-negotiable)

1. **The database is the security boundary.** Every table has RLS enabled with explicit policies. UI hiding and route guards are UX, not security.
2. **Never trust the client with money or stock.** Prices, totals, discounts, and inventory changes are computed only inside Postgres functions (`place_order`, `mark_order_paid`, `cancel_order`, …) in a single transaction. Server Actions never accept price/total arguments.
3. **Validate twice.** Share one Zod schema between the form (RHF) and the Server Action; always re-parse on the server.
4. **Server-first.** Default to Server Components. Add `"use client"` only for interactivity, and keep client islands small.
5. **State ownership:**
   - Server data in RSC or **TanStack Query** — never duplicated in Zustand.
   - **Zustand** only for UI state (drawer open, toasts) and the guest cart (persisted).
   - URL search params for filters, sort, and pagination.
6. **Secrets stay on the server.** `lib/supabase/admin.ts` and `lib/stripe/server.ts` start with `import 'server-only'`. Only `NEXT_PUBLIC_*` values may reach the client. All env vars go through `src/lib/env.ts`.
7. **Authorize with `supabase.auth.getUser()` / `getClaims()`** on the server, never with an unverified `getSession()`.
8. **Schema changes only via `supabase/migrations/`**, followed by `npm run db:types`. Never edit `src/types/database.ts` by hand.
9. **`security definer` functions** must `set search_path = ''`, use fully qualified names, and check `auth.uid()` / `is_admin()` themselves.
10. **Webhooks** verify the Stripe signature and are idempotent through `stripe_events`.
11. **Redirects** (`?next=`) accept only same-site relative paths (start with `/`, not `//`).

## Code Conventions

- TypeScript `strict`; no `any` (use `unknown` + narrowing). No non-null `!` without a comment.
- Organize by feature: `src/features/<domain>/{components,actions.ts,queries.ts,hooks.ts,schemas.ts,store.ts}`. Features do not import another feature's internals; share via `components/`, `lib/`, or a feature's `index.ts`.
- `app/**/page.tsx` stays thin: fetch data + compose feature components.
- Server Actions return `ActionResult<T>` (`{ ok: true, data } | { ok: false, error: { code, message, fieldErrors? } }`); throw only for unexpected errors.
- Money is an integer in the smallest currency unit; format only with `lib/money.ts`.
- Naming: components `PascalCase.tsx`, everything else `kebab-case.ts`; hooks `useX`; Server Actions `verbNounAction`; DB is `snake_case`.
- Styling: Tailwind with **semantic design tokens only** (`bg-primary`, `text-muted`) — no raw hex values or arbitrary colors in components. Use `cn()` and `cva` for variants.
- Animation: Framer Motion via `LazyMotion` + `m.*`; animate only `transform`/`opacity`; always respect `useReducedMotion()`.
- Accessibility: every interactive element is keyboard reachable with a visible `:focus-visible` ring; icon-only buttons need `aria-label`; decorative illustrations get `aria-hidden`; pastel colors are never used for text.
- Every data view handles **loading, empty, and error** states (empty/error states use the Moko mascot).
- Copy follows the voice and tone in UI_DESIGN_SYSTEM §9.

## Testing Expectations

- Domain logic (`lib/`, `features/*/utils`, Zod schemas): Vitest unit tests.
- Interactive components: RTL + MSW (user-event, query by role/label, not test ids).
- New RLS policy or DB function: pgTAP test in `supabase/tests/` covering anon, customer A vs. B, and admin.
- Critical flows (search & filters, cart, login, wishlist, purchase, admin → storefront, access denial, other members' orders, RWD / a11y smoke): Playwright in `e2e/` (`npm run test:e2e`, one worker, shared cloud data cleaned up in `global-teardown.ts`). Never weaken an assertion to make a run pass.
- Run `npm run typecheck && npm run lint && npm test && npm run build` before declaring a task complete; report failures honestly.

## Git

- Conventional Commits (`feat(cart): …`, `fix(db): …`). Short-lived feature branches → PR → squash merge into `main`.
- Never commit `.env*` files (except `.env.example`) or Supabase/Stripe secrets.

## Do Not

- Do not skip phases or start a later phase's features early.
- Do not disable RLS, ESLint rules, or TypeScript checks to make something work.
- Do not use the Supabase secret (service role) key outside webhooks, cron, and seeding scripts.
- Do not add new dependencies without stating why; prefer what is already in the stack.
- Do not recreate a third-party brand's look or characters; Moko and all illustrations are original.
