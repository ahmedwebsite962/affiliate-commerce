import "server-only";
import type { PrismaClient } from "@/lib/generated/prisma/client";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { CommercePlatform, PlatformProductDetail } from "@/lib/integrations/platform";
import { PlatformError } from "@/lib/integrations/platform";

/**
 * Catalog sync: platform → our `categories` / `products` / `product_variants` cache.
 *
 * Guarantees
 * - Upserts by external id; never deletes (missing rows → isActive=false; storefront-hidden → eoHidden=true).
 * - NEVER touches our own fields: products.commission_rate_bp, products.affiliate_enabled,
 *   categories.show_in_store.
 * - One sync at a time (atomic insert into sync_runs; stale runs older than 15 min are ignored).
 * - Details (categories, variants, sku) are fetched per product only when the product changed,
 *   within a time budget, so cron runs stay short and the next run continues.
 */

export const CATALOG_CACHE_TAG = "catalog";

export type SyncTrigger = "cron" | "admin" | "cli";

export type SyncStats = {
  categories: number;
  categoriesDeactivated: number;
  products: number;
  productsCreated: number;
  productsUpdated: number;
  productsDeactivated: number;
  detailsFetched: number;
  detailsFailed: number;
  detailsPending: number;
  durationMs: number;
};

export type SyncResult =
  | { status: "succeeded"; runId: string; stats: SyncStats }
  | { status: "skipped"; reason: "already_running" }
  | { status: "failed"; runId: string; error: string };

export type SyncOptions = {
  db: PrismaClient;
  platform: CommercePlatform;
  trigger: SyncTrigger;
  actorId?: string;
  /** Time budget for the per-product detail phase. Default 45s. */
  detailBudgetMs?: number;
  now?: () => number;
};

const STALE_RUN_MS = 15 * 60_000;

