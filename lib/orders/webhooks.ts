import "server-only";
import { db } from "@/lib/db/prisma";
import type { CommercePlatform } from "@/lib/integrations/platform";
import { syncPlatformOrder } from "./sync";

export const MAX_WEBHOOK_ATTEMPTS = 5;

/** Process (or retry) one stored webhook event. Never throws. */
export async function processWebhookEvent(platform: CommercePlatform, eventId: string): Promise<string> {
  const ev = await db().webhookEvent.findUnique({ where: { id: eventId }, select: { eoOrderId: true, attempts: true } });
  if (!ev) return "missing";
  if (!ev.eoOrderId) {
    await db().webhookEvent.update({ where: { id: eventId }, data: { status: "ignored", processedAt: new Date(), lastError: "no order id" } });
    return "ignored";
  }
  try {
    const outcome = await syncPlatformOrder(platform, ev.eoOrderId);
    await db().webhookEvent.update({
      where: { id: eventId },
      data: {
        status: outcome.kind === "ignored" ? "ignored" : "processed",
        attempts: { increment: 1 },
        processedAt: new Date(),
        lastError: outcome.kind === "ignored" ? outcome.reason : null,
      },
    });
    return outcome.kind;
  } catch (e) {
    const message = (e instanceof Error ? e.message : String(e)).slice(0, 500);
    console.error("[webhook] processing failed", eventId, message);
    await db().webhookEvent.update({
      where: { id: eventId },
      data: { status: "failed", attempts: { increment: 1 }, lastError: message },
    });
    return "failed";
  }
}
