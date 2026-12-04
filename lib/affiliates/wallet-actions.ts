"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { egpToPiasters } from "@/lib/money";
import { requestPayout } from "@/lib/finance/wallet";
import { egyptPhoneSchema, normalizeDigits } from "@/lib/validation/auth";

export type WalletActionResult = { ok: true; message: string } | { ok: false; message: string };

const amountSchema = z
  .string()
  .transform((v) => normalizeDigits(v).replace(/[٫,]/g, "."))
  .pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, "مبلغ غير صحيح"))
  .transform((v) => egpToPiasters(Number(v)));

/** Affiliate asks to withdraw part (or all) of the withdrawable balance. */
export async function requestPayoutAction(input: unknown): Promise<WalletActionResult> {
  const { affiliate } = await requireActiveAffiliate();
  const parsed = z.object({ amount: amountSchema, payoutMethodId: z.uuid("اختار وسيلة الاستلام") }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const res = await requestPayout({ affiliateId: affiliate.id, ...parsed.data });
  if (!res.ok) return res;
  revalidatePath("/partners/wallet");
  refresh();
  return { ok: true, message: "تم إرسال طلب السحب. هيتراجع ويتحوّل في أقرب وقت." };
}

const methodSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("vodafone_cash"),
    accountName: z.string().trim().min(3, "اكتب اسم صاحب المحفظة").max(80),
    accountNumber: egyptPhoneSchema,
  }),
  z.object({
    type: z.literal("instapay"),
    accountName: z.string().trim().min(3, "اكتب اسم صاحب الحساب").max(80),
    accountNumber: z.string().trim().min(4, "اكتب عنوان إنستاباي أو رقم الموبايل").max(60),
  }),
  z.object({
    type: z.literal("bank_account"),
    accountName: z.string().trim().min(3, "اكتب اسم صاحب الحساب").max(80),
    accountNumber: z.string().trim().transform(normalizeDigits).pipe(z.string().regex(/^[A-Za-z0-9]{8,34}$/, "رقم الحساب أو الـ IBAN غير صحيح")),
    bankName: z.string().trim().min(2, "اكتب اسم البنك").max(60),
  }),
]);

const MAX_METHODS = 5;

export async function savePayoutMethodAction(input: unknown): Promise<WalletActionResult> {
  const { affiliate } = await requireActiveAffiliate();
  const parsed = methodSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const count = await db().payoutMethod.count({ where: { affiliateId: affiliate.id } });
  if (count >= MAX_METHODS) return { ok: false, message: `أقصى عدد ${MAX_METHODS} وسائل.` };
  const d = parsed.data;
  await db().payoutMethod.create({
    data: {
      affiliateId: affiliate.id,
      type: d.type,
      accountName: d.accountName,
      accountNumber: d.accountNumber,
      bankName: d.type === "bank_account" ? d.bankName : null,
      isDefault: count === 0,
    },
  });
  revalidatePath("/partners/wallet");
  refresh();
  return { ok: true, message: "اتضافت وسيلة الاستلام." };
}

export async function deletePayoutMethodAction(id: unknown): Promise<WalletActionResult> {
  const { affiliate } = await requireActiveAffiliate();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { ok: false, message: "طلب غير صحيح." };
  // Scoped to the session's affiliate: another affiliate's id deletes nothing.
  const { count } = await db().payoutMethod.deleteMany({ where: { id: parsed.data, affiliateId: affiliate.id } });
  if (!count) return { ok: false, message: "الوسيلة غير موجودة." };
  const first = await db().payoutMethod.findFirst({ where: { affiliateId: affiliate.id }, orderBy: { createdAt: "asc" } });
  if (first && !(await db().payoutMethod.count({ where: { affiliateId: affiliate.id, isDefault: true } }))) {
    await db().payoutMethod.update({ where: { id: first.id }, data: { isDefault: true } });
  }
  revalidatePath("/partners/wallet");
  refresh();
  return { ok: true, message: "اتمسحت." };
}

export async function setDefaultPayoutMethodAction(id: unknown): Promise<WalletActionResult> {
  const { affiliate } = await requireActiveAffiliate();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { ok: false, message: "طلب غير صحيح." };
  const ok = await db().$transaction(async (tx) => {
    const m = await tx.payoutMethod.findFirst({ where: { id: parsed.data, affiliateId: affiliate.id }, select: { id: true } });
    if (!m) return false;
    await tx.payoutMethod.updateMany({ where: { affiliateId: affiliate.id }, data: { isDefault: false } });
    await tx.payoutMethod.update({ where: { id: m.id }, data: { isDefault: true } });
    return true;
  });
  if (!ok) return { ok: false, message: "الوسيلة غير موجودة." };
  revalidatePath("/partners/wallet");
  refresh();
  return { ok: true, message: "بقت الوسيلة الأساسية." };
}
