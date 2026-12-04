"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import type { AffiliateStatus } from "@/lib/generated/prisma/enums";

export type AdminActionResult = { ok: true; message?: string } | { ok: false; message: string };

/** Allowed status moves (pending → active | rejected; active ⇄ suspended; rejected → active). */
const TRANSITIONS: Record<AffiliateStatus, readonly AffiliateStatus[]> = {
  pending: ["active", "rejected"],
  active: ["suspended"],
  suspended: ["active"],
  rejected: ["active"],
};

const statusSchema = z.object({
  affiliateId: z.uuid(),
  status: z.enum(["active", "rejected", "suspended"]),
  reason: z.string().trim().max(500).optional().default(""),
});

export async function setAffiliateStatusAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requirePermission("affiliates_manage");
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "بيانات غير صحيحة." };
  const { affiliateId, status, reason } = parsed.data;
  if ((status === "rejected" || status === "suspended") && reason.length < 3) {
    return { ok: false, message: "اكتب السبب." };
  }

  return db().$transaction(async (tx) => {
    const a = await tx.affiliate.findUnique({ where: { id: affiliateId }, select: { status: true } });
    if (!a) return { ok: false, message: "المسوّق غير موجود." } as const;
    if (!TRANSITIONS[a.status].includes(status)) return { ok: false, message: "التحويل ده غير مسموح." } as const;
    await tx.affiliate.update({
      where: { id: affiliateId },
      data: {
        status,
        rejectionReason: status === "rejected" || status === "suspended" ? reason : null,
        ...(status === "active" && a.status !== "suspended" ? { approvedAt: new Date(), approvedById: actor.id } : {}),
      },
    });
    await writeAudit(tx, {
      actorId: actor.id,
      action: `affiliate.${status === "active" ? (a.status === "suspended" ? "reactivate" : "approve") : status === "rejected" ? "reject" : "suspend"}`,
      entityType: "affiliate",
      entityId: affiliateId,
      before: { status: a.status },
      after: { status },
      reason: reason || undefined,
    });
    revalidatePath("/partners/admin/affiliates");
    return { ok: true } as const;
  });
}

export async function toggleAffiliateLinkAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requirePermission("affiliates_manage");
  const parsed = z.object({ affiliateId: z.uuid(), enabled: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "بيانات غير صحيحة." };
  const { affiliateId, enabled } = parsed.data;
  await db().$transaction(async (tx) => {
    const before = await tx.affiliate.findUniqueOrThrow({ where: { id: affiliateId }, select: { linkEnabled: true } });
    await tx.affiliate.update({ where: { id: affiliateId }, data: { linkEnabled: enabled } });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "affiliate.toggle_link",
      entityType: "affiliate",
      entityId: affiliateId,
      before,
      after: { linkEnabled: enabled },
    });
  });
  revalidatePath("/partners/admin/affiliates");
  return { ok: true };
}

export async function saveAffiliateNotesAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requirePermission("affiliates_manage");
  const parsed = z.object({ affiliateId: z.uuid(), notes: z.string().trim().max(2000) }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "الملاحظات طويلة جداً." };
  const { affiliateId, notes } = parsed.data;
  await db().$transaction(async (tx) => {
    const before = await tx.affiliate.findUniqueOrThrow({ where: { id: affiliateId }, select: { adminNotes: true } });
    await tx.affiliate.update({ where: { id: affiliateId }, data: { adminNotes: notes || null } });
    await writeAudit(tx, {
      actorId: actor.id,
      action: "affiliate.notes",
      entityType: "affiliate",
      entityId: affiliateId,
      before,
      after: { adminNotes: notes || null },
    });
  });
  return { ok: true, message: "اتحفظت الملاحظات." };
}
