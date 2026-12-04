import "server-only";
import type { FraudFlag } from "@/lib/generated/prisma/enums";
import { periodRange } from "@/lib/domain/period";
import type { Tx } from "./commissions";

/**
 * Fraud flags for a new attributed order. Flagged orders never auto-approve their commission:
 * the owner reviews them in the finance screen.
 * - self_purchase: customer phone = affiliate phone
 * - duplicate_phone_same_day: same customer phone already ordered today (Cairo time)
 */
export async function fraudFlagsFor(
  tx: Tx,
  input: { customerPhone: string; affiliatePhone: string | null; at: Date },
): Promise<FraudFlag[]> {
  const flags: FraudFlag[] = [];
  if (input.affiliatePhone && input.affiliatePhone === input.customerPhone) flags.push("self_purchase");
  const today = periodRange("today", input.at);
  const sameDay = await tx.order.count({
    where: {
      customerPhone: input.customerPhone,
      createdAt: { gte: today.gte, lt: today.gte ? new Date(today.gte.getTime() + 86_400_000) : undefined },
    },
  });
  if (sameDay > 0) flags.push("duplicate_phone_same_day");
  return flags;
}
