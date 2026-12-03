"use server";

import { db } from "@/lib/db/prisma";
import { commercePlatform } from "@/lib/integrations/easyorders";
import { priceCart, type PricedCart } from "./price-cart";
import { placeOrder, type PlaceOrderResult } from "./place-order";
import { cartSchema, checkoutSchema } from "./schema";

/** Re-price the client's cart from the DB (cart & checkout pages). */
export async function priceCartAction(lines: unknown): Promise<PricedCart> {
  const parsed = cartSchema.safeParse(lines);
  if (!parsed.success) return { lines: [], issues: [], subtotal: 0 };
  return priceCart(parsed.data);
}

export type CheckoutActionResult =
  | PlaceOrderResult
  | { ok: false; code: "invalid"; fieldErrors: Record<string, string> };

export async function placeOrderAction(input: unknown): Promise<CheckoutActionResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    // Honeypot hit → pretend nothing happened.
    if (fieldErrors.website) return { ok: false, code: "invalid", fieldErrors: { form: "تعذّر إرسال الطلب." } };
    return { ok: false, code: "invalid", fieldErrors };
  }
  // Phase 4: attribution from the httpOnly ref cookie.
  return placeOrder(parsed.data, { db: db(), platform: commercePlatform(), attribution: null });
}

