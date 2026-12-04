<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project rules — affiliate-commerce

One Next.js 16 project, two products: the Arabic RTL **store** (`a.com`) and the **partners**
platform (`partners.a.com`: affiliate dashboard + owner admin). See `PLAN.md` for phases.

## Workflow
- Talk to the owner in Egyptian Arabic. Code, comments, commits in English. All UI text Arabic.
- **Never `git push`.** Commit locally at the end of each phase; the owner pushes manually.
- Each phase: `npm run build` + `npm run lint` green → local commit → Arabic summary → wait for "كمل".
- Unknown external facts (EasyOrders fields/statuses, credentials) → stop and ask; never hard-code guesses.

## Next.js 16 specifics
- Middleware is **`proxy.ts`** (export `proxy`). Its matcher excludes `api`, `_next`, static files.
- `cacheComponents: true`: cache with `"use cache"` + `cacheTag`/`revalidateTag`, not `export const revalidate`.
  Anything reading `cookies()`/`headers()` must sit inside `<Suspense>`.
- `LayoutProps<"/route">` / `PageProps<"/route">` are global typed helpers.

## Routing (two domains)
- `partners.*` → rewritten to internal `app/partners/*`. Links inside partners use public paths (`/login`, not `/partners/login`).
- Store host → `app/(store)`. `a.com/partners/*` redirects to `/`.
- Cross-domain links use `partnersUrl()` / `storeUrl()` from `lib/site.ts`.
- Affiliate pages live in `app/partners/(affiliate)/` (gate + nav in the layout); admin in `app/partners/admin/`.
- Affiliate links: proxy rewrites `/r/CODE` and any `?ref=CODE` to `app/api/r/[code]` (click + `mp_ref` cookie + clean redirect).
  Checkout re-checks the click via `resolveAttribution` (`lib/attribution/clicks.ts`).

## Architecture
- ALL EasyOrders calls live in `lib/integrations/easyorders/` behind an interface. API base
  `https://api.easy-orders.net/api/v1/external-apps`, header `Api-Key`, 40 req/min.
- Business logic in `lib/domain/` (pure, typed, unit-testable). Components stay thin.
- DB access via `db()` from `lib/db/prisma.ts` (Prisma 7 + `@prisma/adapter-pg`, client generated to `lib/generated/prisma`).
- Zod for every form, Server Action and route input (`lib/validation/`). No `any`.
- Source of truth: EasyOrders = products/variants/stock/orders/status. Our DB = affiliates, attribution,
  rates, commissions, ledger, payouts, WhatsApp requests, settings, logs. A product sync must never
  overwrite `commission_rate_bp` or `affiliate_enabled`.

## Money (never wrong)
- Integer **piasters** everywhere (`lib/money.ts`); rates in **basis points** (1000 = 10%). Format with `Intl` `ar-EG`.
- commission = store_unit_price × qty × rate (shipping excluded); markup = (affiliate_unit_price − store_unit_price) × qty.
  Snapshot rate + amounts on `order_items` at creation. Never below store price. Link orders have no markup.
- Commission is withdrawable as soon as the order stage becomes `delivered` (`settings.return_window_days = 0`);
  cancelled on cancelled/refused/returned. Status changes go through `applyOrderStatus` (`lib/orders/status.ts`),
  which calls `syncOrderCommission` (`lib/finance/commissions.ts`) in the same transaction; the rules are pure in
  `lib/domain/commission.ts`. Every order create path must call `syncOrderCommission` inside its transaction.
- EasyOrders webhooks (`app/api/webhooks/easyorders`) are never trusted: store a PII-free copy, then re-fetch the order
  (`syncPlatformOrder`, `lib/orders/sync.ts`). Failed events are retried by `/api/cron/reconcile`.
- Checkout never trusts client prices: `priceCart` re-prices from the DB; `placeOrder` is idempotent via `checkout_intents`.
- Wallet = SUM(`ledger_entries`) — append-only (DB trigger). No mutable balance column, ever.
- Payout request: balance check + `payout_hold` in the same serializable transaction. One open request per affiliate (partial unique index).
- Only role `owner` approves/pays payouts or edits money settings. Never deduct shipping from an affiliate.
- DB CHECK constraints in `prisma/migrations/*_init/migration.sql` back these rules; keep them when adding migrations.

## Security & privacy
- `EASYORDERS_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` are server-only (`lib/env.ts` imports `server-only`). Never `NEXT_PUBLIC_`, never log.
- Team permissions: owners manage staff at `/admin/team`; staff get `StaffPermission`s (`lib/auth/permissions.ts`).
  Guard staff features with `requirePermission(perm)`; money (rates, payouts, settings) and team stay `requireOwner()`.
- Auth: Supabase (SSR cookies). Use `lib/auth/session.ts` (`requireActiveAffiliate`, `requirePermission`, `requireStaff`, `requireOwner`)
  in **every** page, Server Action and Route Handler — layouts/gates alone do not protect actions.
- Affiliate queries filter by the session's affiliate id, never a URL param. Affiliates see customer name + last 3 phone digits only.
- RLS is enabled on all tables with no policies (Data API sees nothing); the app uses Prisma server-side.
- Every manual admin change writes `audit_logs` (actor, action, before, after, reason).

## Design & SEO
- Use the tokens in `app/globals.css` (`gold`, `azure`, `navy`, `ink`, `surface*`, …). No new brand colors, no raw hexes in new code.
- Full RTL with logical properties (`ps-`/`pe-`/`start-`/`end-`), visible focus, Arabic numerals via `Intl`.
- SEO on every page: `metadata` title/description, `alternates.canonical`, keywords where relevant; descriptive Arabic
  `alt` (+ `title`) on images; `title` on meaningful links; `next/image` for all photos. Private areas are `noindex`.
- 3D/motion: lazy (`next/dynamic`, `ssr:false`), in-view only, DPR ≤ 1.5, pause when hidden, CSS fallback for weak devices / reduced motion.
