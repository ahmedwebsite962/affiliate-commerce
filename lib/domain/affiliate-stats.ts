import type { OrderStage } from "@/lib/generated/prisma/enums";

/** Affiliate-facing order buckets (owner-approved wording). */
export type OrderBucket = "pending" | "in_delivery" | "delivered" | "cancelled_returned";

export const BUCKET_LABEL: Record<OrderBucket, string> = {
  pending: "لسه مطلعش",
  in_delivery: "في التوصيل",
  delivered: "اتوصلت",
  cancelled_returned: "ملغي / مرتجع",
};

export function bucketForStage(stage: OrderStage): OrderBucket {
  switch (stage) {
    case "shipped":
      return "in_delivery";
    case "delivered":
      return "delivered";
    case "cancelled":
    case "refused":
    case "returned":
      return "cancelled_returned";
    default:
      return "pending";
  }
}

export type StatsOrder = {
  stage: OrderStage;
  items: { productId: string | null; qty: number; commissionAmount: number; markupAmount: number }[];
};

export type ProductStats = { orders: number; pieces: number; deliveredPieces: number; earnings: number };

export type AffiliateStats = {
  orders: number;
  pieces: number;
  buckets: Record<OrderBucket, number>;
  /** delivered ÷ (delivered + refused + returned); null when nothing finished yet. */
  deliveryRateBp: number | null;
  /** Commission + markup on orders not delivered yet (and not cancelled). */
  pendingEarnings: number;
  /** Commission + markup on delivered orders. */
  deliveredEarnings: number;
  byProduct: Map<string, ProductStats>;
};

export function summarizeAffiliateOrders(orders: readonly StatsOrder[]): AffiliateStats {
  const buckets: Record<OrderBucket, number> = { pending: 0, in_delivery: 0, delivered: 0, cancelled_returned: 0 };
  const byProduct = new Map<string, ProductStats>();
  let pieces = 0;
  let pendingEarnings = 0;
  let deliveredEarnings = 0;
  let failed = 0;

  for (const o of orders) {
    const bucket = bucketForStage(o.stage);
    buckets[bucket] += 1;
    if (o.stage === "refused" || o.stage === "returned") failed += 1;
    const counted = new Set<string>();
    for (const it of o.items) {
      pieces += it.qty;
      const earning = it.commissionAmount + it.markupAmount;
      if (bucket === "delivered") deliveredEarnings += earning;
      else if (bucket !== "cancelled_returned") pendingEarnings += earning;
      if (!it.productId) continue;
      const p = byProduct.get(it.productId) ?? { orders: 0, pieces: 0, deliveredPieces: 0, earnings: 0 };
      if (!counted.has(it.productId)) {
        p.orders += 1;
        counted.add(it.productId);
      }
      p.pieces += it.qty;
      if (bucket === "delivered") p.deliveredPieces += it.qty;
      if (bucket !== "cancelled_returned") p.earnings += earning;
      byProduct.set(it.productId, p);
    }
  }
  const finished = buckets.delivered + failed;
  return {
    orders: orders.length,
    pieces,
    buckets,
    deliveryRateBp: finished > 0 ? Math.round((buckets.delivered * 10_000) / finished) : null,
    pendingEarnings,
    deliveredEarnings,
    byProduct,
  };
}
