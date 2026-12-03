import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db/prisma";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";

export const SHIPPING_CACHE_TAG = "shipping";

export type ShippingOption = { governorate: string; price: number };

/** Active shipping rates in the official governorate order. */
export async function getShippingOptions(): Promise<ShippingOption[]> {
  "use cache";
  cacheTag(SHIPPING_CACHE_TAG);
  cacheLife("hours");
  const rows = await db().shippingRate.findMany({ where: { isActive: true }, select: { governorate: true, price: true } });
  const byGov = new Map(rows.map((r) => [r.governorate, r.price]));
  return EGYPT_GOVERNORATES.filter((g) => byGov.has(g)).map((g) => ({ governorate: g, price: byGov.get(g) ?? 0 }));
}

/** Uncached read for order placement (always the current price). */
export async function shippingPriceFor(governorate: string): Promise<number | null> {
  const row = await db().shippingRate.findUnique({ where: { governorate }, select: { price: true, isActive: true } });
  return row?.isActive ? row.price : null;
}
