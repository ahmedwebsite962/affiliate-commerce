import "server-only";
import { writeAudit } from "@/lib/admin/audit";
import { syncOrderCommission } from "@/lib/finance/commissions";
import { fraudFlagsFor } from "@/lib/finance/fraud";
import { db } from "@/lib/db/prisma";
import { stageForStatus } from "@/lib/domain/orders";
import { importedLineEconomics, sumLines } from "@/lib/domain/pricing";
import type { OrderSource, OrderStage } from "@/lib/generated/prisma/enums";
import { PlatformError, type CommercePlatform, type PlatformOrder } from "@/lib/integrations/platform";
import { normalizeDigits } from "@/lib/validation/auth";

export type ImportOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; message: string };

export type ImportOrderOptions = {
  eoOrderId: string;
  source: Extract<OrderSource, "manual_link" | "whatsapp" | "link">;
  affiliateId: string;
  actorId: string | null;
  whatsappRequestId?: string;
  reason?: string;
  /** Already fetched platform order (avoids a second API call). */
  prefetched?: PlatformOrder;
};

function normalizePhone(raw: string): string {
  const d = normalizeDigits(raw);
  return d.replace(/^\+?20(?=1)/, "0");
}

/**
 * Attribute an order that already exists on the platform to an affiliate: fetch it by id,
 * map its lines to our products, snapshot rates/amounts and save it locally (audit-logged).
 */
export async function importPlatformOrder(platform: CommercePlatform, opts: ImportOrderOptions): Promise<ImportOrderResult> {
  const existing = await db().order.findUnique({ where: { eoOrderId: opts.eoOrderId }, select: { id: true } });
  if (existing) return { ok: false, message: "الطلب ده متسجّل عندنا بالفعل." };

  let remote: PlatformOrder;
  try {
    remote = opts.prefetched ?? (await platform.getOrder(opts.eoOrderId));
  } catch (e) {
    if (e instanceof PlatformError && e.status === 404) return { ok: false, message: "مفيش طلب بالرقم ده في EasyOrders." };
    console.error("[import-order] fetch failed", e instanceof Error ? e.message : e);
    return { ok: false, message: "تعذّر جلب الطلب من EasyOrders. حاول تاني." };
  }
  if (remote.items.length === 0) return { ok: false, message: "الطلب مفيهوش منتجات." };

  const affiliate = await db().affiliate.findUnique({ where: { id: opts.affiliateId }, select: { id: true, phone: true } });
  if (!affiliate) return { ok: false, message: "المسوّق غير موجود." };

  const products = await db().product.findMany({
    where: { eoProductId: { in: remote.items.map((i) => i.productExternalId) } },
    select: {
      id: true, eoProductId: true, name: true, sku: true, price: true, salePrice: true,
      commissionRateBp: true, affiliateEnabled: true,
      variants: { select: { id: true, eoVariantId: true, label: true, price: true, salePrice: true } },
    },
  });
  const byEo = new Map(products.map((p) => [p.eoProductId, p]));
  const missing = remote.items.filter((i) => !byEo.has(i.productExternalId));
  if (missing.length) return { ok: false, message: "في منتجات في الطلب مش موجودة عندنا. اعمل مزامنة للمنتجات الأول." };

  const lines = remote.items.map((item) => {
    const p = byEo.get(item.productExternalId)!;
    const v = item.variantExternalId ? (p.variants.find((x) => x.eoVariantId === item.variantExternalId) ?? null) : null;
    const currentStorePrice = v ? (v.salePrice ?? v.price) : (p.salePrice ?? p.price);
    const economics = importedLineEconomics({
      currentStorePrice,
      linePrice: item.unitPrice,
      qty: item.quantity,
      rateBp: p.affiliateEnabled ? (p.commissionRateBp ?? 0) : 0,
      allowMarkup: opts.source !== "link",
    });
    return { item, product: p, variant: v, economics };
  });
  const totals = sumLines(lines.map((l) => l.economics));

  const mappings = new Map<string, OrderStage>(
    (await db().statusMapping.findMany({ select: { eoStatus: true, stage: true } })).map((m) => [m.eoStatus, m.stage]),
  );
  const { stage } = stageForStatus(remote.status, mappings);
  const phone = normalizePhone(remote.customer.phone);
  const now = new Date();

  const order = await db().$transaction(async (tx) => {
    const o = await tx.order.create({
      data: {
        eoOrderId: remote.externalId,
        eoOrderNumber: remote.number,
        affiliateId: affiliate.id,
        source: opts.source,
        whatsappRequestId: opts.whatsappRequestId ?? null,
        createdById: opts.actorId,
        eoStatus: remote.status,
        stage,
        customerName: remote.customer.fullName || "—",
        customerPhone: phone,
        customerPhoneAlt: remote.customer.phoneAlt ? normalizePhone(remote.customer.phoneAlt) : null,
        governorate: remote.customer.governorate || "—",
        address: remote.customer.address || "—",
        paymentMethod: remote.paymentMethod ?? "cod",
        subtotal: totals.subtotal,
        shippingCost: remote.shippingCost,
        total: totals.subtotal + remote.shippingCost,
        fraudFlags: await fraudFlagsFor(tx, { customerPhone: phone, affiliatePhone: affiliate.phone, at: remote.createdAt ?? now }),
        createdAt: remote.createdAt ?? now,
        deliveredAt: stage === "delivered" ? now : null,
        lastSyncedAt: now,
        items: {
          create: lines.map(({ item, product, variant, economics }) => ({
            productId: product.id,
            variantId: variant?.id ?? null,
            eoProductId: item.productExternalId,
            eoVariantId: item.variantExternalId,
            productName: product.name,
            variantLabel: variant?.label ?? null,
            sku: product.sku,
            qty: item.quantity,
            storeUnitPrice: economics.storeUnitPrice,
            affiliateUnitPrice: economics.affiliateUnitPrice,
            commissionRateSnapshot: economics.commissionRateSnapshot,
            commissionAmount: economics.commissionAmount,
            markupAmount: economics.markupAmount,
          })),
        },
      },
      select: { id: true },
    });
    await syncOrderCommission(tx, o.id, now);
    if (opts.whatsappRequestId) {
      await tx.whatsappRequest.update({
        where: { id: opts.whatsappRequestId },
        data: { status: "created", handledById: opts.actorId },
      });
    }
    await writeAudit(tx, {
      actorId: opts.actorId,
      action: opts.source === "whatsapp" ? "order.link_whatsapp" : "order.link_existing",
      entityType: "order",
      entityId: o.id,
      after: { eoOrderId: remote.externalId, affiliateId: affiliate.id, source: opts.source, commission: totals.commission, markup: totals.markup },
      reason: opts.reason,
    });
    return o;
  });
  return { ok: true, orderId: order.id };
}
