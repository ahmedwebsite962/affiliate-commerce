import { describe, expect, it } from "vitest";
import { canMovePayout, checkPayoutAmount, maskAccount } from "@/lib/domain/payout";

describe("payout rules", () => {
  it("checks amounts against minimum and balance", () => {
    expect(checkPayoutAmount(10_000, 50_000, 10_000)).toEqual({ ok: true });
    expect(checkPayoutAmount(9_999, 50_000, 10_000)).toEqual({ ok: false, code: "below_min" });
    expect(checkPayoutAmount(50_001, 50_000, 10_000)).toEqual({ ok: false, code: "above_balance" });
    expect(checkPayoutAmount(0, 50_000, 0)).toEqual({ ok: false, code: "invalid_amount" });
    expect(checkPayoutAmount(-5, 50_000, 0)).toEqual({ ok: false, code: "invalid_amount" });
    expect(checkPayoutAmount(100.5, 50_000, 0)).toEqual({ ok: false, code: "invalid_amount" });
  });

  it("allows only forward transitions", () => {
    expect(canMovePayout("requested", "under_review")).toBe(true);
    expect(canMovePayout("requested", "paid")).toBe(true);
    expect(canMovePayout("under_review", "rejected")).toBe(true);
    expect(canMovePayout("paid", "rejected")).toBe(false);
    expect(canMovePayout("rejected", "paid")).toBe(false);
    expect(canMovePayout("under_review", "requested")).toBe(false);
  });

  it("masks account numbers", () => {
    expect(maskAccount("0101 234 5678")).toBe("•••• 5678");
    expect(maskAccount("123")).toBe("123");
  });
});
