"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requirePermission } from "@/lib/auth/session";
import { placeOrder } from "@/lib/checkout/place-order";
import { db } from "@/lib/db/prisma";
import { normalizeRefCode } from "@/lib/domain/attribution";
import { commercePlatform } from "@/lib/integrations/easyorders";
import { PlatformError } from "@/lib/integrations/platform";
import { egpToPiasters } from "@/lib/money";
import { importPlatformOrder } from "@/lib/orders/import";
import { getSettings } from "@/lib/settings";
import { egyptPhoneSchema } from "@/lib/validation/auth";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";
import type { AdminActionResult } from "./affiliates";

export type OrderActionResult = { ok: true; orderId: string } | { ok: false; message: string; fieldErrors?: Record<string, string> };

const eoOrderIdSchema = z.string().trim().regex(/^[0-9a-f-]{36}$/i, "رقم الطلب في EasyOrders لازم يكون الـ ID الطويل (UUID).");

const whatsappOrderSchema = z.object({
  requestId: z.uuid(),
  idempotencyKey: z.uuid(),
  fullName: z.string().trim().min(3, "اكتب الاسم بالكامل").max(80),
  phone: egyptPhoneSchema,
  phoneAlt: z.string().trim().transform((v) => (v === "" ? null : v)).pipe(egyptPhoneSchema.nullable()),
  governorate: z.enum(EGYPT_GOVERNORATES, "اختر المحافظة"),
  address: z.string().trim().min(10, "العنوان بالتفصيل").max(300),
  note: z.string().trim().max(300).transform((v) => (v === "" ? null : v)),
  qty: z.coerce.number().int().min(1, "الكمية غلط").max(20),
  variantId: z.string().transform((v) => (v === "" ? null : v)).pipe(z.uuid().nullable()),
  /** EGP per unit, as agreed by the affiliate with the customer. */
  sellPrice: z.coerce.number().positive("اكتب سعر البيع").max(1_000_000),
});

/** Create the EasyOrders order for a WhatsApp request at the affiliate's selling price. */
export async function createWhatsappOrderAction(input: unknown): Promise<OrderActionResult> {
  const actor = await requirePermission("whatsapp_manage");
  const parsed = whatsappOrderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "راجع البيانات.", fieldErrors };
  }
  const d = parsed.data;
  const [request, settings] = await Promise.all([
    db().whatsappRequest.findUnique({
      where: { id: d.requestId },
      select: { status: true, productId: true, affiliate: { select: { id: true, phone: true, status: true } } },
    }),
    getSettings(),
  ]);
  if (!request) return { ok: false, message: "الطلب غير موجود." };
  if (request.status !== "awaiting_details") return { ok: false, message: "الطلب ده اتقفل بالفعل." };

  const result = await placeOrder(
    {
      idempotencyKey: d.idempotencyKey,
      fullName: d.fullName,
      phone: d.phone,
      phoneAlt: d.phoneAlt,
      governorate: d.governorate,
      address: d.address,
      note: d.note,
      lines: [{ productId: request.productId, variantId: d.variantId, qty: d.qty, sellPrice: egpToPiasters(d.sellPrice) }],
    },
    {
      db: db(),
      platform: commercePlatform(),
      attribution: {
        source: "whatsapp",
        affiliateId: request.affiliate.id,
        whatsappRequestId: d.requestId,
        createdById: actor.id,
        affiliatePhone: request.affiliate.phone,
        maxMarkupBp: settings.maxMarkupBp,
      },
    },
  );
  if (!result.ok) {
    if (result.code === "cart_issues") {
      const kind = result.issues[0]?.kind;
      return { ok: false, message: kind === "variant_required" ? "اختار النوع." : kind === "out_of_stock" ? "الكمية مش متوفرة." : "المنتج مش متاح." };
    }
    if (result.code === "platform_rejected") {
      return {
        ok: false,
        message: "EasyOrders رفض إنشاء الطلب (غالباً صلاحية إنشاء الطلبات مش متفعّلة). اعمل الطلب من لوحة EasyOrders بنفس السعر واربطه هنا برقمه.",
      };
    }
    return { ok: false, message: result.message };
  }
  await writeAudit(db(), {
    actorId: actor.id,
    action: "order.create_whatsapp",
    entityType: "order",
    entityId: result.orderId,
    after: { whatsappRequestId: d.requestId, sellPrice: egpToPiasters(d.sellPrice), qty: d.qty },
  });
  revalidatePath("/partners/admin/whatsapp");
  return { ok: true, orderId: result.orderId };
}

