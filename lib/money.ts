/**
 * Money helpers. ALL money is stored and computed as integer piasters
 * (1 EGP = 100 piasters). Never use floats for amounts.
 */
export type Piasters = number & { readonly __brand?: "piasters" };

export const PIASTERS_PER_EGP = 100;

/** Basis points: 10000 bp = 100%. Commission rates are stored as bp (10% = 1000). */
export const BP_DENOMINATOR = 10_000;

export function assertPiasters(value: number): asserts value is Piasters {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Money must be an integer number of piasters, got ${value}`);
  }
}

/** Convert an EGP amount coming from an external API (may have decimals) to piasters. */
export function egpToPiasters(egp: number): Piasters {
  if (!Number.isFinite(egp)) throw new Error(`Invalid EGP amount: ${egp}`);
  return Math.round(egp * PIASTERS_PER_EGP);
}

export function piastersToEgp(p: Piasters): number {
  return p / PIASTERS_PER_EGP;
}

/** amount × rate(bp), rounded half-up to the nearest piaster. */
export function applyRateBp(amount: Piasters, rateBp: number): Piasters {
  assertPiasters(amount);
  if (!Number.isInteger(rateBp) || rateBp < 0 || rateBp > BP_DENOMINATOR) {
    throw new Error(`Invalid rate in basis points: ${rateBp}`);
  }
  return Math.floor((amount * rateBp + BP_DENOMINATOR / 2) / BP_DENOMINATOR);
}

const egpFormatter = new Intl.NumberFormat("ar-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("ar-EG");

const percentFormatter = new Intl.NumberFormat("ar-EG", {
  style: "percent",
  maximumFractionDigits: 2,
});

/** Format piasters as Arabic EGP, e.g. 45000 → "‏٤٥٠ ج.م.‏" */
export function formatEGP(p: Piasters): string {
  return egpFormatter.format(piastersToEgp(p));
}

export function formatNumber(n: number): string {
  return numberFormatter.format(n);
}

export function formatRateBp(rateBp: number): string {
  return percentFormatter.format(rateBp / BP_DENOMINATOR);
}

const plainEgpFormatter = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 });

/** Amount only (no currency), Arabic digits: 59900 → "٥٩٩". Pair with a "ج.م" label in UI. */
export function formatEGPAmount(p: Piasters): string {
  return plainEgpFormatter.format(piastersToEgp(p));
}

/** Whole-number discount percentage, or null when there is no discount. */
export function discountPercent(price: Piasters, compareAt: Piasters | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
