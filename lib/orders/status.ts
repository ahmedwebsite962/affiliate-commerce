import "server-only";
import type { OrderStage } from "@/lib/generated/prisma/client";
import { db } from "@/lib/db/prisma";
import { FINAL_STAGES, stageForStatus } from "@/lib/domain/orders";
import { syncOrderCommission } from "@/lib/finance/commissions";
import type { CommercePlatform } from "@/lib/integrations/platform";

async function statusMappings(): Promise<Map<string, OrderStage>> {
  const rows = await db().statusMapping.findMany({ select: { eoStatus: true, stage: true } });
  return new Map(rows.map((r) => [r.eoStatus, r.stage]));
}

/**
 * Apply a platform status to one of our orders (webhook, reconcile, tracking refresh).
 * Moves the order's commission (approve on delivery, cancel/reverse on cancel/return) in the same transaction.
 */
export async function applyOrderStatus(orderId: string, eoStatus: string): Promise<{ stage: OrderStage; changed: boolean }> {
  const { stage } = stageForStatus(eoStatus, await statusMappings());
  const now = new Date();
  return db().$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { eoStatus: true, stage: true, shippedAt: true, deliveredAt: true, closedAt: true },
    });
    if (order.eoStatus === eoStatus) {
      await tx.order.update({ where: { id: orderId }, data: { lastSyncedAt: now } });
      return { stage: order.stage, changed: false };
    }
    await tx.order.update({
      where: { id: orderId },
      data: {
        eoStatus,
        stage,
        lastSyncedAt: now,
        shippedAt: order.shippedAt ?? (stage === "shipped" || stage === "delivered" ? now : null),
        deliveredAt: stage === "delivered" ? (order.deliveredAt ?? now) : order.deliveredAt,
        closedAt: FINAL_STAGES.includes(stage) ? (order.closedAt ?? now) : null,
      },
    });
    await syncOrderCommission(tx, orderId, now);
    return { stage, changed: true };
  });
}

/** Re-fetch an order's status from the platform if our copy is older than `maxAgeMs`. Best effort. */
export async function refreshOrderStatus(
  order: { id: string; eoOrderId: string; stage: OrderStage; lastSyncedAt: Date | null },
  platform: CommercePlatform,
  maxAgeMs = 5 * 60_000,
): Promise<OrderStage> {
  if (FINAL_STAGES.includes(order.stage)) return order.stage;
  if (order.lastSyncedAt && Date.now() - order.lastSyncedAt.getTime() < maxAgeMs) return order.stage;
  try {
    const remote = await platform.getOrder(order.eoOrderId);
    return (await applyOrderStatus(order.id, remote.status)).stage;
  } catch {
    return order.stage;
  }
}