/** Attach an order the admin created manually in EasyOrders to a WhatsApp request. */
export async function linkWhatsappOrderAction(input: unknown): Promise<OrderActionResult> {
  const actor = await requirePermission("whatsapp_manage");
  const parsed = z.object({ requestId: z.uuid(), eoOrderId: eoOrderIdSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة." };
  const request = await db().whatsappRequest.findUnique({
    where: { id: parsed.data.requestId },
    select: { status: true, affiliateId: true },
  });
  if (!request) return { ok: false, message: "الطلب غير موجود." };
  if (request.status !== "awaiting_details") return { ok: false, message: "الطلب ده اتقفل بالفعل." };
  const res = await importPlatformOrder(commercePlatform(), {
    eoOrderId: parsed.data.eoOrderId,
    source: "whatsapp",
    affiliateId: request.affiliateId,
    actorId: actor.id,
    whatsappRequestId: parsed.data.requestId,
  });
  if (res.ok) revalidatePath("/partners/admin/whatsapp");
  return res;
}

export async function cancelWhatsappRequestAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requirePermission("whatsapp_manage");
  const parsed = z.object({ requestId: z.uuid(), reason: z.string().trim().min(3, "اكتب السبب").max(300) }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة." };
  const { requestId, reason } = parsed.data;
  const updated = await db().$transaction(async (tx) => {
    const r = await tx.whatsappRequest.updateMany({
      where: { id: requestId, status: "awaiting_details" },
      data: { status: "cancelled", cancelReason: reason, handledById: actor.id },
    });
    if (r.count === 0) return false;
    await writeAudit(tx, {
      actorId: actor.id,
      action: "whatsapp.cancel",
      entityType: "whatsapp_request",
      entityId: requestId,
      before: { status: "awaiting_details" },
      after: { status: "cancelled" },
      reason,
    });
    return true;
  });
  if (!updated) return { ok: false, message: "الطلب ده اتقفل بالفعل." };
  revalidatePath("/partners/admin/whatsapp");
  return { ok: true };
}

/**
 * "ربط طلب موجود": attribute an existing EasyOrders order. With an affiliate code → manual link
 * (markup allowed). Without one → use the referral code EasyOrders captured from ?ref= (link order,
 * store price only).
 */
export async function linkExistingOrderAction(input: unknown): Promise<OrderActionResult> {
  const actor = await requirePermission("orders_link");
  const parsed = z
    .object({
      eoOrderId: eoOrderIdSchema,
      affiliateCode: z.string().trim().max(20).optional().default(""),
      reason: z.string().trim().max(300).optional().default(""),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة." };
  const { eoOrderId, affiliateCode, reason } = parsed.data;

  let prefetched;
  try {
    prefetched = await commercePlatform().getOrder(eoOrderId);
  } catch (e) {
    if (e instanceof PlatformError && e.status === 404) return { ok: false, message: "مفيش طلب بالرقم ده في EasyOrders." };
    return { ok: false, message: "تعذّر جلب الطلب من EasyOrders." };
  }

  const manualCode = normalizeRefCode(affiliateCode);
  const code = manualCode ?? normalizeRefCode(prefetched.referralCode);
  if (!code) return { ok: false, message: "الطلب مفيهوش كود إحالة. اكتب كود المسوّق." };
  const affiliate = await db().affiliate.findUnique({ where: { code }, select: { id: true } });
  if (!affiliate) return { ok: false, message: `مفيش مسوّق بالكود ${code}.` };

  const res = await importPlatformOrder(commercePlatform(), {
    eoOrderId,
    source: manualCode ? "manual_link" : "link",
    affiliateId: affiliate.id,
    actorId: actor.id,
    reason: reason || (manualCode ? undefined : `referral_code=${code}`),
    prefetched,
  });
  if (res.ok) revalidatePath("/partners/admin/orders");
  return res;
}
