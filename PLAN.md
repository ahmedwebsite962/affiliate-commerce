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
- [ ] Home, category, product, search, cart, checkout (COD), success, tracking by phone
- [ ] Shipping price by governorate (EasyOrders has no GET for shipping areas → admin-managed table)
- [ ] Create order in EasyOrders + local order in one server action; idempotency guard
- [ ] Search page (`/search`), sitemap.xml, robots.txt
- [ ] Blog (source TBD — EasyOrders has no blog/pages API)

## Phase 4 — Partners core
- [ ] Landing, registration approval flow, affiliate dashboard (profile page), catalog, my products
- [ ] WhatsApp requests (affiliate + admin inbox + create order at affiliate price)
- [ ] Links: `?ref=` + `/r/[code]`, click tracking, 30-day httpOnly cookie, global + per-affiliate toggles

## Phase 5 — Money
- [ ] Webhooks (secret header, dedupe, re-fetch order), status mappings UI, commission state machine
- [ ] Ledger, wallet, payouts (serializable tx, owner-only approve/pay, receipts in Storage)
- [ ] Crons: release-commissions, reconcile-orders; fraud flags; audit logs; admin finance screens

## Phase 6 — Wow layer
- [ ] Intro splash, 3D rotating logo (needs SVG logo), 3D cards/stage/hero, motion system, perf pass

## Phase 7 — Hardening
- [ ] Unit tests `lib/domain`, Playwright e2e, security review, Vercel deploy guide (2 domains + crons)

## Open questions for the owner
1. Supabase connection strings + keys.
2. Real EasyOrders status list / meaning (esp. `returning_from_delivery`, `request_refund`).
3. SVG logo for the 3D logo.
4. Shipping prices per governorate (no read API in EasyOrders).
5. 180/233 products are hidden in EasyOrders → treated as not for sale. Confirm.
6. Blog source (EasyOrders has no articles API).
7. Category "كل المنتجات" shows as a normal category — hide it from the store?
