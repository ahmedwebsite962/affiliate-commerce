import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { serverEnv } from "@/lib/env";
import { commercePlatform } from "@/lib/integrations/easyorders";
import { processWebhookEvent } from "@/lib/orders/webhooks";

/*
 * EasyOrders webhook (dashboard → Public API → Webhooks). Docs: requests carry the generated
 * secret in a `secret` header; two payload shapes:
 *   order created  → { id, status, ...order }
 *   status update  → { event_type: "order-status-update", order_id, old_status, new_status }
 * We store a minimal record (no customer data), dedupe exact replays, then re-fetch the order.
 */
const MAX_BODY = 256 * 1024;

const bodySchema = z
  .object({
    event_type: z.string().max(60).optional(),
    order_id: z.string().max(80).optional(),
    id: z.string().max(80).optional(),
    status: z.string().max(60).optional(),
    old_status: z.string().max(60).nullish(),
    new_status: z.string().max(60).optional(),
  })
  .passthrough();

function secretMatches(given: string | null, expected: string): boolean {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<NextResponse> {
  const expected = serverEnv().EASYORDERS_WEBHOOK_SECRET;
  if (!expected) return NextResponse.json({ error: "webhook not configured" }, { status: 503 });
  if (!secretMatches(request.headers.get("secret"), expected)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "too large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  const b = parsed.data;
  const eoOrderId = b.order_id ?? b.id ?? null;
  const eventType = b.event_type ?? (b.id ? "order-created" : "unknown");

  let eventId: string;
  try {
    const ev = await db().webhookEvent.create({
      data: {
        dedupeKey: createHash("sha256").update(raw).digest("hex"),
        eventType,
        eoOrderId,
        // Minimal, PII-free copy of the event (the order itself is re-fetched).
        payload: { event_type: eventType, order_id: eoOrderId, status: b.new_status ?? b.status ?? null, old_status: b.old_status ?? null },
      },
      select: { id: true },
    });
    eventId = ev.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    throw e;
  }

  // Failures are stored on the event and retried by the reconcile cron, so always answer 200 here.
  const result = await processWebhookEvent(commercePlatform(), eventId);
  return NextResponse.json({ ok: true, result });
}
