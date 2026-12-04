import { describe, expect, it } from "vitest";
import { AUTO_CANCEL_REASON, eligibleAtFor, planCommission, type CommissionInput } from "@/lib/domain/commission";

const now = new Date("2026-12-04T10:00:00Z");
const base = (over: Partial<CommissionInput> = {}): CommissionInput => ({
  current: { status: "pending", eligibleAt: null, statusReason: null },
  stage: "new",
  deliveredAt: null,
  returnWindowDays: 0,
  flagged: false,
  now,
  ...over,
});

describe("planCommission", () => {
  it("keeps pending while the order is active", () => {
    expect(planCommission(base()).change).toBe(false);
    expect(planCommission(base({ stage: "shipped" })).change).toBe(false);
  });

  it("approves with a ledger credit on delivery when the window is 0", () => {
    const p = planCommission(base({ stage: "delivered", deliveredAt: now }));
    expect(p).toMatchObject({ change: true, status: "approved", ledger: "credit" });
  });

  it("holds until the return window ends", () => {
    const p = planCommission(base({ stage: "delivered", deliveredAt: now, returnWindowDays: 7 }));
    expect(p).toMatchObject({ change: true, status: "holding", ledger: null });
    if (p.change) expect(p.eligibleAt?.getTime()).toBe(eligibleAtFor(now, 7).getTime());
  });

  it("approves a holding commission once its window passed", () => {
    const deliveredAt = new Date(now.getTime() - 8 * 86_400_000);
    const p = planCommission(
      base({ current: { status: "holding", eligibleAt: eligibleAtFor(deliveredAt, 7), statusReason: null }, stage: "delivered", deliveredAt, returnWindowDays: 7 }),
    );
    expect(p).toMatchObject({ status: "approved", ledger: "credit" });
  });

  it("is idempotent for an unchanged holding commission", () => {
    const eligibleAt = eligibleAtFor(now, 7);
    const p = planCommission(
      base({ current: { status: "holding", eligibleAt, statusReason: null }, stage: "delivered", deliveredAt: now, returnWindowDays: 7 }),
    );
    expect(p.change).toBe(false);
  });

  it("keeps fraud-flagged orders in holding for the owner", () => {
    const p = planCommission(base({ stage: "delivered", deliveredAt: now, flagged: true }));
    expect(p).toMatchObject({ status: "holding", ledger: null, statusReason: "fraud_review" });
  });

  it.each(["cancelled", "refused", "returned"] as const)("cancels a pending commission on %s", (stage) => {
    expect(planCommission(base({ stage }))).toMatchObject({ status: "cancelled", ledger: null, statusReason: AUTO_CANCEL_REASON });
  });

  it("reverses an approved commission with a debit when the order is returned", () => {
    const p = planCommission(base({ current: { status: "approved", eligibleAt: now, statusReason: null }, stage: "returned" }));
    expect(p).toMatchObject({ status: "reversed", ledger: "reverse" });
  });

  it("never credits an approved commission twice", () => {
    const p = planCommission(base({ current: { status: "approved", eligibleAt: now, statusReason: null }, stage: "delivered", deliveredAt: now }));
    expect(p.change).toBe(false);
  });

  it("treats reversed as terminal", () => {
    for (const stage of ["new", "delivered", "returned"] as const) {
      expect(planCommission(base({ current: { status: "reversed", eligibleAt: now, statusReason: AUTO_CANCEL_REASON }, stage, deliveredAt: now })).change).toBe(false);
    }
  });

  it("never revives a manual cancel", () => {
    const p = planCommission(base({ current: { status: "cancelled", eligibleAt: null, statusReason: "owner said so" }, stage: "delivered", deliveredAt: now }));
    expect(p.change).toBe(false);
  });

  it("revives an auto cancel when the order comes back", () => {
    const current = { status: "cancelled" as const, eligibleAt: null, statusReason: AUTO_CANCEL_REASON };
    expect(planCommission(base({ current, stage: "confirmed" }))).toMatchObject({ status: "pending" });
    expect(planCommission(base({ current, stage: "delivered", deliveredAt: now }))).toMatchObject({ status: "approved", ledger: "credit" });
    expect(planCommission(base({ current, stage: "cancelled" })).change).toBe(false);
  });
});
