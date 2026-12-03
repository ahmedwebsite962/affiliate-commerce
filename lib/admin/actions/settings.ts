"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requireOwner } from "@/lib/auth/session";
import { CATALOG_CACHE_TAG } from "@/lib/catalog/sync";
import { db } from "@/lib/db/prisma";
import { toInternationalEg } from "@/lib/domain/whatsapp";
import type { AdminActionResult } from "./affiliates";

const schema = z.object({
  affiliateLinksEnabled: z.boolean(),
  refCookieDays: z.number().int().min(1).max(90),
  ownerWhatsapp: z.string().trim().max(20),
  /** Percent of the store price; null = no cap. */
  maxMarkupPercent: z.number().min(0).max(1000).nullable(),
  showHiddenProducts: z.boolean(),
});

/** Owner-only settings for Phase 4 (links, cookie window, owner WhatsApp, markup cap, hidden products). */
export async function updateSettingsAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "راجع القيم المدخلة." };
  const v = parsed.data;
  const wa = v.ownerWhatsapp ? toInternationalEg(v.ownerWhatsapp.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))) : null;
  if (v.ownerWhatsapp && !wa) return { ok: false, message: "رقم واتساب الإدارة لازم يكون موبايل مصري صحيح." };

  const data = {
    affiliateLinksEnabled: v.affiliateLinksEnabled,
    refCookieDays: v.refCookieDays,
    ownerWhatsapp: wa,
    maxMarkupBp: v.maxMarkupPercent === null ? null : Math.round(v.maxMarkupPercent * 100),
    showHiddenProducts: v.showHiddenProducts,
  };
  const before = await db().settings.findUniqueOrThrow({
    where: { id: 1 },
    select: { affiliateLinksEnabled: true, refCookieDays: true, ownerWhatsapp: true, maxMarkupBp: true, showHiddenProducts: true },
  });
  await db().$transaction(async (tx) => {
    await tx.settings.update({ where: { id: 1 }, data: { ...data, updatedById: actor.id } });
    await writeAudit(tx, { actorId: actor.id, action: "settings.update", entityType: "settings", entityId: "1", before, after: data });
  });
  if (before.showHiddenProducts !== data.showHiddenProducts) revalidateTag(CATALOG_CACHE_TAG, "max");
  revalidatePath("/partners/admin/settings");
  return { ok: true, message: "اتحفظت الإعدادات." };
}
