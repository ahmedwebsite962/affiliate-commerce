import { describe, expect, it } from "vitest";
import { maskPhone, stageForStatus, trackingStepIndex } from "@/lib/domain/orders";
import { bucketForStage, summarizeAffiliateOrders } from "@/lib/domain/affiliate-stats";
import type { OrderStage } from "@/lib/generated/prisma/enums";

describe("orders", () => {
  it("shows only the last 3 phone digits", () => {
    expect(maskPhone("01012345678")).toBe("••••••••678");
    expect(maskPhone("+20 101 234 5678")).toMatch(/678$/);
    expect(maskPhone("+20 101 234 5678")).not.toMatch(/1012/);
  });

  it("maps unknown EasyOrders statuses to new without guessing", () => {
    const map = new Map<string, OrderStage>([["delivered", "delivered"]]);
    expect(stageForStatus("delivered", map)).toEqual({ stage: "delivered", known: true });
    expect(stageForStatus("weird", map)).toEqual({ stage: "new", known: false });
  });

  it("puts closed orders off the tracking line", () => {
    expect(trackingStepIndex("preparing")).toBe(1);
    expect(trackingStepIndex("returned")).toBe(-1);
  });
});

describe("summarizeAffiliateOrders", () => {
  const item = (productId: string | null, qty: number, commissionAmount: number, markupAmount = 0) => ({
    productId, qty, commissionAmount, markupAmount,
  });

  it("splits earnings and computes the delivery rate", () => {
    const s = summarizeAffiliateOrders([
      { stage: "delivered", items: [item("a", 2, 1_000, 500)] },
      { stage: "shipped", items: [item("a", 1, 400)] },
      { stage: "returned", items: [item("b", 1, 300)] },
      { stage: "cancelled", items: [item("b", 1, 300)] },
    ]);
    expect(s.orders).toBe(4);
    expect(s.pieces).toBe(5);
    expect(s.deliveredEarnings).toBe(1_500);
    expect(s.pendingEarnings).toBe(400);
    expect(s.deliveryRateBp).toBe(5_000);
    expect(s.buckets).toEqual({ pending: 0, in_delivery: 1, delivered: 1, cancelled_returned: 2 });
    expect(s.byProduct.get("a")).toEqual({ orders: 2, pieces: 3, deliveredPieces: 2, earnings: 1_900 });
    expect(s.byProduct.get("b")?.earnings).toBe(0);
  });

  it("has no delivery rate before any order is finished", () => {
    expect(summarizeAffiliateOrders([{ stage: "new", items: [] }]).deliveryRateBp).toBeNull();
    expect(bucketForStage("preparing")).toBe("pending");
  });
});
