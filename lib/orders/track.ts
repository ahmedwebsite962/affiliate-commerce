"use server";

import { z } from "zod";
import { db } from "@/lib/db/prisma";
import { STAGE_LABEL, TRACKING_STEPS, trackingStepIndex } from "@/lib/domain/orders";
import { commercePlatform } from "@/lib/integrations/easyorders";
import { normalizeDigits, egyptPhoneSchema } from "@/lib/validation/auth";
import { refreshOrderStatus } from "./status";

const trackSchema = z.object({
  phone: egyptPhoneSchema,
  orderNumber: z.string().trim().transform(normalizeDigits).pipe(z.string().regex(/^[\w-]{1,40}$/, "رقم الطلب غير صحيح")),
});

export type TrackResult =
  | {
      ok: true;
      orderNumber: string;
      createdAt: string;
      stageLabel: string;
      stepIndex: number;
      steps: string[];
      terminal: "cancelled" | "returned" | null;
      total: number;
      items: { name: string; variantLabel: string | null; qty: number }[];
    }
  | { ok: false; message: string };

const NOT_FOUND = "مفيش طلب بالبيانات دي. اتأكد من رقم الموبايل ورقم الطلب.";

export async function trackOrderAction(input: unknown): Promise<TrackResult> {
  const parsed = trackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? NOT_FOUND };
  const { phone, orderNumber } = parsed.data;

  const isUuid = z.uuid().safeParse(orderNumber).success;
  const order = await db().order.findFirst({
    where: {
      customerPhone: phone,
      OR: [{ eoOrderNumber: orderNumber }, ...(isUuid ? [{ id: orderNumber }] : [])],
    },
    select: {
      id: true, eoOrderId: true, eoOrderNumber: true, stage: true, lastSyncedAt: true, createdAt: true, total: true,
      items: { select: { productName: true, variantLabel: true, qty: true } },
    },
  });
  if (!order) return { ok: false, message: NOT_FOUND };

  const stage = await refreshOrderStatus(order, commercePlatform());
  const terminal = stage === "cancelled" ? "cancelled" : stage === "refused" || stage === "returned" ? "returned" : null;
  return {
    ok: true,
    orderNumber: order.eoOrderNumber ?? order.id.slice(0, 8),
    createdAt: order.createdAt.toISOString(),
    stageLabel: STAGE_LABEL[stage],
    stepIndex: trackingStepIndex(stage),
    steps: TRACKING_STEPS.map((s) => s.label),
    terminal,
    total: order.total,
    items: order.items.map((i) => ({ name: i.productName, variantLabel: i.variantLabel, qty: i.qty })),
  };
}
