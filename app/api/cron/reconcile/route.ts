import { NextResponse } from "next/server";
import { isAuthorizedCron } from "@/lib/cron";
import { db } from "@/lib/db/prisma";
import { FINAL_STAGES } from "@/lib/domain/orders";
import { releaseEligibleCommissions } from "@/lib/finance/commissions";
import { commercePlatform } from "@/lib/integrations/easyorders";
import { refreshOrderStatus } from "@/lib/orders/status";
import { MAX_WEBHOOK_ATTEMPTS, processWebhookEvent } from "@/lib/orders/webhooks";

export const maxDuration = 120;

/** EasyOrders allows 40 req/min: keep each run well under that. */
const WEBHOOK_RETRIES = 10;
const ORDER_REFRESHES = 20;
const STALE_MS = 30 * 60_000;

/**
 * Hourly (GitHub Actions) + daily (Vercel): retry failed webhooks, re-fetch open orders not synced recently
 * (missed webhooks), then approve holding commissions whose return window ended.
 */
export async function GET(request: Request): Promise<NextResponse> {
  if (!isAuthorizedCron(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const platform = commercePlatform();
  const now = new Date();

  const failed = await db().webhookEvent.findMany({
    where: { status: { in: ["failed", "received"] }, attempts: { lt: MAX_WEBHOOK_ATTEMPTS }, receivedAt: { lt: new Date(now.getTime() - 60_000) } },
    orderBy: { receivedAt: "asc" },
    take: WEBHOOK_RETRIES,
    select: { id: true },
  });
  const webhookResults: string[] = [];
  for (const ev of failed) webhookResults.push(await processWebhookEvent(platform, ev.id));

  const stale = await db().order.findMany({
    where: {
      stage: { notIn: [...FINAL_STAGES] },
      OR: [{ lastSyncedAt: null }, { lastSyncedAt: { lt: new Date(now.getTime() - STALE_MS) } }],
    },
    orderBy: { lastSyncedAt: { sort: "asc", nulls: "first" } },
    take: ORDER_REFRESHES,
    select: { id: true, eoOrderId: true, stage: true, lastSyncedAt: true },
  });
  let refreshed = 0;
  for (const o of stale) {
    await refreshOrderStatus(o, platform, STALE_MS);
    refreshed += 1;
  }

  const released = await releaseEligibleCommissions(now);
  return NextResponse.json({ webhooksRetried: failed.length, webhookResults, ordersRefreshed: refreshed, commissionsReleased: released });
}
