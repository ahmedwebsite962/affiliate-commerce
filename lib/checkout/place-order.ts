import "server-only";
import { syncOrderCommission } from "@/lib/finance/commissions";
import { fraudFlagsFor } from "@/lib/finance/fraud";
import type { PrismaClient } from "@/lib/generated/prisma/client";
import { Prisma } from "@/lib/generated/prisma/client";
import type { OrderStage } from "@/lib/generated/prisma/enums";
import { PricingError, lineEconomics, sumLines, type LineEconomics } from "@/lib/domain/pricing";
import { stageForStatus } from "@/lib/domain/orders";
import { PlatformError, type CommercePlatform } from "@/lib/integrations/platform";
import { priceCart, type CartIssue } from "./price-cart";
import type { CartLineInput, CheckoutInput } from "./schema";
import { shippingPriceFor } from "./shipping";

/** Who gets credit for the order. */
export type Attribution =
  /** Store checkout after an affiliate link (ref cookie). Store price only, no markup. */
  | { source: "link"; affiliateId: string; clickId: string | null; affiliatePhone?: string }
  /** Admin creates the order from a WhatsApp request, at the price the affiliate agreed (markup allowed). */
  | {
      source: "whatsapp";
      affiliateId: string;
      whatsappRequestId: string;
      createdById: string;
      affiliatePhone?: string;
      maxMarkupBp: number | null;
    }
  | null;

/** Store checkout input, or an admin draft whose lines may carry the affiliate selling price. */
export type OrderDraft = Omit<CheckoutInput, "lines" | "website"> & {
  lines: (CartLineInput & { /** Piasters per unit (WhatsApp orders only). */ sellPrice?: number })[];
};

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; code: "cart_issues"; issues: CartIssue[] }
  | { ok: false; code: "processing" | "shipping_unavailable" | "too_many_orders" | "platform_rejected" | "unknown_outcome" | "empty_cart" | "invalid_price"; message: string };

const MAX_ORDERS_PER_PHONE_PER_HOUR = 5;

/**
 * 1. Claim the idempotency key (a double submit returns the first result).
 * 2. Re-price the cart from the DB, look up shipping.
 * 3. Create the order on the platform — never retried on timeout (could duplicate).
 * 4. Persist order + items + intent atomically. If that fails after the platform accepted the
 *    order, the intent keeps eo_order_id so it can be imported later (nothing is lost).
 */
