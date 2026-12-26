"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import type { AffiliateStatus } from "@/lib/generated/prisma/enums";
import { linkDecisionSchema } from "@/lib/validation/link-requests";

export type AdminActionResult = { ok: true; message?: string } | { ok: false; message: string };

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
    // Turning the link on answers any request still waiting.
    if (enabled) {
      await tx.linkRequest.updateMany({
        where: { affiliateId, status: "pending" },
        data: { status: "approved", decidedById: actor.id, decidedAt: new Date() },
      });
    }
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

export async function decideLinkRequestAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requirePermission("affiliates_manage");
  const parsed = linkDecisionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة." };
  const { requestId, decision, reply } = parsed.data;

  return db().$transaction(async (tx) => {
    const req = await tx.linkRequest.findUnique({ where: { id: requestId }, select: { affiliateId: true, status: true } });
    if (!req) return { ok: false, message: "الطلب غير موجود." } as const;
    if (req.status !== "pending") return { ok: false, message: "الطلب ده اترد عليه قبل كده." } as const;
    const status = decision === "approve" ? "approved" : "rejected";
    await tx.linkRequest.update({
      where: { id: requestId },
      data: { status, adminReply: reply || null, decidedById: actor.id, decidedAt: new Date() },
    });
    if (decision === "approve") {
      await tx.affiliate.update({ where: { id: req.affiliateId }, data: { linkEnabled: true } });
    }
    await writeAudit(tx, {
      actorId: actor.id,
      action: `affiliate.link_request_${status}`,
      entityType: "affiliate",
      entityId: req.affiliateId,
      before: { requestId, status: "pending" },
      after: { requestId, status, ...(decision === "approve" ? { linkEnabled: true } : {}) },
      reason: reply || undefined,
    });
    revalidatePath("/partners/admin/affiliates");
    return { ok: true, message: decision === "approve" ? "اتفعّل لينك الإحالة للمسوّق." : "اتبعت الرد للمسوّق." } as const;
  });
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
