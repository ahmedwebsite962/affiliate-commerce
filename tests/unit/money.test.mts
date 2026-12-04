import { describe, expect, it } from "vitest";
import { applyRateBp, assertPiasters, discountPercent, egpToPiasters, piastersToEgp } from "@/lib/money";

describe("money", () => {
  it("converts EGP to integer piasters without float drift", () => {
    expect(egpToPiasters(19.99)).toBe(1999);
    expect(egpToPiasters(0.1 + 0.2)).toBe(30);
    expect(piastersToEgp(1999)).toBe(19.99);
  });

  it("rejects non-finite EGP", () => {
    expect(() => egpToPiasters(Number.NaN)).toThrow();
    expect(() => egpToPiasters(Infinity)).toThrow();
  });

  it("rejects fractional piasters", () => {
    expect(() => assertPiasters(10.5)).toThrow();
    expect(() => assertPiasters(Number.MAX_SAFE_INTEGER + 1)).toThrow();
    expect(() => assertPiasters(100)).not.toThrow();
  });

  it("applies basis points with half-up rounding", () => {
    expect(applyRateBp(10_000, 1_000)).toBe(1_000);
    expect(applyRateBp(15, 1_000)).toBe(2);
    expect(applyRateBp(14, 1_000)).toBe(1);
    expect(applyRateBp(12_345, 0)).toBe(0);
    expect(applyRateBp(12_345, 10_000)).toBe(12_345);
  });

  it("rejects invalid rates", () => {
    expect(() => applyRateBp(100, -1)).toThrow();
    expect(() => applyRateBp(100, 10_001)).toThrow();
    expect(() => applyRateBp(100, 12.5)).toThrow();
  });

  it("computes discount percent only when compare-at is higher", () => {
    expect(discountPercent(7_500, 10_000)).toBe(25);
    expect(discountPercent(10_000, 10_000)).toBeNull();
    expect(discountPercent(10_000, null)).toBeNull();
  });
});