export async function placeOrder(
  input: OrderDraft,
  deps: { db: PrismaClient; platform: CommercePlatform; attribution: Attribution },
): Promise<PlaceOrderResult> {
  const { db, platform, attribution } = deps;

  // ── 1. Idempotency
  let intentId: string;
  try {
    intentId = (await db.checkoutIntent.create({ data: { idempotencyKey: input.idempotencyKey }, select: { id: true } })).id;
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    const existing = await db.checkoutIntent.findUniqueOrThrow({ where: { idempotencyKey: input.idempotencyKey } });
    if (existing.status === "succeeded" && existing.orderId) return { ok: true, orderId: existing.orderId };
    if (existing.status === "pending" || existing.eoOrderId) {
      return { ok: false, code: "processing", message: "طلبك قيد التنفيذ بالفعل، استنى ثواني." };
    }
    // Failed before reaching the platform → safe to retry with the same key.
    const reclaimed = await db.checkoutIntent.updateMany({
      where: { id: existing.id, status: "failed", eoOrderId: null },
      data: { status: "pending", error: null },
    });
    if (reclaimed.count === 0) return { ok: false, code: "processing", message: "طلبك قيد التنفيذ بالفعل، استنى ثواني." };
    intentId = existing.id;
  }

  const fail = async (error: string) =>
    db.checkoutIntent.update({ where: { id: intentId }, data: { status: "failed", error: error.slice(0, 500) } });

  // ── 2. Price & validate
  const cart = await priceCart(input.lines);
  if (cart.issues.length > 0) {
    await fail("cart_issues");
    return { ok: false, code: "cart_issues", issues: cart.issues };
  }
  if (cart.lines.length === 0) {
    await fail("empty_cart");
    return { ok: false, code: "empty_cart", message: "السلة فاضية." };
  }

  const shipping = await shippingPriceFor(input.governorate);
  if (shipping === null) {
    await fail("shipping_unavailable");
    return { ok: false, code: "shipping_unavailable", message: "الشحن غير متاح للمحافظة دي حالياً." };
  }

  const recent = attribution?.source === "whatsapp" ? 0 : await db.order.count({
    where: { customerPhone: input.phone, createdAt: { gte: new Date(Date.now() - 3_600_000) } },
  });
  if (recent >= MAX_ORDERS_PER_PHONE_PER_HOUR) {
    await fail("too_many_orders");
    return { ok: false, code: "too_many_orders", message: "اتعمل طلبات كتير بالرقم ده خلال ساعة. كلمنا لو محتاج مساعدة." };
  }

  // Link/direct orders always use the store price (no markup). Rates snapshot only when attributed.
  // WhatsApp orders use the affiliate selling price (>= store price, <= optional cap).
  let economics: LineEconomics[];
  try {
    economics = cart.lines.map((l) => {
      const sellPrice =
        attribution?.source === "whatsapp"
          ? input.lines.find((x) => x.productId === l.productId && x.variantId === l.variantId)?.sellPrice
          : undefined;
      return lineEconomics({
        storeUnitPrice: l.unitPrice,
        affiliateUnitPrice: sellPrice ?? l.unitPrice,
        qty: l.qty,
        rateBp: attribution ? (l.commissionRateBp ?? 0) : 0,
        maxMarkupBp: attribution?.source === "whatsapp" ? attribution.maxMarkupBp : null,
      });
    });
  } catch (e) {
    if (!(e instanceof PricingError)) throw e;
    await fail(`invalid_price: ${e.code}`);
    return {
      ok: false,
      code: "invalid_price",
      message:
        e.code === "below_store_price"
          ? "سعر البيع أقل من سعر المتجر. مينفعش."
          : e.code === "markup_above_cap"
            ? "الزيادة على سعر المتجر أكبر من الحد المسموح."
            : "بيانات السعر غير صحيحة.",
    };
  }
  const totals = sumLines(economics);

  // ── 3. Platform order
  let created;
  try {
    created = await platform.createOrder({
      customer: {
        fullName: input.fullName,
        phone: input.phone,
        phoneAlt: input.phoneAlt,
        governorate: input.governorate,
        address: input.address,
      },
      paymentMethod: "cod",
      shippingCost: shipping,
      items: cart.lines.map((l, i) => ({
        productExternalId: l.eoProductId,
        variantExternalId: l.eoVariantId,
        quantity: l.qty,
        unitPrice: economics[i].affiliateUnitPrice,
      })),
      note: input.note,
      reference: intentId,
    });
  } catch (e) {
    const definitelyRejected = e instanceof PlatformError && e.status !== null && e.status >= 400 && e.status < 500;
    if (definitelyRejected) {
      await fail(`platform_${e.status}: ${e.message}`);
      console.error("[checkout] platform rejected order", { intentId, status: e.status, details: e.details });
      return { ok: false, code: "platform_rejected", message: "مقدرناش نسجّل الطلب دلوقتي. حاول تاني أو كلمنا على واتساب." };
    }
    // Timeout / network / 5xx: the order MAY exist on the platform. Keep the intent pending (no blind retry).
    await db.checkoutIntent.update({
      where: { id: intentId },
      data: { error: `unknown_outcome: ${e instanceof Error ? e.message : "error"}`.slice(0, 500) },
    });
    console.error("[checkout] unknown outcome creating order", { intentId });
    return {
      ok: false,
      code: "unknown_outcome",
      message: "حصلت مشكلة في الاتصال. متعيدش الطلب، هنراجعه ونكلمك على رقمك.",
    };
  }

  await db.checkoutIntent.update({ where: { id: intentId }, data: { eoOrderId: created.externalId } });

  if (created.total !== totals.subtotal + shipping) {
    console.warn("[checkout] platform total differs from ours", {
      intentId,
      ours: totals.subtotal + shipping,
      platform: created.total,
    });
  }

  // ── 4. Persist locally
  const mappings = new Map<string, OrderStage>(
    (await db.statusMapping.findMany({ select: { eoStatus: true, stage: true } })).map((m) => [m.eoStatus, m.stage]),
  );
  const { stage } = stageForStatus(created.status, mappings);

  const order = await db.$transaction(async (tx) => {
    const o = await tx.order.create({
      data: {
        eoOrderId: created.externalId,
        eoOrderNumber: created.number,
        affiliateId: attribution?.affiliateId ?? null,
        clickId: attribution?.source === "link" ? attribution.clickId : null,
        whatsappRequestId: attribution?.source === "whatsapp" ? attribution.whatsappRequestId : null,
        createdById: attribution?.source === "whatsapp" ? attribution.createdById : null,
        source: attribution?.source ?? "direct",
        fraudFlags: attribution
          ? await fraudFlagsFor(tx, { customerPhone: input.phone, affiliatePhone: attribution.affiliatePhone ?? null, at: new Date() })
          : [],
        eoStatus: created.status,
        stage,
        customerName: input.fullName,
        customerPhone: input.phone,
        customerPhoneAlt: input.phoneAlt,
        governorate: input.governorate,
        address: input.address,
        note: input.note,
        paymentMethod: "cod",
        subtotal: totals.subtotal,
        shippingCost: shipping,
        total: totals.subtotal + shipping,
        lastSyncedAt: new Date(),
        items: {
          create: cart.lines.map((l, i) => ({
            productId: l.productId,
            variantId: l.variantId,
            eoProductId: l.eoProductId,
            eoVariantId: l.eoVariantId,
            productName: l.name,
            variantLabel: l.variantLabel,
            sku: l.sku,
            qty: l.qty,
            storeUnitPrice: economics[i].storeUnitPrice,
            affiliateUnitPrice: economics[i].affiliateUnitPrice,
            commissionRateSnapshot: economics[i].commissionRateSnapshot,
            commissionAmount: economics[i].commissionAmount,
            markupAmount: economics[i].markupAmount,
          })),
        },
      },
      select: { id: true },
    });
    await syncOrderCommission(tx, o.id);
    await tx.checkoutIntent.update({ where: { id: intentId }, data: { status: "succeeded", orderId: o.id, error: null } });
    if (attribution?.source === "whatsapp") {
      await tx.whatsappRequest.update({
        where: { id: attribution.whatsappRequestId },
        data: { status: "created", handledById: attribution.createdById },
      });
    }
    return o;
  });

  return { ok: true, orderId: order.id };
}