async function claimRun(db: PrismaClient, trigger: SyncTrigger, actorId?: string): Promise<string | null> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    INSERT INTO "sync_runs" ("id", "kind", "trigger", "status", "actor_id", "started_at")
    SELECT gen_random_uuid(), 'products', ${trigger}, 'running', ${actorId ?? null}::uuid, now()
    WHERE NOT EXISTS (
      SELECT 1 FROM "sync_runs"
      WHERE "kind" = 'products' AND "status" = 'running'
        AND "started_at" > now() - (${STALE_RUN_MS} * interval '1 millisecond')
    )
    RETURNING "id"`;
  return rows[0]?.id ?? null;
}

/** Keep the platform slug unless another row already owns it; then suffix with the id. */
function pickSlug(slug: string, externalId: string, ownerOfSlug: Map<string, string>): string {
  const owner = ownerOfSlug.get(slug);
  if (!owner || owner === externalId) return slug;
  return `${slug}-${externalId.replace(/[^a-z0-9]/gi, "").slice(0, 6).toLowerCase()}`;
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function syncCategories(db: PrismaClient, platform: CommercePlatform, syncedAt: Date) {
  const cats = await platform.listCategories();
  const existing = await db.category.findMany({
    select: { id: true, eoCategoryId: true, slug: true, name: true, thumb: true, position: true, isActive: true, parentId: true },
  });
  const byExternal = new Map(existing.map((c) => [c.eoCategoryId, c]));
  const slugOwner = new Map(existing.map((c) => [c.slug, c.eoCategoryId]));

  for (const c of cats) {
    const slug = pickSlug(c.slug, c.externalId, slugOwner);
    slugOwner.set(slug, c.externalId);
    const data = { slug, name: c.name, thumb: c.thumb, position: c.position, isActive: true };
    const row = byExternal.get(c.externalId);
    if (!row) {
      const createdRow = await db.category.create({
        data: { eoCategoryId: c.externalId, ...data, lastSyncedAt: syncedAt },
        select: { id: true },
      });
      byExternal.set(c.externalId, { id: createdRow.id, eoCategoryId: c.externalId, parentId: null, ...data });
    } else if (!sameJson({ ...data }, { slug: row.slug, name: row.name, thumb: row.thumb, position: row.position, isActive: row.isActive })) {
      await db.category.update({ where: { id: row.id }, data: { ...data, lastSyncedAt: syncedAt } });
    }
  }

  const idByExternal = new Map([...byExternal.values()].map((r) => [r.eoCategoryId, r.id]));
  for (const c of cats) {
    const row = byExternal.get(c.externalId);
    const parentId = c.parentExternalId ? (idByExternal.get(c.parentExternalId) ?? null) : null;
    if (row && row.parentId !== parentId) {
      await db.category.update({ where: { id: row.id }, data: { parentId } });
    }
  }

  const seen = cats.map((c) => c.externalId);
  const deactivated = await db.category.updateMany({
    where: { eoCategoryId: { notIn: seen }, isActive: true },
    data: { isActive: false },
  });
  return { count: cats.length, deactivated: deactivated.count, idByExternal };
}

async function syncProductSummaries(db: PrismaClient, platform: CommercePlatform, syncedAt: Date) {
  const products = await platform.listProducts();
  const existing = await db.product.findMany({
    select: {
      eoProductId: true, slug: true, name: true, description: true, price: true, salePrice: true, thumb: true,
      images: true, position: true, quantity: true, trackStock: true, isActive: true, eoHidden: true, eoUpdatedAt: true,
    },
  });
  const byExternal = new Map(existing.map((p) => [p.eoProductId, p]));
  const slugOwner = new Map(existing.map((p) => [p.slug, p.eoProductId]));
  let created = 0;
  let updated = 0;

  for (const p of products) {
    const slug = pickSlug(p.slug, p.externalId, slugOwner);
    slugOwner.set(slug, p.externalId);
    // Synced fields only → commissionRateBp / affiliateEnabled are never written here.
    const synced = {
      slug,
      name: p.name,
      description: p.descriptionHtml,
      price: p.price,
      salePrice: p.salePrice,
      thumb: p.thumb,
      images: p.images,
      position: p.position,
      quantity: p.quantity,
      trackStock: p.trackStock,
      isActive: true,
      eoHidden: p.hidden,
      eoUpdatedAt: p.updatedAt,
    } satisfies Prisma.ProductUpdateInput;

    const row = byExternal.get(p.externalId);
    if (!row) {
      await db.product.create({ data: { eoProductId: p.externalId, ...synced, lastSyncedAt: syncedAt } });
      created++;
      continue;
    }
    const { eoProductId: _id, ...current } = row;
    void _id;
    if (!sameJson(synced, current)) {
      await db.product.update({ where: { eoProductId: p.externalId }, data: { ...synced, lastSyncedAt: syncedAt } });
      updated++;
    }
  }

  const seen = products.map((p) => p.externalId);
  const deactivated = await db.product.updateMany({
    where: { eoProductId: { notIn: seen }, isActive: true },
    data: { isActive: false },
  });
  return { count: products.length, created, updated, deactivated: deactivated.count };
}

async function applyDetail(
  db: PrismaClient,
  d: PlatformProductDetail,
  categoryIdByExternal: Map<string, string>,
  syncedAt: Date,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const product = await tx.product.update({
      where: { eoProductId: d.externalId },
      data: {
        name: d.name,
        description: d.descriptionHtml,
        sku: d.sku,
        metaDescription: d.metaDescription,
        price: d.price,
        salePrice: d.salePrice,
        thumb: d.thumb,
        images: d.images,
        quantity: d.quantity,
        trackStock: d.trackStock,
        raw: d.raw as Prisma.InputJsonValue,
        detailsSyncedAt: syncedAt,
      },
      select: { id: true },
    });

    const categoryIds = d.categoryExternalIds
      .map((id) => categoryIdByExternal.get(id))
      .filter((id): id is string => Boolean(id));
    await tx.productCategory.deleteMany({ where: { productId: product.id } });
    if (categoryIds.length) {
      await tx.productCategory.createMany({
        data: categoryIds.map((categoryId) => ({ productId: product.id, categoryId })),
        skipDuplicates: true,
      });
    }

    const seenVariants: string[] = [];
    for (const v of d.variants) {
      seenVariants.push(v.externalId);
      const data = {
        label: v.label,
        props: v.props as Prisma.InputJsonValue,
        price: v.price,
        salePrice: v.salePrice,
        quantity: v.quantity,
        isActive: true,
      };
      await tx.productVariant.upsert({
        where: { eoVariantId: v.externalId },
        create: { eoVariantId: v.externalId, productId: product.id, ...data },
        update: data,
      });
    }
    await tx.productVariant.updateMany({
      where: { productId: product.id, eoVariantId: { notIn: seenVariants }, isActive: true },
      data: { isActive: false },
    });
  });
}

export async function syncCatalog(opts: SyncOptions): Promise<SyncResult> {
  const { db, platform, trigger } = opts;
  const now = opts.now ?? Date.now;
  const startedAt = now();
  const budget = opts.detailBudgetMs ?? 45_000;

  const runId = await claimRun(db, trigger, opts.actorId);
  if (!runId) return { status: "skipped", reason: "already_running" };

  try {
    const syncedAt = new Date(startedAt);
    const cats = await syncCategories(db, platform, syncedAt);
    const prods = await syncProductSummaries(db, platform, syncedAt);

    // Products whose details are missing or older than their platform update.
    const stale = await db.$queryRaw<{ eo_product_id: string }[]>`
      SELECT "eo_product_id" FROM "products"
      WHERE "is_active" = true
        AND ("details_synced_at" IS NULL OR ("eo_updated_at" IS NOT NULL AND "eo_updated_at" > "details_synced_at"))
      ORDER BY "details_synced_at" ASC NULLS FIRST, "position" ASC`;

    let fetched = 0;
    let failed = 0;
    for (const { eo_product_id } of stale) {
      if (now() - startedAt > budget) break;
      try {
        const detail = await platform.getProduct(eo_product_id);
        await applyDetail(db, detail, cats.idByExternal, new Date(now()));
        fetched++;
      } catch (e) {
        failed++;
        if (e instanceof PlatformError && e.status === 429) break; // out of quota: resume next run
        if (e instanceof PlatformError && e.status === 404) {
          await db.product.update({ where: { eoProductId: eo_product_id }, data: { isActive: false } });
        }
      }
    }

    const stats: SyncStats = {
      categories: cats.count,
      categoriesDeactivated: cats.deactivated,
      products: prods.count,
      productsCreated: prods.created,
      productsUpdated: prods.updated,
      productsDeactivated: prods.deactivated,
      detailsFetched: fetched,
      detailsFailed: failed,
      detailsPending: Math.max(stale.length - fetched, 0),
      durationMs: now() - startedAt,
    };
    await db.syncRun.update({
      where: { id: runId },
      data: { status: "succeeded", stats, finishedAt: new Date(now()) },
    });
    return { status: "succeeded", runId, stats };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    await db.syncRun.update({
      where: { id: runId },
      data: { status: "failed", error: message.slice(0, 1000), finishedAt: new Date(now()) },
    });
    return { status: "failed", runId, error: message };
  }
}
