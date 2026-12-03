import { applyRateBp, assertPiasters, type Piasters } from "@/lib/money";

/**
 * Line economics, frozen onto order_items at creation.
 *   commission = store_unit_price × qty × rate        (shipping excluded)
 *   markup     = (affiliate_unit_price − store_unit_price) × qty
 * Example: 450 EGP, 10%, sold at 550 → 45 + 100 = 145 EGP.
 */
export type LineEconomicsInput = {
  storeUnitPrice: Piasters;
  /** Price the customer pays per unit. Defaults to the store price (link/direct orders). */
  affiliateUnitPrice?: Piasters;
  qty: number;
  /** Basis points; 0 for direct orders or products without a rate. */
  rateBp: number;
  /** Optional cap on markup, in bp of the store price (settings.max_markup_bp). */
  maxMarkupBp?: number | null;
};

export type LineEconomics = {
  storeUnitPrice: Piasters;
  affiliateUnitPrice: Piasters;
  qty: number;
  commissionRateSnapshot: number;
  commissionAmount: Piasters;
  markupAmount: Piasters;
  /** What the customer pays for this line. */
  lineTotal: Piasters;
};

export class PricingError extends Error {
  constructor(
    message: string,
    readonly code: "below_store_price" | "markup_above_cap" | "invalid_qty" | "invalid_rate",
  ) {
    super(message);
    this.name = "PricingError";
  }
}

export function lineEconomics(input: LineEconomicsInput): LineEconomics {
  const { storeUnitPrice, qty, rateBp } = input;
  const affiliateUnitPrice = input.affiliateUnitPrice ?? storeUnitPrice;
  assertPiasters(storeUnitPrice);
  assertPiasters(affiliateUnitPrice);
  if (!Number.isInteger(qty) || qty < 1) throw new PricingError(`Invalid quantity ${qty}`, "invalid_qty");
  if (!Number.isInteger(rateBp) || rateBp < 0 || rateBp > 10_000) {
    throw new PricingError(`Invalid rate ${rateBp}`, "invalid_rate");
  }
  if (affiliateUnitPrice < storeUnitPrice) {
    throw new PricingError("Selling price is below the store price", "below_store_price");
  }
  if (input.maxMarkupBp !== null && input.maxMarkupBp !== undefined) {
    // Cap may exceed 100% of the store price, so compute directly (floor = never above the cap).
    const maxUnitMarkup = Math.floor((storeUnitPrice * input.maxMarkupBp) / 10_000);
    if (affiliateUnitPrice - storeUnitPrice > maxUnitMarkup) {
      throw new PricingError("Markup exceeds the allowed maximum", "markup_above_cap");
    }
  }

  return {
    storeUnitPrice,
    affiliateUnitPrice,
    qty,
    commissionRateSnapshot: rateBp,
    commissionAmount: applyRateBp(storeUnitPrice * qty, rateBp),
    markupAmount: (affiliateUnitPrice - storeUnitPrice) * qty,
    lineTotal: affiliateUnitPrice * qty,
  };
}

export function sumLines(lines: readonly Pick<LineEconomics, "lineTotal" | "commissionAmount" | "markupAmount">[]) {
  let subtotal = 0;
  let commission = 0;
  let markup = 0;
  for (const l of lines) {
    subtotal += l.lineTotal;
    commission += l.commissionAmount;
    markup += l.markupAmount;
  }
  return { subtotal, commission, markup, affiliateEarning: commission + markup };
}

/**
 * Economics for an order that already exists on the platform (manual link / imported).
 * - markup allowed (WhatsApp, manual link): store price = our current store price, capped at the
 *   line price; the customer's line price above it is the affiliate's markup.
 * - markup not allowed (link orders placed on the platform storefront): the platform line price
 *   IS the store price at order time.
 * The affiliate is never credited on more than the customer actually paid.
 */
export function importedLineEconomics(input: {
  currentStorePrice: Piasters;
  linePrice: Piasters;
  qty: number;
  rateBp: number;
  allowMarkup: boolean;
}): LineEconomics {
  const { currentStorePrice, linePrice, qty, rateBp, allowMarkup } = input;
  const store = allowMarkup ? Math.min(currentStorePrice, linePrice) : linePrice;
  return lineEconomics({ storeUnitPrice: store, affiliateUnitPrice: linePrice, qty, rateBp });
}
