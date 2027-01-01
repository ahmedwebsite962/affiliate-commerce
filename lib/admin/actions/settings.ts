"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { requireOwner } from "@/lib/auth/session";
import { CATALOG_CACHE_TAG } from "@/lib/catalog/sync";
import { STORE_CONTACT_TAG } from "@/lib/store-contact";
import { normalizeDigits } from "@/lib/validation/auth";
import { db } from "@/lib/db/prisma";
import { toInternationalEg } from "@/lib/domain/whatsapp";
import type { AdminActionResult } from "./affiliates";

const schema = z.object({
  affiliateLinksEnabled: z.boolean(),
  affiliateWhatsappEnabled: z.boolean(),
  affiliateDirectOrdersEnabled: z.boolean(),
  refCookieDays: z.number().int().min(1).max(90),
  ownerWhatsapp: z.string().trim().max(20),
  maxMarkupPercent: z.number().min(0).max(1000).nullable(),
  showHiddenProducts: z.boolean(),
  returnWindowDays: z.number().int().min(0).max(90),
  minPayoutEgp: z.number().min(0).max(100_000),
  fraudDeliveryRatePercent: z.number().min(0).max(100),
  fraudMinOrders: z.number().int().min(0).max(10_000),
  supportPhone: z
    .string()
    .trim()
    .transform((v) => normalizeDigits(v))
    .refine((v) => v === "" || /^\+?\d{8,15}$/.test(v), "رقم خدمة العملاء غير صحيح"),
  supportEmail: z.union([z.literal(""), z.email("إيميل خدمة العملاء غير صحيح")]),
  instagramUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "رابط إنستجرام لازم يبدأ بـ https://" })]),
  facebookUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "رابط فيسبوك لازم يبدأ بـ https://" })]),
  tiktokUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "رابط تيك توك لازم يبدأ بـ https://" })]),
});

export async function updateSettingsAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع القيم المدخلة." };
  const v = parsed.data;
  const wa = v.ownerWhatsapp ? toInternationalEg(v.ownerWhatsapp.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))) : null;
  if (v.ownerWhatsapp && !wa) return { ok: false, message: "رقم واتساب الإدارة لازم يكون موبايل مصري صحيح." };

  const data = {
    affiliateLinksEnabled: v.affiliateLinksEnabled,
    affiliateWhatsappEnabled: v.affiliateWhatsappEnabled,
    affiliateDirectOrdersEnabled: v.affiliateDirectOrdersEnabled,
    refCookieDays: v.refCookieDays,
    ownerWhatsapp: wa,
    maxMarkupBp: v.maxMarkupPercent === null ? null : Math.round(v.maxMarkupPercent * 100),
    showHiddenProducts: v.showHiddenProducts,
    returnWindowDays: v.returnWindowDays,
    minPayout: Math.round(v.minPayoutEgp * 100),
    fraudDeliveryRateBp: Math.round(v.fraudDeliveryRatePercent * 100),
    fraudMinOrders: v.fraudMinOrders,
    supportPhone: v.supportPhone || null,
    supportEmail: v.supportEmail || null,
    instagramUrl: v.instagramUrl || null,
    facebookUrl: v.facebookUrl || null,
    tiktokUrl: v.tiktokUrl || null,
  };
  const before = await db().settings.findUniqueOrThrow({
    where: { id: 1 },
    select: {
      affiliateLinksEnabled: true, affiliateWhatsappEnabled: true, affiliateDirectOrdersEnabled: true, refCookieDays: true, ownerWhatsapp: true, maxMarkupBp: true, showHiddenProducts: true,
      returnWindowDays: true, minPayout: true, fraudDeliveryRateBp: true, fraudMinOrders: true,
      supportPhone: true, supportEmail: true, instagramUrl: true, facebookUrl: true, tiktokUrl: true,
    },
  });
  await db().$transaction(async (tx) => {
    await tx.settings.update({ where: { id: 1 }, data: { ...data, updatedById: actor.id } });
    await writeAudit(tx, { actorId: actor.id, action: "settings.update", entityType: "settings", entityId: "1", before, after: data });
  });
  if (before.showHiddenProducts !== data.showHiddenProducts) updateTag(CATALOG_CACHE_TAG);
  updateTag(STORE_CONTACT_TAG);
  revalidatePath("/partners/admin/settings");
  return { ok: true, message: "اتحفظت الإعدادات." };
}

const STAGES = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled", "refused", "returned"] as const;

export async function saveStatusMappingAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z
    .object({
      eoStatus: z.string().trim().regex(/^[a-z0-9_\-]{2,60}$/, "اسم الحالة في EasyOrders غير صحيح"),
      stage: z.enum(STAGES),
      label: z.string().trim().min(2, "اكتب اسم عربي للحالة").max(60),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع القيم." };
  const v = parsed.data;
  await db().$transaction(async (tx) => {
    const before = await tx.statusMapping.findUnique({ where: { eoStatus: v.eoStatus }, select: { stage: true, label: true } });
    await tx.statusMapping.upsert({ where: { eoStatus: v.eoStatus }, update: { stage: v.stage, label: v.label }, create: v });
    await writeAudit(tx, { actorId: actor.id, action: "status_mapping.save", entityType: "status_mapping", entityId: v.eoStatus, before: before ?? undefined, after: { stage: v.stage, label: v.label } });
  });
  revalidatePath("/partners/admin/settings");
  return { ok: true, message: "اتحفظت." };
}

export async function saveShippingRateAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = z
    .object({ governorate: z.string().trim().min(2).max(40), priceEgp: z.number().min(0).max(10_000), isActive: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { ok: false, message: "سعر غير صحيح." };
  const v = parsed.data;
  const price = Math.round(v.priceEgp * 100);
  const ok = await db().$transaction(async (tx) => {
    const before = await tx.shippingRate.findUnique({ where: { governorate: v.governorate }, select: { price: true, isActive: true } });
    if (!before) return false;
    await tx.shippingRate.update({ where: { governorate: v.governorate }, data: { price, isActive: v.isActive, updatedById: actor.id } });
    await writeAudit(tx, { actorId: actor.id, action: "shipping_rate.update", entityType: "shipping_rate", entityId: v.governorate, before, after: { price, isActive: v.isActive } });
    return true;
  });
  if (!ok) return { ok: false, message: "المحافظة غير موجودة." };
  revalidatePath("/partners/admin/settings");
  return { ok: true, message: `اتحفظ شحن ${v.governorate}.` };
}
