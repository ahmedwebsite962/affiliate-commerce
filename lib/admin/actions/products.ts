"use server";

import { z } from "zod";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";

const schema = z
  .object({
    productIds: z.array(z.uuid()).min(1).max(500),
    /** Percent (e.g. 12.5). null clears the rate (product leaves the affiliate catalog). */
    ratePercent: z.number().min(0).max(90).multipleOf(0.01).nullable().optional(),
    affiliateEnabled: z.boolean().optional(),
  })
  .refine((v) => v.ratePercent !== undefined || v.affiliateEnabled !== undefined, "لا يوجد تغيير");

export type ProductAffiliateState = { id: string; commissionRateBp: number | null; affiliateEnabled: boolean };
export type UpdateProductsResult =
  | { ok: true; message: string; products: ProductAffiliateState[] }
  | { ok: false; message: string };

/**
 * Owner-only: set commission rate and/or the affiliate switch for one or many products.
 * Every rate change is written to commission_rate_history and audit_logs. Existing orders keep
 * their snapshot — only new orders use the new rate.
 */
export async function updateProductsAffiliateAction(input: unknown): Promise<UpdateProductsResult> {
  const actor = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "قيمة العمولة لازم تكون بين 0 و 90%." };
  const { productIds, ratePercent, affiliateEnabled } = parsed.data;
  const newRateBp = ratePercent === undefined ? undefined : ratePercent === null ? null : Math.round(ratePercent * 100);

  if (affiliateEnabled === true && newRateBp === null) return { ok: false, message: "مينفعش تفعّل منتج من غير عمولة." };

  const { changed, skipped, products } = await db().$transaction(async (tx) => {
    const current = await tx.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, commissionRateBp: true, affiliateEnabled: true },
    });
    type Data = { commissionRateBp?: number | null; affiliateEnabled?: boolean };
    const changes: { p: (typeof current)[number]; data: Data }[] = [];
    let skipped = 0;
    for (const p of current) {
      const data: Data = {};
      if (newRateBp !== undefined && newRateBp !== p.commissionRateBp) data.commissionRateBp = newRateBp;
      const rateAfter = data.commissionRateBp !== undefined ? data.commissionRateBp : p.commissionRateBp;
      if (affiliateEnabled !== undefined && affiliateEnabled !== p.affiliateEnabled) {
        // Enabling needs a rate; skip products that still have none.
        if (affiliateEnabled && rateAfter === null) skipped += 1;
        else data.affiliateEnabled = affiliateEnabled;
      }
      if (rateAfter === null && p.affiliateEnabled && data.affiliateEnabled === undefined) data.affiliateEnabled = false;
      if (Object.keys(data).length > 0) changes.push({ p, data });
    }

    // Batched writes: one UPDATE per distinct change (usually one), one INSERT each for history and audit.
    const groups = new Map<string, { data: Data; ids: string[] }>();
    for (const { p, data } of changes) {
      const k = JSON.stringify(data);
      const g = groups.get(k) ?? { data, ids: [] };
      g.ids.push(p.id);
      groups.set(k, g);
    }
    for (const g of groups.values()) await tx.product.updateMany({ where: { id: { in: g.ids } }, data: g.data });

    const rateChanges = changes.filter((c) => c.data.commissionRateBp !== undefined);
    if (rateChanges.length) {
      await tx.commissionRateHistory.createMany({
        data: rateChanges.map(({ p, data }) => ({
          productId: p.id, oldRateBp: p.commissionRateBp, newRateBp: data.commissionRateBp ?? null, changedById: actor.id,
        })),
      });
    }
    if (changes.length) {
      await tx.auditLog.createMany({
        data: changes.map(({ p, data }) => ({
          actorId: actor.id,
          action: "product.affiliate_update",
          entityType: "product",
          entityId: p.id,
          before: { commissionRateBp: p.commissionRateBp, affiliateEnabled: p.affiliateEnabled },
          after: data,
        })),
      });
    }

    const products = current.map((p) => {
      const c = changes.find((x) => x.p.id === p.id)?.data ?? {};
      return {
        id: p.id,
        commissionRateBp: c.commissionRateBp !== undefined ? c.commissionRateBp : p.commissionRateBp,
        affiliateEnabled: c.affiliateEnabled ?? p.affiliateEnabled,
      };
    });
    return { changed: changes.length, skipped, products };
  });

  const message = [
    changed ? `اتعدّل ${changed} منتج.` : "مفيش تغيير.",
    skipped ? `${skipped} منتج متفعّلش لأن مالوش عمولة.` : "",
  ].filter(Boolean).join(" ");
  return { ok: true, message, products };
}
