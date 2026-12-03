"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import type { AdminActionResult } from "./affiliates";

const schema = z
  .object({
    productIds: z.array(z.uuid()).min(1).max(500),
    /** Percent (e.g. 12.5). null clears the rate (product leaves the affiliate catalog). */
    ratePercent: z.number().min(0).max(90).multipleOf(0.01).nullable().optional(),
    affiliateEnabled: z.boolean().optional(),
  })
  .refine((v) => v.ratePercent !== undefined || v.affiliateEnabled !== undefined, "لا يوجد تغيير");

/**
 * Owner-only: set commission rate and/or the affiliate switch for one or many products.
 * Every rate change is written to commission_rate_history and audit_logs. Existing orders keep
 * their snapshot — only new orders use the new rate.
 */
export async function updateProductsAffiliateAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "قيمة العمولة لازم تكون بين 0 و 90%." };
  const { productIds, ratePercent, affiliateEnabled } = parsed.data;
  const newRateBp = ratePercent === undefined ? undefined : ratePercent === null ? null : Math.round(ratePercent * 100);

  if (affiliateEnabled === true && newRateBp === null) return { ok: false, message: "مينفعش تفعّل منتج من غير عمولة." };

  const changed = await db().$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, commissionRateBp: true, affiliateEnabled: true },
    });
    let n = 0;
    for (const p of products) {
      const data: { commissionRateBp?: number | null; affiliateEnabled?: boolean } = {};
      if (newRateBp !== undefined && newRateBp !== p.commissionRateBp) data.commissionRateBp = newRateBp;
      const rateAfter = data.commissionRateBp !== undefined ? data.commissionRateBp : p.commissionRateBp;
      if (affiliateEnabled !== undefined && affiliateEnabled !== p.affiliateEnabled) {
        // Enabling needs a rate; skip products that still have none.
        if (affiliateEnabled && rateAfter === null) continue;
        data.affiliateEnabled = affiliateEnabled;
      }
      if (rateAfter === null && p.affiliateEnabled && data.affiliateEnabled === undefined) data.affiliateEnabled = false;
      if (Object.keys(data).length === 0) continue;

      await tx.product.update({ where: { id: p.id }, data });
      if (data.commissionRateBp !== undefined) {
        await tx.commissionRateHistory.create({
          data: { productId: p.id, oldRateBp: p.commissionRateBp, newRateBp: data.commissionRateBp, changedById: actor.id },
        });
      }
      await writeAudit(tx, {
        actorId: actor.id,
        action: "product.affiliate_update",
        entityType: "product",
        entityId: p.id,
        before: { commissionRateBp: p.commissionRateBp, affiliateEnabled: p.affiliateEnabled },
        after: data,
      });
      n += 1;
    }
    return n;
  });
  revalidatePath("/partners/admin/products");
  return { ok: true, message: changed ? `اتعدّل ${changed} منتج.` : "مفيش تغيير." };
}
