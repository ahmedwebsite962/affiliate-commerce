import "server-only";
import { db } from "@/lib/db/prisma";
import { visibleProductWhere } from "@/lib/catalog/queries";
import type { CartLineInput } from "./schema";

/** A cart line priced from the DB (client prices are never trusted). */
export type PricedLine = {
  productId: string;
  variantId: string | null;
  eoProductId: string;
  eoVariantId: string | null;
  slug: string;
  name: string;
  variantLabel: string | null;
  sku: string | null;
  image: string | null;
  qty: number;
  /** Store unit price after discount (piasters). */
  unitPrice: number;
  compareAtPrice: number | null;
  lineTotal: number;
  /** Product commission rate (bp) or null if not set / not enabled for affiliates. */
  commissionRateBp: number | null;
};

export type CartIssue =
  | { kind: "unavailable"; productId: string; variantId: string | null }
  | { kind: "variant_required"; productId: string }
  | { kind: "out_of_stock"; productId: string; variantId: string | null; available: number };

export type PricedCart = { lines: PricedLine[]; issues: CartIssue[]; subtotal: number };

export async function priceCart(input: readonly CartLineInput[]): Promise<PricedCart> {
  // Merge duplicate lines (same product + variant).
  const merged = new Map<string, CartLineInput>();
  for (const l of input) {
    const key = `${l.productId}:${l.variantId ?? ""}`;
    const prev = merged.get(key);
    merged.set(key, prev ? { ...l, qty: prev.qty + l.qty } : l);
  }
  const lines = [...merged.values()];

  const visible = await visibleProductWhere();
  const products = await db().product.findMany({
    where: { ...visible, id: { in: lines.map((l) => l.productId) } },
    select: {
      id: true, eoProductId: true, slug: true, name: true, sku: true, price: true, salePrice: true,
      thumb: true, images: true, quantity: true, trackStock: true, commissionRateBp: true, affiliateEnabled: true,
      variants: {
        where: { isActive: true },
        select: { id: true, eoVariantId: true, label: true, price: true, salePrice: true, quantity: true },
      },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const priced: PricedLine[] = [];
  const issues: CartIssue[] = [];
  for (const l of lines) {
    const p = byId.get(l.productId);
    if (!p) {
      issues.push({ kind: "unavailable", productId: l.productId, variantId: l.variantId });
      continue;
    }
    let variant: (typeof p.variants)[number] | null = null;
    if (p.variants.length > 0) {
      variant = p.variants.find((v) => v.id === l.variantId) ?? null;
      if (!variant) {
        issues.push({ kind: "variant_required", productId: p.id });
        continue;
      }
    } else if (l.variantId) {
      issues.push({ kind: "unavailable", productId: p.id, variantId: l.variantId });
      continue;
    }

    const stock = variant ? variant.quantity : p.quantity;
    if (p.trackStock && stock < l.qty) {
      issues.push({ kind: "out_of_stock", productId: p.id, variantId: variant?.id ?? null, available: Math.max(stock, 0) });
      continue;
    }

    const regular = variant ? variant.price : p.price;
    const sale = variant ? variant.salePrice : p.salePrice;
    const unitPrice = sale ?? regular;
    priced.push({
      productId: p.id,
      variantId: variant?.id ?? null,
      eoProductId: p.eoProductId,
      eoVariantId: variant?.eoVariantId ?? null,
      slug: p.slug,
      name: p.name,
      variantLabel: variant?.label ?? null,
      sku: p.sku,
      image: p.images[0] ?? p.thumb,
      qty: l.qty,
      unitPrice,
      compareAtPrice: sale !== null ? regular : null,
      lineTotal: unitPrice * l.qty,
      commissionRateBp: p.affiliateEnabled ? p.commissionRateBp : null,
    });
  }
  return { lines: priced, issues, subtotal: priced.reduce((s, l) => s + l.lineTotal, 0) };
}
