import { describe, expect, it } from "vitest";
import { importedLineEconomics, lineEconomics, PricingError, sumLines } from "@/lib/domain/pricing";

describe("lineEconomics", () => {
  it("excludes markup from the commission base", () => {
    const l = lineEconomics({ storeUnitPrice: 20_000, affiliateUnitPrice: 25_000, qty: 2, rateBp: 1_000 });
    expect(l.commissionAmount).toBe(4_000);
    expect(l.markupAmount).toBe(10_000);
    expect(l.lineTotal).toBe(50_000);
    expect(l.commissionRateSnapshot).toBe(1_000);
  });

  it("defaults the selling price to the store price (link orders have no markup)", () => {
    const l = lineEconomics({ storeUnitPrice: 20_000, qty: 3, rateBp: 1_500 });
    expect(l.markupAmount).toBe(0);
    expect(l.commissionAmount).toBe(9_000);
  });

  it("never sells below the store price", () => {
    expect(() => lineEconomics({ storeUnitPrice: 20_000, affiliateUnitPrice: 19_999, qty: 1, rateBp: 1_000 })).toThrow(
      PricingError,
    );
  });

  it("enforces the markup cap", () => {
    const base = { storeUnitPrice: 10_000, qty: 1, rateBp: 1_000, maxMarkupBp: 5_000 };
    expect(() => lineEconomics({ ...base, affiliateUnitPrice: 15_000 })).not.toThrow();
    try {
      lineEconomics({ ...base, affiliateUnitPrice: 15_001 });
      expect.unreachable();
    } catch (e) {
      expect((e as PricingError).code).toBe("markup_above_cap");
    }
  });

  it("rejects bad quantities, rates and fractional money", () => {
    expect(() => lineEconomics({ storeUnitPrice: 100, qty: 0, rateBp: 1_000 })).toThrow();
    expect(() => lineEconomics({ storeUnitPrice: 100, qty: 1.5, rateBp: 1_000 })).toThrow();
    expect(() => lineEconomics({ storeUnitPrice: 100, qty: 1, rateBp: 10_001 })).toThrow();
    expect(() => lineEconomics({ storeUnitPrice: 100.5, qty: 1, rateBp: 1_000 })).toThrow();
  });

  it("sums lines", () => {
    const a = lineEconomics({ storeUnitPrice: 10_000, affiliateUnitPrice: 12_000, qty: 1, rateBp: 1_000 });
    const b = lineEconomics({ storeUnitPrice: 5_000, qty: 2, rateBp: 2_000 });
    expect(sumLines([a, b])).toEqual({ subtotal: 22_000, commission: 3_000, markup: 2_000, affiliateEarning: 5_000 });
  });
});

describe("importedLineEconomics", () => {
  it("treats the line price as store price when markup is not allowed", () => {
    const l = importedLineEconomics({ currentStorePrice: 10_000, linePrice: 12_000, qty: 1, rateBp: 1_000, allowMarkup: false });
    expect(l.markupAmount).toBe(0);
    expect(l.commissionAmount).toBe(1_200);
  });

  it("splits markup against the current store price when allowed", () => {
    const l = importedLineEconomics({ currentStorePrice: 10_000, linePrice: 12_000, qty: 1, rateBp: 1_000, allowMarkup: true });
    expect(l.markupAmount).toBe(2_000);
    expect(l.commissionAmount).toBe(1_000);
  });

  it("never produces negative markup when the order is cheaper than today's price", () => {
    const l = importedLineEconomics({ currentStorePrice: 12_000, linePrice: 10_000, qty: 1, rateBp: 1_000, allowMarkup: true });
    expect(l.markupAmount).toBe(0);
    expect(l.storeUnitPrice).toBe(10_000);
  });
});
