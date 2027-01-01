import "server-only";
import { db } from "@/lib/db/prisma";

/** Orders affiliates placed themselves from the catalog in the last 24 hours. */
export async function recentAffiliateOrderCount(): Promise<number> {
  return db().order.count({ where: { source: "affiliate_order", createdAt: { gte: new Date(Date.now() - 86_400_000) } } });
}
