"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { visibleProductWhere } from "@/lib/catalog/queries";
import { db } from "@/lib/db/prisma";
import { buildWhatsappMessage, waMeUrl, whatsappRef } from "@/lib/domain/whatsapp";
import { getSettings } from "@/lib/settings";
import { egyptPhoneSchema } from "@/lib/validation/auth";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";

const idSchema = z.uuid();

async function promotableProduct(productId: string) {
  return db().product.findFirst({
    where: { ...(await visibleProductWhere()), id: productId, affiliateEnabled: true, commissionRateBp: { not: null } },
    select: { id: true, name: true, sku: true, variants: { where: { isActive: true }, select: { id: true, label: true } } },
  });
}

/** Add / remove a product from "منتجاتي". */
export async function toggleMyProductAction(productId: unknown): Promise<{ ok: boolean; isMine?: boolean; message?: string }> {
  const { affiliate } = await requireActiveAffiliate();
  const id = idSchema.safeParse(productId);
  if (!id.success) return { ok: false, message: "منتج غير صحيح." };
  const key = { affiliateId_productId: { affiliateId: affiliate.id, productId: id.data } };
  const existing = await db().affiliateProduct.findUnique({ where: key });
  if (existing) {
    await db().affiliateProduct.delete({ where: key });
  } else {
    if (!(await promotableProduct(id.data))) return { ok: false, message: "المنتج ده مش متاح للتسويق." };
    await db().affiliateProduct.create({ data: { affiliateId: affiliate.id, productId: id.data } });
  }
  revalidatePath("/partners/my-products");
  revalidatePath("/partners/dashboard");
  return { ok: true, isMine: !existing };
}

const MAX_WA_REQUESTS_PER_HOUR = 30;

export type WhatsappRequestResult = { ok: true; ref: string; url: string } | { ok: false; message: string };

/** Create a WA-<n> request and return the prefilled wa.me link to the owner. */
export async function createWhatsappRequestAction(input: unknown): Promise<WhatsappRequestResult> {
  const { affiliate } = await requireActiveAffiliate();
  const parsed = z.object({ productId: z.uuid(), variantId: z.uuid().nullable().optional() }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "بيانات غير صحيحة." };

  const settings = await getSettings();
  if (!settings.ownerWhatsapp) return { ok: false, message: "رقم واتساب الإدارة لسه متضبطش. كلّم الإدارة." };

  const product = await promotableProduct(parsed.data.productId);
  if (!product) return { ok: false, message: "المنتج ده مش متاح للتسويق." };
  const variant = parsed.data.variantId ? (product.variants.find((v) => v.id === parsed.data.variantId) ?? null) : null;
  if (parsed.data.variantId && !variant) return { ok: false, message: "النوع المختار مش متاح." };

  const recent = await db().whatsappRequest.count({
    where: { affiliateId: affiliate.id, createdAt: { gte: new Date(Date.now() - 3_600_000) } },
  });
  if (recent >= MAX_WA_REQUESTS_PER_HOUR) return { ok: false, message: "عملت طلبات كتير في ساعة. استنى شوية." };

  const req = await db().whatsappRequest.create({
    data: { affiliateId: affiliate.id, productId: product.id, variantId: variant?.id ?? null },
    select: { number: true },
  });
  const ref = whatsappRef(req.number);
  const text = buildWhatsappMessage({
    ref,
    productName: product.name,
    sku: product.sku,
    variantLabel: variant?.label ?? null,
    affiliateCode: affiliate.code,
  });
  revalidatePath("/partners/whatsapp");
  return { ok: true, ref, url: waMeUrl(settings.ownerWhatsapp, text) };
}

const profileSchema = z.object({
  fullName: z.string().trim().min(3, "اكتب الاسم بالكامل").max(80),
  phone: egyptPhoneSchema,
  governorate: z.enum(EGYPT_GOVERNORATES, "اختر المحافظة"),
});

export type ProfileFormState = { ok?: boolean; errors?: Record<string, string>; message?: string };

export async function updateAffiliateProfileAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireActiveAffiliate();
  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    governorate: formData.get("governorate"),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { errors };
  }
  await db().$transaction([
    db().user.update({ where: { id: user.id }, data: { fullName: parsed.data.fullName, phone: parsed.data.phone } }),
    db().affiliate.update({
      where: { id: user.affiliate.id },
      data: { phone: parsed.data.phone, governorate: parsed.data.governorate },
    }),
  ]);
  revalidatePath("/partners/settings");
  return { ok: true, message: "اتحفظت البيانات." };
}
