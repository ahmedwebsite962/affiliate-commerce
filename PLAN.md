# affiliate-commerce — Plan

Store (`a.com`) + Partners platform (`partners.a.com`) in one Next.js 16 project.
EasyOrders = products/orders/shipping. Our Postgres = affiliates, commissions, money.

Each phase ends with `npm run build` + `npm run lint` green, a **local** commit (never pushed — the owner pushes manually), and an Arabic summary. Next phase starts only after "كمل".

## Phase 1 — Foundation
- [x] Inspect project, extract design tokens (`app/globals.css` `@theme`), replace hard-coded hexes
- [x] `.env.local` / `.env.example`, `.gitignore` check, EasyOrders key test (`GET /products` → 200, 233 products)
- [x] Folder restructure (`components/store|partners|admin|three|ui`, `lib/*`)
- [x] `proxy.ts` (Next 16's middleware): two hosts, `/partners/*` blocked on store
- [x] Prisma schema (18 tables) + init migration with CHECKs, partial unique, append-only triggers, RLS
- [x] Seed (settings + status mappings; Arabic demo data with `SEED_DEMO=1`), `user:set-role` script
- [x] Supabase Auth (SSR cookies), roles owner/staff/affiliate, gates, login/register/pending pages
- [ ] **Blocked on owner:** Supabase project → run `npm run db:migrate && npm run db:seed`
- [ ] **Blocked on owner:** confirm EasyOrders status list (seeded from the API docs)

## Phase 2 — EasyOrders products
- [x] Typed client: `Api-Key`, timeout, retry/backoff (GET only; POST only on 429), X-Ratelimit-* aware
- [x] Platform-neutral interface (`lib/integrations/platform.ts`) + EasyOrders implementation + mappers
- [x] Categories synced (31, tree) + product↔category links; variants supported (none in store yet)
- [x] Incremental sync: 1 list call (limit=300) + per-product details only when `updated_at` changed, time-budgeted
- [x] Own fields never overwritten (verified); missing → inactive; cost price `expense` never stored
- [x] `/api/cron/sync-products` (15 min, Bearer CRON_SECRET, `vercel.json`) + admin "مزامنة الآن" + `npm run sync:products`
- [x] Store home / product (`/p/[slug]`) / category (`/category/[slug]`) from DB with `"use cache"` + tag; JSON-LD, canonical, breadcrumbs
- [x] `data/mockProducts.ts` deleted
- [ ] **Blocked on owner:** DATABASE_URL / DIRECT_URL → `npm run db:migrate && npm run db:seed && npm run sync:products`

## Phase 3 — Store
- [x] Cart (localStorage, server re-pricing), checkout (COD), success page, tracking by phone + order number
- [x] Shipping price by governorate (`shipping_rates`, seeded defaults; admin editor in Phase 5)
- [x] `placeOrder`: idempotency intent → re-price from DB → EasyOrders `POST /orders` → local order + items in one tx
- [x] Search page (`/search`, Arabic-normalized), sitemap.xml, robots.txt
- [x] Hidden EasyOrders products shown (setting `show_hidden_products`), "كل المنتجات" category hidden
- [x] Blog from EasyOrders "إدارة المدونات" via the public storefront `GET /articles` (Origin header = `EASYORDERS_STOREFRONT_ORIGIN`): `/blog`, `/blog/[slug]`, latest 5 on home
- [ ] Live order creation — needs an API key with `orders:create` (current key → 403)

## Phase 4 — Partners core
- [x] Affiliate area (`app/partners/(affiliate)`): profile dashboard with periods (Cairo time), catalog, my products, WhatsApp requests, settings
- [x] Links: `?ref=CODE` on any store URL + `/r/CODE?to=slug` → `/api/r/[code]`: click (bots ignored, 30-min dedupe, IP flood cap, hashed IP), 30-day httpOnly `mp_ref` cookie, last click; global + per-affiliate switches re-checked at checkout
- [x] Checkout attribution (`source=link`, store price, rate snapshot, self-purchase flag)
- [x] WhatsApp: WA-<n> request + prefilled wa.me; admin inbox → create order at affiliate price (markup cap) or link an order made in EasyOrders; cancel with reason
- [x] Admin: affiliates (approve/reject/suspend/reactivate, link switch, notes, same profile page), orders + "ربط طلب موجود" (manual code, or EasyOrders `metadata.referral_code`), owner-only rates (bulk + history) and settings; all audit-logged
- [x] Team & permissions: multiple owners, staff with chosen permissions, account disable (`/admin/team`, audit-logged)
- [ ] Order routing decision: our checkout (needs `orders:create`) vs redirect to the EasyOrders storefront with `?ref=` (verified: EO stores it as `metadata.referral_code`)

## Phase 5 — Money
- [x] Webhook `/api/webhooks/easyorders` (`secret` header, sha256 dedupe, PII-free event copy, always re-fetch the order). Unknown order + `referral_code` of an active affiliate → imported as a link order
- [x] Commission state machine (`lib/domain/commission.ts`): pending → approved on delivery (or holding until the return window ends) → reversed on return; cancelled on cancel/refuse; fraud-flagged orders wait for the owner
- [x] Ledger + wallet (`lib/finance`), affiliate `/wallet` (balance, payout request, methods, history), owner `/admin/payouts` (review / paid with ref + receipt in private Storage bucket / reject → release) and `/admin/finance` (overview, review queue, cancel/reverse, manual adjustments)
- [x] Cron `/api/cron/reconcile` (hourly via GitHub Actions `.github/workflows/reconcile.yml`; daily on Vercel because Hobby allows daily crons only): retry failed webhooks, refresh stale open orders, release eligible commissions
- [x] Fraud flags (self purchase, same phone same day), delivery-rate watch on the admin affiliate page; owner settings for money rules, status mappings and shipping prices
- [ ] Owner: create the EasyOrders webhook (URL + secret → `EASYORDERS_WEBHOOK_SECRET`) once deployed

## Phase 6 — Wow layer
- [ ] Intro splash, 3D rotating logo (needs SVG logo), 3D cards/stage/hero, motion system, perf pass

## Phase 7 — Hardening
- [ ] Unit tests `lib/domain`, Playwright e2e, security review, Vercel deploy guide (2 domains + crons)

## Decisions (owner, 2026-12-04)
- Statuses: قيد المراجعة، تم التأكيد، جاري الشحن، تم التسليم، ملغي، مرتجع.
- Commission becomes withdrawable as soon as the order is **delivered** (`return_window_days = 0`);
  cancelled on ملغي / مرتجع.
- Shipping: default prices per governorate, owner edits them from the dashboard.
- Hidden EasyOrders products are shown for now; "كل المنتجات" category hidden.
- Current EasyOrders catalog is a test account; the real store is skincare (key swap later → full re-sync).

## Open questions for the owner
1. EasyOrders support: enable `orders:create` (asked 2026-12-04). New API key with `orders:create` + `orders:read` (+ blog permission if offered).
2. When switching to the client account: set `EASYORDERS_STOREFRONT_ORIGIN` to their store URL.
3. SVG logo for the 3D logo.
