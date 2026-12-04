"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { canMovePayout } from "@/lib/domain/payout";
import { approveCommissionManually, cancelCommissionManually } from "@/lib/finance/commissions";
import { receiptProblem, uploadReceipt } from "@/lib/finance/receipts";
import { egpToPiasters } from "@/lib/money";
import { normalizeDigits } from "@/lib/validation/auth";
import type { AdminActionResult } from "./affiliates";

const reasonSchema = z.string().trim().min(3, "اكتب السبب").max(300);

function done() {
  revalidatePath("/partners/admin/payouts");
  revalidatePath("/partners/admin/finance");
  refresh();
}

/** Owner: requested → under_review. */
export async function reviewPayoutAction(id: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { ok: false, message: "طلب غير صحيح." };
  const res = await db().$transaction(async (tx) => {
    const p = await tx.payoutRequest.findUnique({ where: { id: parsed.data }, select: { status: true } });
    if (!p || !canMovePayout(p.status, "under_review")) return false;
    const now = new Date();
    await tx.payoutRequest.update({ where: { id: parsed.data }, data: { status: "under_review", reviewedById: actor.id, reviewedAt: now } });
    await writeAudit(tx, { actorId: actor.id, action: "payout.review", entityType: "payout_request", entityId: parsed.data, before: { status: p.status }, after: { status: "under_review" } });
    return true;
  });
  if (!res) return { ok: false, message: "مينفعش تغيّر حالة الطلب ده." };
  done();
  return { ok: true, message: "الطلب بقى قيد المراجعة." };
}

/** Owner: mark paid with a transfer reference and an optional receipt (FormData: id, transferRef, receipt). */
export async function payPayoutAction(formData: FormData): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z
    .object({ id: z.uuid(), transferRef: z.string().trim().min(2, "اكتب رقم العملية / المرجع").max(120) })
    .safeParse({ id: formData.get("id"), transferRef: formData.get("transferRef") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const { id, transferRef } = parsed.data;

  const current = await db().payoutRequest.findUnique({ where: { id }, select: { status: true } });
  if (!current || !canMovePayout(current.status, "paid")) return { ok: false, message: "الطلب ده مش مفتوح." };

  let receiptPath: string | null = null;
  const file = formData.get("receipt");
  if (file instanceof File && file.size > 0) {
    const problem = receiptProblem(file);
    if (problem) return { ok: false, message: problem };
    try {
      receiptPath = await uploadReceipt(id, file);
    } catch (e) {
      console.error("[payout] receipt upload failed", e instanceof Error ? e.message : e);
      return { ok: false, message: "تعذّر رفع الإيصال. حاول تاني أو كمّل من غير إيصال." };
    }
  }

  const ok = await db().$transaction(async (tx) => {
    const p = await tx.payoutRequest.findUnique({ where: { id }, select: { status: true, amount: true, affiliateId: true } });
    if (!p || !canMovePayout(p.status, "paid")) return false;
    const now = new Date();
    // The payout_hold already took the money out of the wallet: paying adds no ledger entry.
    await tx.payoutRequest.update({
      where: { id },
      data: { status: "paid", transferRef, receiptPath, paidById: actor.id, paidAt: now, reviewedById: actor.id, reviewedAt: now },
    });
    await writeAudit(tx, { actorId: actor.id, action: "payout.pay", entityType: "payout_request", entityId: id, before: { status: p.status }, after: { status: "paid", transferRef, amount: p.amount, receipt: Boolean(receiptPath) } });
    return true;
  });
  if (!ok) return { ok: false, message: "الطلب اتغيّرت حالته. اعمل تحديث للصفحة." };
  done();
  return { ok: true, message: "اتسجّل التحويل." };
}

/** Owner: reject → release the held amount back to the wallet (payout_released). */
export async function rejectPayoutAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z.object({ id: z.uuid(), reason: reasonSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const { id, reason } = parsed.data;
  const ok = await db().$transaction(async (tx) => {
    const p = await tx.payoutRequest.findUnique({ where: { id }, select: { status: true, amount: true, affiliateId: true } });
    if (!p || !canMovePayout(p.status, "rejected")) return false;
    const now = new Date();
    await tx.payoutRequest.update({ where: { id }, data: { status: "rejected", rejectionReason: reason, rejectedAt: now, reviewedById: actor.id, reviewedAt: now } });
    await tx.ledgerEntry.create({ data: { affiliateId: p.affiliateId, type: "payout_released", amount: p.amount, payoutRequestId: id, reason, createdById: actor.id } });
    await writeAudit(tx, { actorId: actor.id, action: "payout.reject", entityType: "payout_request", entityId: id, before: { status: p.status }, after: { status: "rejected" }, reason });
    return true;
  });
  if (!ok) return { ok: false, message: "الطلب ده مش مفتوح." };
  done();
  return { ok: true, message: "اترفض الطلب والمبلغ رجع لرصيد المسوّق." };
}

/** Owner: approve a commission under review (fraud flag or before the return window ends). */
export async function approveCommissionAction(id: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { ok: false, message: "طلب غير صحيح." };
  const res = await db().$transaction(async (tx) => {
    const r = await approveCommissionManually(tx, parsed.data, actor.id);
    if (r.ok) await writeAudit(tx, { actorId: actor.id, action: "commission.approve_manual", entityType: "commission", entityId: parsed.data, before: { status: r.before }, after: { status: "approved" } });
    return r;
  });
  if (!res.ok) return res;
  done();
  return { ok: true, message: "العمولة اتضافت لرصيد المسوّق." };
}

/** Owner: cancel a pending/holding commission, or reverse an approved one (with reason). */
export async function cancelCommissionAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z.object({ id: z.uuid(), reason: reasonSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const res = await db().$transaction(async (tx) => {
    const r = await cancelCommissionManually(tx, parsed.data.id, actor.id, parsed.data.reason);
    if (r.ok) await writeAudit(tx, { actorId: actor.id, action: "commission.cancel_manual", entityType: "commission", entityId: parsed.data.id, before: { status: r.before }, after: { status: r.after }, reason: parsed.data.reason });
    return r;
  });
  if (!res.ok) return res;
  done();
  return { ok: true, message: res.after === "reversed" ? "العمولة اتخصمت من رصيد المسوّق." : "العمولة اتلغت." };
}

/** Owner: manual ledger adjustment (+ bonus / − correction). Reason required (DB CHECK too). */
export async function ledgerAdjustmentAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z
    .object({
      affiliateId: z.uuid(),
      amount: z
        .string()
        .transform((v) => normalizeDigits(v).replace(/[٫,]/g, "."))
        .pipe(z.string().regex(/^-?\d+(\.\d{1,2})?$/, "مبلغ غير صحيح (مثال: 50 أو -50)"))
        .transform((v) => egpToPiasters(Number(v)))
        .refine((v) => v !== 0 && Math.abs(v) <= 10_000_000, "مبلغ غير صحيح"),
      reason: reasonSchema,
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const { affiliateId, amount, reason } = parsed.data;
  await db().$transaction(async (tx) => {
    const e = await tx.ledgerEntry.create({ data: { affiliateId, type: "adjustment", amount, reason, createdById: actor.id }, select: { id: true } });
    await writeAudit(tx, { actorId: actor.id, action: "ledger.adjustment", entityType: "affiliate", entityId: affiliateId, after: { ledgerEntryId: e.id, amount }, reason });
  });
  revalidatePath(`/partners/admin/affiliates/${affiliateId}`);
  done();
  return { ok: true, message: "اتسجّلت التسوية." };
}
