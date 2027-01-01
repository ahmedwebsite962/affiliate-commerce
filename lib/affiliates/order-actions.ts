"use server";

import { revalidatePath } from "next/cache";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { visibleProductWhere } from "@/lib/catalog/queries";
import { placeOrder } from "@/lib/checkout/place-order";
import { db } from "@/lib/db/prisma";
import { commercePlatform } from "@/lib/integrations/easyorders";
import { egpToPiasters } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { affiliateOrderSchema } from "@/lib/validation/affiliate-order";

export type AffiliateOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

const MAX_AFFILIATE_ORDERS_PER_HOUR = 20;

/**
 * The affiliate places a customer's order straight from the catalog. It goes to EasyOrders right away
 * (and from there to the shipping company), is attributed to the affiliate, and earns commission plus
 * any markup above the store price.
 */
export async function placeAffiliateOrderAction(input: unknown): Promise<AffiliateOrderResult> {
  const user = await requireActiveAffiliate();
  const { affiliate } = user;
  const parsed = affiliateOrderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "راجع البيانات.", fieldErrors };
  }
  const d = parsed.data;

  const [settings, me] = await Promise.all([
    getSettings(),
    db().affiliate.findUniqueOrThrow({ where: { id: affiliate.id }, select: { phone: true } }),
  ]);
  if (!settings.affiliateDirectOrdersEnabled) return { ok: false, message: "إضافة الطلبات متوقفة حالياً من الإدارة." };

  const product = await db().product.findFirst({
    where: { ...(await visibleProductWhere()), id: d.productId, affiliateEnabled: true, commissionRateBp: { not: null } },
    select: { id: true },
  });
  if (!product) return { ok: false, message: "المنتج ده مش متاح للتسويق." };

  const recent = await db().order.count({
    where: { affiliateId: affiliate.id, source: "affiliate_order", createdAt: { gte: new Date(Date.now() - 3_600_000) } },
  });
  if (recent >= MAX_AFFILIATE_ORDERS_PER_HOUR) return { ok: false, message: "عملت طلبات كتير في ساعة. استنى شوية." };

  const result = await placeOrder(
    {
      idempotencyKey: d.idempotencyKey,
      fullName: d.fullName,
      phone: d.phone,
      phoneAlt: d.phoneAlt,
      governorate: d.governorate,
      address: d.address,
      note: d.note,
      lines: [{ productId: product.id, variantId: d.variantId, qty: d.qty, sellPrice: egpToPiasters(d.sellPrice) }],
    },
    {
      db: db(),
      platform: commercePlatform(),
      attribution: {
        source: "affiliate_order",
        affiliateId: affiliate.id,
        createdById: user.id,
        affiliatePhone: me.phone,
        maxMarkupBp: settings.maxMarkupBp,
      },
    },
  );

  if (!result.ok) {
    if (result.code === "cart_issues") {
      const issue = result.issues[0];
      const message =
        issue?.kind === "variant_required"
          ? "اختار النوع."
          : issue?.kind === "out_of_stock"
            ? issue.available > 0
              ? `المتاح ${issue.available} قطعة بس.`
              : "المنتج خلص من المخزن."
            : "المنتج مش متاح دلوقتي.";
      return { ok: false, message };
    }
    if (result.code === "invalid_price") return { ok: false, message: result.message, fieldErrors: { sellPrice: result.message } };
    if (result.code === "shipping_unavailable") return { ok: false, message: result.message, fieldErrors: { governorate: result.message } };
    return { ok: false, message: result.message };
  }

  const order = await db().order.findUnique({ where: { id: result.orderId }, select: { eoOrderNumber: true } });
  revalidatePath("/partners/dashboard");
  revalidatePath("/partners/admin/orders");
  return { ok: true, orderNumber: order?.eoOrderNumber ?? result.orderId.slice(0, 8) };
}
