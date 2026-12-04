import "server-only";
import { db } from "@/lib/db/prisma";

export type DeliveryRate = { delivered: number; finished: number; rateBp: number | null; watch: boolean };

/**
 * Delivered ÷ finished (delivered + cancelled + refused + returned) attributed orders.
 * `watch` = "تحت المراقبة" once there are enough finished orders and the rate is under the threshold.
 */
export async function affiliateDeliveryRate(affiliateId: string): Promise<DeliveryRate> {
  const [rows, settings] = await Promise.all([
    db().order.groupBy({
      by: ["stage"],
      where: { affiliateId, stage: { in: ["delivered", "cancelled", "refused", "returned"] } },
      _count: true,
    }),
    db().settings.findUniqueOrThrow({ where: { id: 1 }, select: { fraudDeliveryRateBp: true, fraudMinOrders: true } }),
  ]);
  const finished = rows.reduce((s, r) => s + r._count, 0);
  const delivered = rows.find((r) => r.stage === "delivered")?._count ?? 0;
  const rateBp = finished ? Math.round((delivered * 10_000) / finished) : null;
  const watch = rateBp !== null && finished >= settings.fraudMinOrders && rateBp < settings.fraudDeliveryRateBp;
  return { delivered, finished, rateBp, watch };
}
